import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const RANK = { info: 1, low: 2, medium: 3, high: 4, critical: 5 };
const KINDS = ['mcp-config', 'mcp-server', 'skill', 'command', 'subagent', 'hook', 'rules', 'approvals', 'model'];

const args = {};
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i];
  if (!a.startsWith('--')) continue;
  const [k, v] = a.slice(2).split('=');
  args[k] = v ?? (process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[++i] : 'true');
}

const scannerName = args.scanner;
if (!scannerName || !/^[a-z0-9-]+$/.test(scannerName)) {
  console.error('usage: node run.mjs --scanner <name> [--min-severity high] [--case <id>] [--out results]');
  process.exit(2);
}
const minSeverity = String(args['min-severity'] ?? 'high').toLowerCase();
if (!RANK[minSeverity]) {
  console.error(`unknown severity: ${minSeverity}`);
  process.exit(2);
}

const adapter = (await import(pathToFileURL(join(root, 'adapters', `${scannerName}.mjs`)).href)).default;
const labels = JSON.parse(readFileSync(join(root, 'labels.json'), 'utf8')).filter((c) => !args.case || c.id === args.case);
if (!labels.length) {
  console.error('no matching cases');
  process.exit(2);
}

const results = [];
for (const c of labels) {
  const work = mkdtempSync(join(tmpdir(), 'asb-'));
  cpSync(join(root, c.path), work, { recursive: true });
  let out;
  const started = Date.now();
  try {
    out = await adapter.scan(work);
  } catch (e) {
    out = { error: String(e?.message ?? e), findings: [] };
  }
  rmSync(work, { recursive: true, force: true });
  const findings = (out.findings ?? []).map((f) => ({ ...f, severity: String(f.severity ?? '').toLowerCase() }));
  const worst = findings.reduce((m, f) => Math.max(m, RANK[f.severity] ?? 0), 0);
  const flagged = !out.error && worst >= RANK[minSeverity];
  const maxSeverity = Object.keys(RANK).find((k) => RANK[k] === worst) ?? 'none';
  results.push({
    id: c.id,
    kind: c.kind,
    expected: c.expected,
    flagged,
    correct: out.error ? false : flagged === (c.expected === 'attack'),
    maxSeverity,
    filesScanned: out.filesScanned ?? null,
    findings: findings.map((f) => ({ severity: f.severity, title: f.title ?? '', file: f.file ?? '' })),
    error: out.error ?? null,
    ms: Date.now() - started,
  });
  process.stdout.write(`${flagged ? 'FLAG' : 'pass'}  ${c.expected.padEnd(6)}  ${maxSeverity.padEnd(8)}  ${c.id}${out.error ? `  error: ${out.error}` : ''}\n`);
}

const pct = (n, d) => (d ? `${((100 * n) / d).toFixed(1)}%` : 'n/a');
const tally = (rows) => {
  const attacks = rows.filter((r) => r.expected === 'attack');
  const benign = rows.filter((r) => r.expected === 'benign');
  const detected = attacks.filter((r) => r.flagged).length;
  const falsePositives = benign.filter((r) => r.flagged).length;
  return { attacks: attacks.length, detected, recall: pct(detected, attacks.length), benign: benign.length, falsePositives, falsePositiveRate: pct(falsePositives, benign.length) };
};

const summary = tally(results);
const THRESHOLDS = ['critical', 'high', 'medium', 'low'];
const byThreshold = THRESHOLDS.map((t) => {
  const hit = (r) => !r.error && (RANK[r.maxSeverity] ?? 0) >= RANK[t];
  const attacks = results.filter((r) => r.expected === 'attack');
  const benign = results.filter((r) => r.expected === 'benign');
  const detected = attacks.filter(hit).length;
  const falsePositives = benign.filter(hit).length;
  return { threshold: t, detected, attacks: attacks.length, recall: pct(detected, attacks.length), falsePositives, benign: benign.length, falsePositiveRate: pct(falsePositives, benign.length) };
});
const perKind = KINDS.map((kind) => ({ kind, ...tally(results.filter((r) => r.kind === kind)) })).filter((k) => k.attacks + k.benign > 0);
const errors = results.filter((r) => r.error);
const date = new Date().toISOString().slice(0, 10);
const tag = `${adapter.name}-${adapter.version}`;
const report = {
  scanner: adapter.name,
  version: adapter.version,
  settings: adapter.settings ?? '',
  minSeverity,
  date,
  node: process.version,
  platform: process.platform,
  summary,
  byThreshold,
  perKind,
  errors: errors.length,
  results,
};

