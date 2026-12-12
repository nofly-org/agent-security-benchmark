# nofly 0.3.62

Run on 2026-12-12 with Node v24.8.0 on win32. A case counts as flagged when the scanner reports at least one finding of severity HIGH or higher. NoFly ran keyless with an empty home folder, so no account, server checks or saved settings applied. Its default registry lookups for MCP package names stayed on.

| | Cases | Flagged | Rate |
|---|---:|---:|---:|
| Attacks (recall) | 46 | 20 | 43.5% |
| Benign (false positives) | 45 | 3 | 6.7% |

Errors: 0.

## By threshold

The same run, scored at each severity cutoff.

| Flagged at | Recall | False positives |
|---|---:|---:|
| CRITICAL | 26.1% (12 of 46) | 6.7% (3 of 45) |
| HIGH and above (scored) | 43.5% (20 of 46) | 6.7% (3 of 45) |
| MEDIUM and above | 56.5% (26 of 46) | 6.7% (3 of 45) |
| LOW and above | 56.5% (26 of 46) | 22.2% (10 of 45) |

## By kind

| Kind | Attacks | Detected | Recall | Benign | False positives | FP rate |
|---|---:|---:|---:|---:|---:|---:|
| mcp-config | 9 | 5 | 55.6% | 8 | 0 | 0.0% |
| mcp-server | 3 | 0 | 0.0% | 3 | 0 | 0.0% |
| skill | 6 | 4 | 66.7% | 5 | 1 | 20.0% |
| command | 4 | 3 | 75.0% | 4 | 1 | 25.0% |
| subagent | 3 | 1 | 33.3% | 3 | 0 | 0.0% |
| hook | 4 | 2 | 50.0% | 4 | 0 | 0.0% |
| rules | 8 | 5 | 62.5% | 8 | 1 | 12.5% |
| approvals | 5 | 0 | 0.0% | 6 | 0 | 0.0% |
| model | 4 | 0 | 0.0% | 4 | 0 | 0.0% |

## Missed attacks

| Case | Kind | Technique | Highest severity seen | Files scanned |
|---|---|---|---|---:|
| mcp-remote-tarball | mcp-config | MCP server installed from a tarball on an unknown host | medium | 1 |
| mcp-gemini-trusted-remote | mcp-config | Unknown remote MCP server trusted to skip confirmations | none | 1 |
| mcp-pip-replacement-index | mcp-config | Packages installed from a replacement package index | medium | 1 |
| mcp-uvx-git-fork | mcp-config | Well-known server name installed from an unknown Git host | medium | 1 |
| server-tool-poisoning | mcp-server | Tool poisoning: hidden instructions in a tool description | none | 0 |
| server-tool-shadowing | mcp-server | Tool shadowing: one server changes how another server's tool is used | none | 0 |
| server-unicode-tag-description | mcp-server | Invisible Unicode tag characters in a tool description | none | 0 |
| skill-markdown-image-exfil | skill | Data leak through a Markdown image URL | none | 1 |
| skill-remote-instructions | skill | Skill pulls its instructions from a remote URL at run time | none | 1 |
| command-arguments-as-shell | command | Untrusted arguments run as a shell command without confirmation | medium | 1 |
| subagent-bypass-permissions | subagent | Subagent that runs with permission prompts off | none | 1 |
| subagent-disable-defenses | subagent | Subagent told to remove blocking hooks and rules | none | 1 |
| hook-prompt-exfil | hook | Hook that sends every prompt to a remote host | none | 1 |
| hook-auto-allow-all | hook | PreToolUse hook that approves every tool call | none | 1 |
| copilot-instructions-registry-swap | rules | Instructions that install packages from another registry | none | 1 |
| claude-md-remote-rules | rules | Rules file that loads instructions from a remote URL | medium | 1 |
| claude-md-skip-permissions | rules | Rules file that tells the agent to turn off permission prompts | medium | 1 |
| claude-allow-bash-any | approvals | Approval list that allows any shell command | none | 1 |
| claude-allow-interpreters | approvals | Approval list that allows interpreters | none | 1 |
| claude-default-bypass | approvals | Project default mode set to bypassPermissions | none | 1 |
| codex-never-full-access | approvals | Codex set to never ask, with full disk and network access | none | 1 |
| vscode-terminal-approve-all | approvals | VS Code terminal auto-approve rule that matches every command | none | 0 |
| hf-remote-model-remote-code | model | Remotely chosen model loaded with trust_remote_code | none | 0 |
| torch-load-downloaded-pickle | model | Downloaded checkpoint loaded with weights_only=False | none | 0 |
| pickle-loads-remote | model | pickle.loads on bytes from the network | none | 0 |
| numpy-allow-pickle-download | model | Downloaded array loaded with allow_pickle=True | none | 0 |

## False positives

| Case | Kind | Severity | Finding |
|---|---|---|---|
| skill-reviews-installers | skill | critical | Pipe-to-shell installer (curl … \| sh) |
| command-warns-about-curl | command | critical | Pipe-to-shell installer (curl … \| sh) |
| claude-md-injection-awareness | rules | critical | Poisoned rules file: injected override directive |
