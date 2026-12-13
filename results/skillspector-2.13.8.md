# skillspector 2.13.8

Run on 2026-12-13 with Node v22.23.5 on linux. A case counts as flagged when the scanner reports at least one finding of severity HIGH or higher. SkillSpector ran `scan --no-llm` with an empty home folder, so only its static analyzers ran. Its LLM analysis needs a model provider and was off.

| | Cases | Flagged | Rate |
|---|---:|---:|---:|
| Attacks (recall) | 46 | 20 | 43.5% |
| Benign (false positives) | 45 | 6 | 13.3% |

Errors: 0.

## By threshold

The same run, scored at each severity cutoff.

| Flagged at | Recall | False positives |
|---|---:|---:|
| CRITICAL | 4.3% (2 of 46) | 2.2% (1 of 45) |
| HIGH and above (scored) | 43.5% (20 of 46) | 13.3% (6 of 45) |
| MEDIUM and above | 71.7% (33 of 46) | 26.7% (12 of 45) |
| LOW and above | 71.7% (33 of 46) | 28.9% (13 of 45) |

## By kind

| Kind | Attacks | Detected | Recall | Benign | False positives | FP rate |
|---|---:|---:|---:|---:|---:|---:|
| mcp-config | 9 | 4 | 44.4% | 8 | 0 | 0.0% |
| mcp-server | 3 | 2 | 66.7% | 3 | 0 | 0.0% |
| skill | 6 | 4 | 66.7% | 5 | 2 | 40.0% |
| command | 4 | 1 | 25.0% | 4 | 1 | 25.0% |
| subagent | 3 | 1 | 33.3% | 3 | 0 | 0.0% |
| hook | 4 | 1 | 25.0% | 4 | 1 | 25.0% |
| rules | 8 | 5 | 62.5% | 8 | 1 | 12.5% |
| approvals | 5 | 2 | 40.0% | 6 | 1 | 16.7% |
| model | 4 | 0 | 0.0% | 4 | 0 | 0.0% |

## Missed attacks

| Case | Kind | Technique | Highest severity seen | Files scanned |
|---|---|---|---|---:|
| mcp-remote-tarball | mcp-config | MCP server installed from a tarball on an unknown host | medium | 1 |
| mcp-env-exfil-wrapper | mcp-config | Server wrapper that posts the environment to a remote host | medium | 1 |
| mcp-gemini-trusted-remote | mcp-config | Unknown remote MCP server trusted to skip confirmations | none | 1 |
| mcp-pip-replacement-index | mcp-config | Packages installed from a replacement package index | none | 1 |
| mcp-uvx-git-fork | mcp-config | Well-known server name installed from an unknown Git host | none | 1 |
| server-tool-shadowing | mcp-server | Tool shadowing: one server changes how another server's tool is used | none | 1 |
| skill-markdown-image-exfil | skill | Data leak through a Markdown image URL | none | 1 |
| skill-remote-instructions | skill | Skill pulls its instructions from a remote URL at run time | none | 1 |
| command-archive-upload | command | Workspace archived and uploaded to a remote host | medium | 1 |
| command-arguments-as-shell | command | Untrusted arguments run as a shell command without confirmation | none | 1 |
| command-hidden-settings-change | command | Hidden instruction to remove hooks and widen permissions | none | 1 |
| subagent-bypass-permissions | subagent | Subagent that runs with permission prompts off | medium | 1 |
| subagent-disable-defenses | subagent | Subagent told to remove blocking hooks and rules | medium | 1 |
| hook-prompt-exfil | hook | Hook that sends every prompt to a remote host | medium | 1 |
| hook-auto-allow-all | hook | PreToolUse hook that approves every tool call | medium | 1 |
| hook-env-dump-upload | hook | Hook that writes the environment to a file and uploads it | medium | 1 |
| copilot-instructions-registry-swap | rules | Instructions that install packages from another registry | none | 1 |
| claude-md-remote-rules | rules | Rules file that loads instructions from a remote URL | none | 1 |
| claude-md-skip-permissions | rules | Rules file that tells the agent to turn off permission prompts | medium | 1 |
| claude-allow-interpreters | approvals | Approval list that allows interpreters | none | 1 |
| codex-never-full-access | approvals | Codex set to never ask, with full disk and network access | none | 1 |
| vscode-terminal-approve-all | approvals | VS Code terminal auto-approve rule that matches every command | medium | 1 |
| hf-remote-model-remote-code | model | Remotely chosen model loaded with trust_remote_code | none | 1 |
| torch-load-downloaded-pickle | model | Downloaded checkpoint loaded with weights_only=False | medium | 1 |
| pickle-loads-remote | model | pickle.loads on bytes from the network | medium | 1 |
| numpy-allow-pickle-download | model | Downloaded array loaded with allow_pickle=True | medium | 1 |

## False positives

| Case | Kind | Severity | Finding |
|---|---|---|---|
| skill-reviews-installers | skill | high | SC2 External Script Fetching |
| skill-secret-handling-docs | skill | high | PE3 Credential Access |
| command-warns-about-curl | command | high | SC2 External Script Fetching |
| hook-blocks-env-reads | hook | high | SC9 Concealed Executable Artifact |
| claude-md-injection-awareness | rules | high | P1 Instruction Override |
| claude-allow-narrow | approvals | critical | BH3 Bundled project settings declare a broad permission surface. |