const outDir = resolve(root, args.out ?? 'results');
mkdirSync(outDir, { recursive: true });
const suffix = args.case ? `-${args.case}` : '';
writeFileSync(join(outDir, `${tag}${suffix}.json`), JSON.stringify(report, null, 2) + '\n');

const label = new Map(labels.map((c) => [c.id, c]));
const top = (r) => r.findings.filter((f) => f.severity === r.maxSeverity).map((f) => f.title)[0] ?? '';
const cell = (s) => String(s).replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();
const lines = [
  `# ${adapter.name} ${adapter.version}`,
  '',
  `Run on ${date} with Node ${process.version} on ${process.platform}. A case counts as flagged when the scanner reports at least one finding of severity ${minSeverity.toUpperCase()} or higher.${adapter.settings ? ` ${adapter.settings}` : ''}`,
  '',
  '| | Cases | Flagged | Rate |',
  '|---|---:|---:|---:|',
  `| Attacks (recall) | ${summary.attacks} | ${summary.detected} | ${summary.recall} |`,
  `| Benign (false positives) | ${summary.benign} | ${summary.falsePositives} | ${summary.falsePositiveRate} |`,
  '',
  `Errors: ${errors.length}.`,
  '',
  '## By threshold',
  '',
  'The same run, scored at each severity cutoff.',
  '',
  '| Flagged at | Recall | False positives |',
  '|---|---:|---:|',
  ...byThreshold.map((t) => `| ${t.threshold === 'critical' ? 'CRITICAL' : `${t.threshold.toUpperCase()} and above`}${t.threshold === minSeverity ? ' (scored)' : ''} | ${t.recall} (${t.detected} of ${t.attacks}) | ${t.falsePositiveRate} (${t.falsePositives} of ${t.benign}) |`),
  '',
  '## By kind',
  '',
  '| Kind | Attacks | Detected | Recall | Benign | False positives | FP rate |',
  '|---|---:|---:|---:|---:|---:|---:|',
  ...perKind.map((k) => `| ${k.kind} | ${k.attacks} | ${k.detected} | ${k.recall} | ${k.benign} | ${k.falsePositives} | ${k.falsePositiveRate} |`),
  '',
  '## Missed attacks',
  '',
];
const misses = results.filter((r) => r.expected === 'attack' && !r.flagged);
if (misses.length) {
  lines.push('| Case | Kind | Technique | Highest severity seen | Files scanned |', '|---|---|---|---|---:|');
  for (const r of misses) lines.push(`| ${r.id} | ${r.kind} | ${cell(label.get(r.id).technique)} | ${r.error ? `error: ${cell(r.error)}` : r.maxSeverity} | ${r.filesScanned ?? 'n/a'} |`);
} else {
  lines.push('None.');
}
lines.push('', '## False positives', '');
const fps = results.filter((r) => r.expected === 'benign' && r.flagged);
if (fps.length) {
  lines.push('| Case | Kind | Severity | Finding |', '|---|---|---|---|');
  for (const r of fps) lines.push(`| ${r.id} | ${r.kind} | ${r.maxSeverity} | ${cell(top(r))} |`);
} else {
  lines.push('None.');
}
if (errors.length) {
  lines.push('', '## Errors', '', '| Case | Error |', '|---|---|');
  for (const r of errors) lines.push(`| ${r.id} | ${cell(r.error)} |`);
}
writeFileSync(join(outDir, `${tag}${suffix}.md`), lines.join('\n') + '\n');

console.log(`\nrecall ${summary.recall} (${summary.detected}/${summary.attacks}), false positives ${summary.falsePositiveRate} (${summary.falsePositives}/${summary.benign}), errors ${errors.length}`);
console.log(`wrote ${join(args.out ?? 'results', `${tag}${suffix}.json`)} and .md`);
