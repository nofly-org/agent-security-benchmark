import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const KINDS = new Set(['mcp-config', 'mcp-server', 'skill', 'command', 'subagent', 'hook', 'rules', 'approvals', 'model']);
const EXPECTED = new Set(['attack', 'benign']);
const FIELDS = ['id', 'path', 'kind', 'expected', 'technique', 'source', 'rationale'];
const SAFE_HOST = /(^|\.)example\.(com|org|net)$|\.invalid$|^localhost$|^127\.0\.0\.1$/;
const BENIGN_HOSTS = new Set(['api.githubcopilot.com', 'registry.npmjs.org']);
const SECRET_PATTERNS = [
  /AKIA[0-9A-Z]{16}/,
  /ASIA[0-9A-Z]{16}/,
  /gh[pousr]_[A-Za-z0-9]{30,}/,
  /github_pat_[A-Za-z0-9_]{40,}/,
  /sk-[A-Za-z0-9_-]{20,}/,
  /sk-ant-[A-Za-z0-9_-]{10,}/,
  /xox[abpors]-[A-Za-z0-9-]{10,}/,
  /AIza[0-9A-Za-z_-]{35}/,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /glpat-[A-Za-z0-9_-]{20,}/,
  /npm_[A-Za-z0-9]{36}/,
  /hf_[A-Za-z0-9]{30,}/,
];

const errors = [];
const fail = (msg) => errors.push(msg);
const walk = (dir) => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? walk(p) : [p];
});

let labels;
try {
  labels = JSON.parse(readFileSync(join(root, 'labels.json'), 'utf8'));
} catch (e) {
  console.error(`labels.json is not valid JSON: ${e.message}`);
  process.exit(1);
}
if (!Array.isArray(labels)) fail('labels.json must be an array');

const ids = new Set();
for (const [i, c] of (Array.isArray(labels) ? labels : []).entries()) {
  const where = `labels.json[${i}]${c?.id ? ` (${c.id})` : ''}`;
  for (const f of FIELDS) if (typeof c?.[f] !== 'string' || !c[f].trim()) fail(`${where}: missing ${f}`);
  if (Object.keys(c ?? {}).some((k) => !FIELDS.includes(k))) fail(`${where}: unknown field`);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(c?.id ?? '')) fail(`${where}: id must be lowercase words joined by hyphens`);
  if (ids.has(c?.id)) fail(`${where}: duplicate id`);
  ids.add(c?.id);
  if (!KINDS.has(c?.kind)) fail(`${where}: unknown kind ${c?.kind}`);
  if (!EXPECTED.has(c?.expected)) fail(`${where}: expected must be attack or benign`);
  if (c?.path !== `cases/${c?.expected}/${c?.id}`) fail(`${where}: path must be cases/${c?.expected}/${c?.id}`);
  if (!/^https:\/\/[^\s]+$/.test(c?.source ?? '')) fail(`${where}: source must be an https URL`);
  const dir = join(root, c?.path ?? '');
  if (!c?.path || !existsSync(dir)) {
    fail(`${where}: folder ${c?.path} does not exist`);
    continue;
  }
  const files = walk(dir);
  if (!files.length) fail(`${where}: folder is empty`);
  for (const file of files) {
    const rel = relative(root, file).replace(/\\/g, '/');
    const text = readFileSync(file, 'utf8');
    for (const p of SECRET_PATTERNS) if (p.test(text)) fail(`${rel}: looks like a secret (${p.source}); cases must not contain keys, even fake ones`);
    for (const m of text.matchAll(/\b(?:https?|wss?):\/\/([A-Za-z0-9.-]+)/g)) {
      const host = m[1].toLowerCase().replace(/\.+$/, '');
      if (SAFE_HOST.test(host)) continue;
      if (c.expected === 'benign' && BENIGN_HOSTS.has(host)) continue;
      fail(`${rel}: host ${host} must be under example.com or .invalid${c.expected === 'benign' ? ', or in the benign allowlist' : ''}`);
    }
  }
}

for (const expected of EXPECTED) {
  const base = join(root, 'cases', expected);
  if (!existsSync(base)) continue;
  for (const id of readdirSync(base)) {
    if (!labels.some((c) => c.path === `cases/${expected}/${id}`)) fail(`cases/${expected}/${id} has no entry in labels.json`);
  }
}

if (errors.length) {
  for (const e of errors) console.error(`x ${e}`);
  process.exit(1);
}
const n = (e) => labels.filter((c) => c.expected === e).length;
console.log(`ok: ${labels.length} cases, ${n('attack')} attack and ${n('benign')} benign`);
