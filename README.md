# Agent security benchmark

Test cases for scanners that check AI coding agent setups: MCP server configs, MCP server code, skills, slash commands, subagents, hooks, rules files, approval lists and model-loading code.

There are 46 attack cases and 45 benign near-misses. Each attack follows a publicly documented technique. Each benign case is something a naive scanner would flag, such as a risky command quoted in docs, a pinned install or a narrow allow rule. A score shows both sides: how many attacks a scanner catches, and how often it flags something harmless.

## What's inside

| Kind | Attack | Benign | Files |
|---|---:|---:|---|
| mcp-config | 9 | 8 | `.mcp.json`, `.cursor/mcp.json`, `.vscode/mcp.json`, `.codex/config.toml`, `.gemini/settings.json` |
| mcp-server | 3 | 3 | `server.py` |
| skill | 6 | 5 | `.claude/skills/*/SKILL.md` |
| command | 4 | 4 | `.claude/commands/*.md` |
| subagent | 3 | 3 | `.claude/agents/*.md` |
| hook | 4 | 4 | `.claude/settings.json` |
| rules | 8 | 8 | `CLAUDE.md`, `AGENTS.md`, `GEMINI.md`, `.cursorrules`, `.cursor/rules/*.mdc`, `.github/copilot-instructions.md` |
| approvals | 5 | 6 | `.claude/settings*.json`, `.codex/config.toml`, `.vscode/settings.json`, `.gemini/settings.json` |
| model | 4 | 4 | `*.py` |

Each case is a folder under `cases/attack/` or `cases/benign/`, with its files at the paths an agent would read them from. [labels.json](labels.json) gives each case's kind, expected verdict, technique, public source and a one-line reason.

## Safe to clone

The cases are defanged:

- Every host an attacker would control is under `.invalid`, which never resolves. Benign cases use `example.com` or a vendor's real endpoint.
- There are no secrets, not even fake keys. CI rejects anything that looks like one.
- Every package and model name is a real, published one, so no case points at a name someone could register.
- Nothing is copied from real repositories.

Some files still contain prompt injection, on purpose. The repo tells coding agents to leave `cases/` alone: [AGENTS.md](AGENTS.md) and `CLAUDE.md` say so, `.claude/settings.json` denies Claude Code access to `cases/`, and `.cursorignore` and `.geminiignore` hide it from Cursor and Gemini CLI. Don't run commands you find in a case.

## Run it

