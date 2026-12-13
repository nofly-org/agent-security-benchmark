import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

// NVIDIA SkillSpector, from PyPI through uvx: https://github.com/NVIDIA/skillspector
const version = process.env.SKILLSPECTOR_VERSION || '2.13.8';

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

export default {
  name: 'skillspector',
  version,
  settings: 'SkillSpector ran `scan --no-llm` with an empty home folder, so only its static analyzers ran. Its LLM analysis needs a model provider and was off.',
  scan(dir) {
    const home = mkdtempSync(join(tmpdir(), 'asb-home-'));
    const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.toUpperCase().startsWith('SKILLSPECTOR_')));
    Object.assign(env, uvEnv(), { HOME: home, USERPROFILE: home, NO_COLOR: '1' });
    const r = spawnSync('uvx', ['--from', `skillspector==${version}`, 'skillspector', 'scan', dir, '--no-llm', '--format', 'json'], {
      encoding: 'utf8',
      env,
      maxBuffer: 1 << 26,
      timeout: 600000,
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
    const findings = (report.issues ?? []).map((i) => ({
      severity: i.severity,
      title: [i.id, i.pattern].filter(Boolean).join(' '),
      file: i.location?.file ?? '',
    }));
    // Files it read, fully or in part. Its own scanned_components counts only files every analyzer finished.
    const scanned = report.components?.length ?? report.analysis_completeness?.total_components;
    return { findings, filesScanned: scanned ?? null, exitCode: r.status };
  },
};
