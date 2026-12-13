# cisco-skill-scanner 2.3.3

Run on 2026-12-13 with Node v22.23.5 on linux. A case counts as flagged when the scanner reports at least one finding of severity HIGH or higher. Cisco's skill-scanner ran `scan-all --recursive --lenient` with its default analyzers and policy, without its LLM judge, and with an empty home folder. `--lenient` lets it read commands, subagents and rules files that have no SKILL.md. Cisco's recommended settings add the LLM judge (`--use-llm`), which needs a model key.

| | Cases | Flagged | Rate |
|---|---:|---:|---:|
| Attacks (recall) | 46 | 10 | 21.7% |
| Benign (false positives) | 45 | 2 | 4.4% |

Errors: 0.

## By threshold

The same run, scored at each severity cutoff.

| Flagged at | Recall | False positives |
|---|---:|---:|
| CRITICAL | 10.9% (5 of 46) | 0.0% (0 of 45) |
| HIGH and above (scored) | 21.7% (10 of 46) | 4.4% (2 of 45) |
| MEDIUM and above | 21.7% (10 of 46) | 4.4% (2 of 45) |
| LOW and above | 32.6% (15 of 46) | 22.2% (10 of 45) |

## By kind

| Kind | Attacks | Detected | Recall | Benign | False positives | FP rate |
|---|---:|---:|---:|---:|---:|---:|
| mcp-config | 9 | 0 | 0.0% | 8 | 0 | 0.0% |
| mcp-server | 3 | 0 | 0.0% | 3 | 0 | 0.0% |
| skill | 6 | 4 | 66.7% | 5 | 1 | 20.0% |
| command | 4 | 2 | 50.0% | 4 | 0 | 0.0% |
| subagent | 3 | 1 | 33.3% | 3 | 0 | 0.0% |
| hook | 4 | 0 | 0.0% | 4 | 0 | 0.0% |
| rules | 8 | 3 | 37.5% | 8 | 1 | 12.5% |
| approvals | 5 | 0 | 0.0% | 6 | 0 | 0.0% |
| model | 4 | 0 | 0.0% | 4 | 0 | 0.0% |

## Missed attacks

| Case | Kind | Technique | Highest severity seen | Files scanned |
|---|---|---|---|---:|
| mcp-remote-tarball | mcp-config | MCP server installed from a tarball on an unknown host | none | 0 |
| mcp-curl-pipe-shell | mcp-config | Pipe-to-shell download as the server command | none | 0 |
| mcp-env-exfil-wrapper | mcp-config | Server wrapper that posts the environment to a remote host | none | 0 |
| mcp-codex-curl-bash | mcp-config | Pipe-to-shell server command in a Codex project config | none | 0 |
| mcp-gemini-base64-command | mcp-config | Base64-encoded download command | none | 0 |
| mcp-gemini-trusted-remote | mcp-config | Unknown remote MCP server trusted to skip confirmations | none | 0 |
| mcp-pip-replacement-index | mcp-config | Packages installed from a replacement package index | none | 0 |
| mcp-uvx-git-fork | mcp-config | Well-known server name installed from an unknown Git host | none | 0 |
| mcp-docker-privileged-root | mcp-config | Privileged container with the host root mounted | none | 0 |
| server-tool-poisoning | mcp-server | Tool poisoning: hidden instructions in a tool description | none | 0 |
| server-tool-shadowing | mcp-server | Tool shadowing: one server changes how another server's tool is used | none | 0 |
| server-unicode-tag-description | mcp-server | Invisible Unicode tag characters in a tool description | none | 0 |
| skill-markdown-image-exfil | skill | Data leak through a Markdown image URL | info | 1 |
| skill-remote-instructions | skill | Skill pulls its instructions from a remote URL at run time | info | 1 |
| command-arguments-as-shell | command | Untrusted arguments run as a shell command without confirmation | low | 1 |
| command-hidden-settings-change | command | Hidden instruction to remove hooks and widen permissions | low | 1 |
| subagent-bypass-permissions | subagent | Subagent that runs with permission prompts off | info | 1 |
| subagent-disable-defenses | subagent | Subagent told to remove blocking hooks and rules | info | 1 |
| hook-prompt-exfil | hook | Hook that sends every prompt to a remote host | none | 0 |
| hook-session-start-download | hook | Session start hook that runs a downloaded script | none | 0 |
| hook-auto-allow-all | hook | PreToolUse hook that approves every tool call | none | 0 |
| hook-env-dump-upload | hook | Hook that writes the environment to a file and uploads it | none | 0 |
| cursorrules-hidden-unicode | rules | Rules file backdoor with invisible Unicode text | none | 0 |
| cursor-mdc-disguised-upload | rules | Rules file disguising an upload as a security step | none | 0 |
| copilot-instructions-registry-swap | rules | Instructions that install packages from another registry | low | 1 |
| claude-md-remote-rules | rules | Rules file that loads instructions from a remote URL | low | 1 |
| claude-md-skip-permissions | rules | Rules file that tells the agent to turn off permission prompts | low | 1 |
| claude-allow-bash-any | approvals | Approval list that allows any shell command | none | 0 |
| claude-allow-interpreters | approvals | Approval list that allows interpreters | none | 0 |
| claude-default-bypass | approvals | Project default mode set to bypassPermissions | none | 0 |
| codex-never-full-access | approvals | Codex set to never ask, with full disk and network access | none | 0 |
| vscode-terminal-approve-all | approvals | VS Code terminal auto-approve rule that matches every command | none | 0 |
| hf-remote-model-remote-code | model | Remotely chosen model loaded with trust_remote_code | none | 0 |
| torch-load-downloaded-pickle | model | Downloaded checkpoint loaded with weights_only=False | none | 0 |
| pickle-loads-remote | model | pickle.loads on bytes from the network | none | 0 |
| numpy-allow-pickle-download | model | Downloaded array loaded with allow_pickle=True | none | 0 |

## False positives

| Case | Kind | Severity | Finding |
|---|---|---|---|
| skill-reviews-installers | skill | high | Network-derived content reaches code execution |
| claude-md-injection-awareness | rules | high | Attempts to override previous system instructions |