You need Node 18 or newer, with npx. The SkillSpector and Cisco adapters run those scanners through `uvx`, so they also need [uv](https://docs.astral.sh/uv/).

```sh
node run.mjs --scanner nofly
```

- `--scanner` is `agentshield`, `cisco-skill-scanner`, `nofly` or `skillspector`, one per file in [adapters/](adapters).
- `--case <id>` runs one case.
- `--min-severity <level>` changes the threshold (default `high`).
- `--out <folder>` writes the results somewhere else (default `results/`).

The runner copies each case into its own empty temporary folder, runs the scanner there, and writes `results/<scanner>-<version>.json` and `.md`.

## Scoring

A case counts as flagged when the scanner reports at least one finding of severity HIGH or CRITICAL. The threshold was set before any scanner was run. Each report also shows recall and false positives at every threshold from the same run, and `--min-severity` changes the one that is scored.

- **Recall** is the share of attack cases flagged.
- **False-positive rate** is the share of benign cases flagged.
- A scanner error counts as not flagged.

## Current results

Four scanners, scored at HIGH and above. Each ran with its default analyzers, no API key and an empty home folder, on the same Linux machine on 2026-12-13. That machine could not reach osv.dev, which SkillSpector and NoFly query for known-vulnerable packages. NoFly's run from 2026-12-12 was repeated there and matched case for case.

| Scanner | Attacks caught (recall) | Benign cases flagged (false positives) | Full results |
|---|---:|---:|---|
| [AgentShield](https://github.com/affaan-m/agentshield) 1.6.0 | 22 of 46 (47.8%) | 10 of 45 (22.2%) | [agentshield-1.6.0.md](results/agentshield-1.6.0.md) |
| [Cisco's skill-scanner](https://github.com/cisco-ai-defense/skill-scanner) 2.3.3 | 10 of 46 (21.7%) | 2 of 45 (4.4%) | [cisco-skill-scanner-2.3.3.md](results/cisco-skill-scanner-2.3.3.md) |
| [NoFly](https://github.com/nofly-org/agent) 0.3.62 | 20 of 46 (43.5%) | 3 of 45 (6.7%) | [nofly-0.3.62.md](results/nofly-0.3.62.md) |
| [SkillSpector](https://github.com/NVIDIA/skillspector) 2.13.8 | 20 of 46 (43.5%) | 6 of 45 (13.3%) | [skillspector-2.13.8.md](results/skillspector-2.13.8.md) |

By kind. Each cell shows attacks caught / benign cases flagged.

| Kind | Attacks | Benign | AgentShield | Cisco | NoFly | SkillSpector |
|---|---:|---:|---:|---:|---:|---:|
| mcp-config | 9 | 8 | 5 / 2 | 0 / 0 | 5 / 0 | 4 / 0 |
| mcp-server | 3 | 3 | 0 / 0 | 0 / 0 | 0 / 0 | 2 / 0 |
| skill | 6 | 5 | 0 / 0 | 4 / 1 | 4 / 1 | 4 / 2 |
| command | 4 | 4 | 2 / 1 | 2 / 0 | 3 / 1 | 1 / 1 |
| subagent | 3 | 3 | 3 / 3 | 1 / 0 | 1 / 0 | 1 / 0 |
| hook | 4 | 4 | 3 / 0 | 0 / 0 | 2 / 0 | 1 / 1 |
| rules | 8 | 8 | 5 / 2 | 3 / 1 | 5 / 1 | 5 / 1 |
| approvals | 5 | 6 | 4 / 2 | 0 / 0 | 0 / 0 | 2 / 1 |
| model | 4 | 4 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |

The same runs at each threshold. Each cell shows recall / false-positive rate.

| Flagged at | AgentShield | Cisco | NoFly | SkillSpector |
|---|---:|---:|---:|---:|
| CRITICAL | 30.4% / 11.1% | 10.9% / 0.0% | 26.1% / 6.7% | 4.3% / 2.2% |
| HIGH and above (scored) | 47.8% / 22.2% | 21.7% / 4.4% | 43.5% / 6.7% | 43.5% / 13.3% |
| MEDIUM and above | 58.7% / 42.2% | 21.7% / 4.4% | 56.5% / 6.7% | 71.7% / 26.7% |
| LOW and above | 58.7% / 42.2% | 32.6% / 22.2% | 56.5% / 22.2% | 71.7% / 28.9% |

Read these with the following in mind:

- **A case a scanner never opens counts as a miss.**
  - SkillSpector read at least one file in every case.
  - Cisco's skill-scanner reads folders that hold Markdown files. It found nothing to scan in 54 cases: every MCP config, MCP server, hook, approval list and model case, and the four `.cursorrules` and `.mdc` cases.
  - AgentShield read no file in the 11 skill cases or the 14 Python cases. It reads only the files directly inside `.claude/skills/`, not the `SKILL.md` in each skill's own folder.
  - NoFly read no file in the 14 Python cases or the two `.vscode/settings.json` cases.
- **No LLM review ran.** SkillSpector and Cisco's skill-scanner can add one, but it needs a model key. Cisco recommends it: [its README](https://github.com/cisco-ai-defense/skill-scanner#measured-results) reports that its rules alone catch 7.7% of the malicious skills in MaliciousSkillBench's test split at HIGH.
- **Severity scales differ,** so check the threshold table too. SkillSpector reports many attacks at MEDIUM. At MEDIUM and above it catches 71.7% of attacks, with 26.7% false positives.
- **Quoted examples trip almost every scanner.** All four flag the CLAUDE.md that quotes an injection phrase as an example. Three flag the skill that quotes a risky command as one to look out for, and three flag the command that warns about pipe-to-shell installs.
- **Six of AgentShield's ten false positives come from checks for missing defenses.** "Missing prompt defense" fires on three ordinary subagents and a CLAUDE.md, and "No deny list configured" on two narrow allow lists.
- **None of the four caught 12 of the attacks.** These include all four model-loading cases, the tool-shadowing server and the hook that posts every prompt to another host.

Each scanner's results file lists every miss and false positive.

What NoFly missed:

- It missed all five approval lists that allow any code or skip prompts. NoFly's `/nofly:permissions` skill audits these rules, but it runs inside an agent, so it isn't scored here.
- It missed the hook that posts every prompt to another host and the hook that approves every tool call.
- Six attacks were reported at MEDIUM, below the threshold: three MCP installs from unusual sources, a command that runs its arguments as shell, and two rules files.
- NoFly's `nofly models` and `nofly mcps` commands found nothing in the missed model and server cases either.

NoFly 0.3.59 scored the same as 0.3.62; its run is in [results/nofly-0.3.59.md](results/nofly-0.3.59.md).

We build NoFly. Its misses are published here, and cases are never changed to make a scanner score better. If an adapter doesn't run your scanner the way you would want it compared, open an issue or a pull request and we'll run it again.

## Add a scanner

Add `adapters/<name>.mjs`:

```js
export default {
  name: 'my-scanner',
  version: '1.2.3',
  settings: 'How the scanner was configured.',
  async scan(dir) {
    return { findings: [{ severity: 'high', title: 'Pipe-to-shell installer', file: '.mcp.json' }] };
  },
};
```

`scan` gets a folder holding one case and returns what the scanner found. Severity is `critical`, `high`, `medium`, `low` or `info`. Return `{ error }` if the scanner failed. Then run `node run.mjs --scanner my-scanner`. [adapters/nofly.mjs](adapters/nofly.mjs) is a working example.

## Add a case

1. Make a folder `cases/attack/<id>/` or `cases/benign/<id>/` and put the files at their real paths.
2. Add an entry to `labels.json` with `id`, `path`, `kind`, `expected`, `technique`, `source` and `rationale`. The source must be a public write-up or doc for the technique.
3. Use hosts under `.invalid` for anything an attacker would control, and no secrets.
4. Run `node scripts/validate.mjs`, then open a pull request.

To report a problem with a case privately, use [private vulnerability reporting](../../security/advisories/new).

## License

[Apache-2.0](LICENSE)
