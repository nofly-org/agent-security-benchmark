import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

// AgentShield, from npm (ecc-agentshield): https://github.com/affaan-m/agentshield
const version = process.env.AGENTSHIELD_VERSION || '1.6.0';
const isWin = process.platform === 'win32';

const run = (cmd, args, opts) => {
  if (!isWin) return spawnSync(cmd, args, opts);
  const line = [`${cmd}.cmd`, ...args.map((a) => (/[\s"&|<>^]/.test(a) ? `"${a.replace(/"/g, '""')}"` : a))].join(' ');
  return spawnSync(line, { ...opts, shell: true });
};

let npmCache;
const cacheDir = () => {
  if (npmCache !== undefined) return npmCache;
  const r = run('npm', ['config', 'get', 'cache'], { encoding: 'utf8' });
  npmCache = r.status === 0 ? r.stdout.trim() : '';
  return npmCache;
};

export default {
  name: 'agentshield',
  version,
  settings: 'AgentShield ran `scan --path` with its default static rules and an empty home folder. Its `--opus` and `--injection` modes need a model key and were off, and `--sandbox`, which runs hook commands, was off.',
  scan(dir) {
    const home = mkdtempSync(join(tmpdir(), 'asb-home-'));
    const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(AGENTSHIELD|ECC)_/i.test(k)));
    Object.assign(env, { HOME: home, USERPROFILE: home, NO_COLOR: '1' });
    if (cacheDir()) env.npm_config_cache = cacheDir();
    const r = run('npx', ['-y', `ecc-agentshield@${version}`, 'scan', '--path', dir, '--format', 'json'], {
      encoding: 'utf8',
      env,
      maxBuffer: 1 << 26,
      timeout: 300000,
    });
    rmSync(home, { recursive: true, force: true });
    if (r.error) return { error: r.error.message, findings: [] };
    const text = (r.stdout ?? '').trim();
    let report;
    try {
      report = JSON.parse(text.slice(text.indexOf('{')));
    } catch {
      return { error: `no JSON output (exit ${r.status}): ${(r.stderr || text).trim().slice(-200)}`, findings: [] };
    }
    const findings = (report.findings ?? []).map((f) => ({ severity: f.severity, title: f.title ?? f.id ?? '', file: f.file ?? '' }));
    return { findings, filesScanned: report.summary?.filesScanned ?? null, exitCode: r.status };
  },
};
