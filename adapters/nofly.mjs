import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const ref = process.env.NOFLY_VERSION ? '' : process.env.NOFLY_REF || '94117c6a5416a77185318b0642f04bdf974b032e';
const version = ref ? ref.slice(0, 7) : process.env.NOFLY_VERSION;
const spec = ref ? `https://codeload.github.com/nofly-org/agent/tar.gz/${ref}` : `@nofly/agent@${version}`;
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
  name: 'nofly',
  version,
  settings: `${ref ? `NoFly ran from commit ${ref} of nofly-org/agent rather than from npm. ` : ''}NoFly ran keyless with an empty home folder, so no account, server checks or saved settings applied. Its default registry lookups for MCP package names stayed on.`,
  scan(dir) {
    const home = mkdtempSync(join(tmpdir(), 'asb-home-'));
    const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.toUpperCase().startsWith('NOFLY_') || k.toUpperCase() === 'NOFLY_OFFLINE'));
    Object.assign(env, { HOME: home, USERPROFILE: home, NO_COLOR: '1' });
    if (cacheDir()) env.npm_config_cache = cacheDir();
    const r = run('npx', ['-y', spec, 'check', '--json', dir], {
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
      return { error: `no JSON output (exit ${r.status}): ${(r.stderr || text).slice(0, 200)}`, findings: [] };
    }
    const findings = (report.results ?? []).flatMap((file) =>
      (file.findings ?? []).map((f) => ({ severity: f.severity, title: f.title, file: file.path })),
    );
    return { findings, filesScanned: report.scanned ?? null, exitCode: r.status };
  },
};
