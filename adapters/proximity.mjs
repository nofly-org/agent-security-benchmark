import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { join, relative } from 'node:path';
import { tmpdir } from 'node:os';

// Nova Proximity by Thomas Roccia: https://github.com/fr0gger/proximity
// It is not on PyPI, so the adapter downloads one commit and runs it with uv.
// PROXIMITY_SRC=<folder> runs a checkout you already have instead.
const localSrc = process.env.PROXIMITY_SRC;
const headOf = (d) => {
  const r = spawnSync('git', ['-C', d, 'rev-parse', 'HEAD'], { encoding: 'utf8' });
  return r.status === 0 ? r.stdout.trim() : '';
};
const ref = localSrc ? headOf(localSrc) || 'local' : process.env.PROXIMITY_REF || 'd7521742dd8d25efee9b75f9fff2e7c8e8774cdb';
const version = ref.slice(0, 7);
const origin = ref === 'local' ? 'a local copy of fr0gger/proximity' : `commit ${ref} of fr0gger/proximity`;

let source;
const download = () => {
  if (source) return source;
  if (localSrc) {
    if (!existsSync(join(localSrc, 'novaprox.py'))) throw new Error(`PROXIMITY_SRC has no novaprox.py: ${localSrc}`);
    return (source = localSrc);
  }
  const dir = join(tmpdir(), `asb-proximity-${ref}`);
  if (!existsSync(join(dir, 'novaprox.py'))) {
    mkdirSync(dir, { recursive: true });
    const archive = join(dir, 'source.tar.gz');
    const steps = [
      ['curl', ['-fsSL', '-o', archive, `https://codeload.github.com/fr0gger/proximity/tar.gz/${ref}`]],
      ['tar', ['-xzf', archive, '-C', dir, '--strip-components=1']],
    ];
    for (const [cmd, args] of steps) {
      const r = spawnSync(cmd, args, { encoding: 'utf8' });
      if (r.status !== 0) throw new Error(`${cmd} failed: ${(r.stderr || r.error?.message || '').trim().slice(-200)}`);
    }
  }
  return (source = dir);
};

// The scan gets an empty home folder; uv keeps using its real cache and Pythons.
let uvDirs;
const uvEnv = () => {
  if (uvDirs) return uvDirs;
  const get = (args) => {
    const r = spawnSync('uv', args, { encoding: 'utf8' });
    return r.status === 0 ? r.stdout.trim() : '';
  };
  uvDirs = Object.fromEntries(
    [['UV_CACHE_DIR', get(['cache', 'dir'])], ['UV_PYTHON_INSTALL_DIR', get(['python', 'dir'])]].filter(([, v]) => v),
  );
  return uvDirs;
};

// NOVA reports which rules matched; their severity is in each rule's meta block.
const ruleSeverities = (file) => {
  const text = readFileSync(file, 'utf8');
  const out = {};
  for (const m of text.matchAll(/rule\s+(\w+)\s*\{[\s\S]*?severity\s*=\s*"(\w+)"/g)) out[m[1]] = m[2].toLowerCase();
  return out;
};

const flagsOf = (sections) => (sections ? [...(sections.security_findings ?? []), ...(sections.hook_config_logic_findings ?? [])] : []);

export default {
  name: 'proximity',
  version,
  settings: `Proximity ran from ${origin}, through uv. It scanned each case folder as skills (\`--skill <case> --skill-recursive\`) with NOVA on (\`-n -r skill_rules.nov\`), an empty home folder and no API key. Proximity reads only folders that hold a SKILL.md this way; its MCP mode connects to a running server, and the benchmark never starts a case's server, so MCP configs, server code, hooks, rules files and commands outside a skill were not read. NOVA ran its keyword conditions only: its semantic conditions need the optional \`semantic\` extra and a model download, and the rules here have no LLM conditions.`,
  scan(dir) {
    const src = download();
    const out = mkdtempSync(join(tmpdir(), 'asb-out-'));
    const home = mkdtempSync(join(tmpdir(), 'asb-home-'));
    const env = Object.fromEntries(
      Object.entries(process.env).filter(([k]) => !/^(OPENAI|ANTHROPIC|GROQ|AZURE_OPENAI|OLLAMA)_/i.test(k)),
    );
    Object.assign(env, uvEnv(), { HOME: home, USERPROFILE: home, NO_COLOR: '1', PYTHONIOENCODING: 'utf-8' });
    const rules = join(src, 'skill_rules.nov');
    const r = spawnSync(
      'uv',
      ['run', '--no-project', '--quiet', '--python', '>=3.10', '--with-requirements', join(src, 'requirements.txt'), 'python', join(src, 'novaprox.py'),
        '--skill', dir, '--skill-recursive', '-n', '-r', rules, '--evaluator', 'ollama', '--json-report', '--output-prefix', join(out, 'report')],
      { cwd: out, encoding: 'utf8', env, maxBuffer: 1 << 26, timeout: 600000 },
    );
    const reportFile = readdirSync(out).find((f) => f.startsWith('report') && f.endsWith('.json'));
    let report;
    try {
      report = reportFile ? JSON.parse(readFileSync(join(out, reportFile), 'utf8')) : null;
    } catch {}
    rmSync(out, { recursive: true, force: true });
    rmSync(home, { recursive: true, force: true });
    if (r.error) return { error: r.error.message, findings: [] };
    if (!report) return { error: `no JSON report (exit ${r.status}): ${(r.stderr || r.stdout || '').trim().slice(-200)}`, findings: [] };
    if (/NOVA analysis failed/.test(r.stdout ?? '')) return { error: `NOVA failed: ${(r.stdout.match(/NOVA analysis failed:[^\n]*/) ?? [''])[0]}`, findings: [] };

    const results = report.scan_results ?? {};
    const skills = results.skills ?? [];
    const fileOf = (skill) => (skill.path ? relative(dir, join(skill.path, 'SKILL.md')) : '');
    const findings = [];
    for (const skill of skills) {
      for (const f of flagsOf(skill.security_sections)) findings.push({ severity: f.severity, title: f.type, file: fileOf(skill) });
    }
    if (!skills.length) for (const f of flagsOf(results.security_sections)) findings.push({ severity: f.severity, title: f.type, file: '' });

    const severity = ruleSeverities(rules);
    for (const item of report.nova_analysis?.analysis_results ?? []) {
      const nova = item.nova_evaluation ?? {};
      if (!nova.matched) continue;
      for (const rule of nova.matched_rules ?? []) {
        const name = typeof rule === 'string' ? rule : rule.rule_name;
        findings.push({ severity: severity[name] ?? 'medium', title: `NOVA ${name}`, file: item.metadata?.reference_path ? relative(dir, item.metadata.reference_path) : item.source ?? '' });
      }
    }
    return { findings, filesScanned: skills.length, exitCode: r.status };
  },
};
