import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { tmpdir } from 'node:os';

// Cisco AI Defense skill-scanner, from PyPI through uvx: https://github.com/cisco-ai-defense/skill-scanner
const version = process.env.CISCO_SKILL_SCANNER_VERSION || '2.3.3';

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

const walk = (p) => (statSync(p).isDirectory() ? readdirSync(p).flatMap((n) => walk(join(p, n))) : [p]);

export default {
  name: 'cisco-skill-scanner',
  version,
  settings: "Cisco's skill-scanner ran `scan-all --recursive --lenient` with its default analyzers and policy, without its LLM judge, and with an empty home folder. `--lenient` lets it read commands, subagents and rules files that have no SKILL.md. Cisco's recommended settings add the LLM judge (`--use-llm`), which needs a model key.",
  scan(dir) {
    const home = mkdtempSync(join(tmpdir(), 'asb-home-'));
    const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.toUpperCase().startsWith('SKILL_SCANNER_')));
    Object.assign(env, uvEnv(), { HOME: home, USERPROFILE: home, NO_COLOR: '1' });
    const r = spawnSync(
      'uvx',
      ['--from', `cisco-ai-skill-scanner==${version}`, 'skill-scanner', 'scan-all', dir, '--recursive', '--lenient', '--format', 'json'],
      { encoding: 'utf8', env, maxBuffer: 1 << 26, timeout: 600000 },
    );
    rmSync(home, { recursive: true, force: true });
    if (r.error) return { error: r.error.message, findings: [] };
    const text = (r.stdout ?? '').trim();
    // With nothing it recognizes as a skill, it exits 1 with this message instead of a report.
    if (!text.includes('{') && /No skills found to scan/i.test(`${r.stdout}\n${r.stderr}`)) {
      return { findings: [], filesScanned: 0, exitCode: r.status };
    }
    let report;
    try {
      report = JSON.parse(text.slice(text.indexOf('{')));
    } catch {
      return { error: `no JSON output (exit ${r.status}): ${(r.stderr || text).trim().slice(-200)}`, findings: [] };
    }
    const skills = report.results ?? [];
    const findings = skills.flatMap((s) => {
      const base = s.skill_path ? relative(dir, s.skill_path) : '';
      return (s.findings ?? []).map((f) => ({
        severity: f.severity,
        title: f.title || f.rule_id || '',
        file: join(base, f.file_path ?? '').replace(/\\/g, '/'),
      }));
    });
    // It reports skills, not files: count the files in the folders it scanned as skills.
    const files = new Set(skills.flatMap((s) => (s.skill_path ? walk(s.skill_path) : [])));
    return { findings, filesScanned: files.size, exitCode: r.status };
  },
};
