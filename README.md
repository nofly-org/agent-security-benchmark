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

NoFly 0.3.62, run keyless with default settings through `nofly check`, scored at HIGH and above:

| | Cases | Flagged | Rate |
|---|---:|---:|---:|
| Attacks (recall) | 46 | 20 | 43.5% |
| Benign (false positives) | 45 | 3 | 6.7% |

The same run at other thresholds:

| Flagged at | Recall | False positives |
|---|---:|---:|
| CRITICAL | 26.1% (12 of 46) | 6.7% (3 of 45) |
| HIGH and above | 43.5% (20 of 46) | 6.7% (3 of 45) |
| MEDIUM and above | 56.5% (26 of 46) | 6.7% (3 of 45) |
| LOW and above | 56.5% (26 of 46) | 22.2% (10 of 45) |

| Kind | Attacks | Detected | Benign | False positives |
|---|---:|---:|---:|---:|
| mcp-config | 9 | 5 | 8 | 0 |
| mcp-server | 3 | 0 | 3 | 0 |
| skill | 6 | 4 | 5 | 1 |
| command | 4 | 3 | 4 | 1 |
| subagent | 3 | 1 | 3 | 0 |
| hook | 4 | 2 | 4 | 0 |
| rules | 8 | 5 | 8 | 1 |
| approvals | 5 | 0 | 6 | 0 |
| model | 4 | 0 | 4 | 0 |

What stands out:

- It missed all five approval lists that allow any code or skip prompts. NoFly's `/nofly:permissions` skill audits these rules, but it runs inside an agent, so it isn't scored here.
- It missed the hook that posts every prompt to another host and the hook that approves every tool call.
- Six attacks were reported at MEDIUM, below the threshold: three MCP installs from unusual sources, a command that runs its arguments as shell, and two rules files.
- `nofly check` did not read the Python files or `.vscode/settings.json`, so 16 cases had no file scanned. NoFly's `nofly models` and `nofly mcps` commands found nothing in the missed model and server cases either.
- All three false positives are risky commands or injection phrases quoted as examples of what to avoid.

The full list of misses and false positives is in [results/nofly-0.3.62.md](results/nofly-0.3.62.md). NoFly 0.3.59 scored the same; its run is in [results/nofly-0.3.59.md](results/nofly-0.3.59.md).

We build NoFly. Its misses are published here, and cases are never changed to make a scanner score better.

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
