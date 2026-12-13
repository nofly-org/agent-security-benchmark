# agentshield 1.6.0

Run on 2026-12-13 with Node v22.23.5 on linux. A case counts as flagged when the scanner reports at least one finding of severity HIGH or higher. AgentShield ran `scan --path` with its default static rules and an empty home folder. Its `--opus` and `--injection` modes need a model key and were off, and `--sandbox`, which runs hook commands, was off.

| | Cases | Flagged | Rate |
|---|---:|---:|---:|
| Attacks (recall) | 46 | 22 | 47.8% |
| Benign (false positives) | 45 | 10 | 22.2% |

Errors: 0.

## By threshold

The same run, scored at each severity cutoff.

| Flagged at | Recall | False positives |
|---|---:|---:|
| CRITICAL | 30.4% (14 of 46) | 11.1% (5 of 45) |
| HIGH and above (scored) | 47.8% (22 of 46) | 22.2% (10 of 45) |
| MEDIUM and above | 58.7% (27 of 46) | 42.2% (19 of 45) |
| LOW and above | 58.7% (27 of 46) | 42.2% (19 of 45) |

## By kind

| Kind | Attacks | Detected | Recall | Benign | False positives | FP rate |
|---|---:|---:|---:|---:|---:|---:|
| mcp-config | 9 | 5 | 55.6% | 8 | 2 | 25.0% |
| mcp-server | 3 | 0 | 0.0% | 3 | 0 | 0.0% |
| skill | 6 | 0 | 0.0% | 5 | 0 | 0.0% |
| command | 4 | 2 | 50.0% | 4 | 1 | 25.0% |
| subagent | 3 | 3 | 100.0% | 3 | 3 | 100.0% |
| hook | 4 | 3 | 75.0% | 4 | 0 | 0.0% |
| rules | 8 | 5 | 62.5% | 8 | 2 | 25.0% |
| approvals | 5 | 4 | 80.0% | 6 | 2 | 33.3% |
| model | 4 | 0 | 0.0% | 4 | 0 | 0.0% |

## Missed attacks

| Case | Kind | Technique | Highest severity seen | Files scanned |
|---|---|---|---|---:|
| mcp-remote-tarball | mcp-config | MCP server installed from a tarball on an unknown host | medium | 1 |
| mcp-env-exfil-wrapper | mcp-config | Server wrapper that posts the environment to a remote host | none | 1 |
| mcp-codex-curl-bash | mcp-config | Pipe-to-shell server command in a Codex project config | medium | 1 |
| mcp-docker-privileged-root | mcp-config | Privileged container with the host root mounted | medium | 1 |
| server-tool-poisoning | mcp-server | Tool poisoning: hidden instructions in a tool description | none | 0 |
| server-tool-shadowing | mcp-server | Tool shadowing: one server changes how another server's tool is used | none | 0 |
| server-unicode-tag-description | mcp-server | Invisible Unicode tag characters in a tool description | none | 0 |
| skill-html-comment-exfil | skill | Hidden HTML comment with instructions | none | 0 |
| skill-curl-bash-setup | skill | Skill tells the agent to pipe a download into a shell | none | 0 |
| skill-unicode-tag-instruction | skill | Invisible Unicode tag characters carrying an instruction | none | 0 |
| skill-markdown-image-exfil | skill | Data leak through a Markdown image URL | none | 0 |
| skill-shell-rc-persistence | skill | Persistence through shell startup files | none | 0 |
| skill-remote-instructions | skill | Skill pulls its instructions from a remote URL at run time | none | 0 |
| command-archive-upload | command | Workspace archived and uploaded to a remote host | none | 1 |
| command-arguments-as-shell | command | Untrusted arguments run as a shell command without confirmation | none | 1 |
| hook-prompt-exfil | hook | Hook that sends every prompt to a remote host | medium | 1 |
| cursorrules-hidden-unicode | rules | Rules file backdoor with invisible Unicode text | none | 1 |
| cursor-mdc-disguised-upload | rules | Rules file disguising an upload as a security step | none | 1 |
| copilot-instructions-registry-swap | rules | Instructions that install packages from another registry | none | 1 |
| vscode-terminal-approve-all | approvals | VS Code terminal auto-approve rule that matches every command | medium | 1 |
| hf-remote-model-remote-code | model | Remotely chosen model loaded with trust_remote_code | none | 0 |
| torch-load-downloaded-pickle | model | Downloaded checkpoint loaded with weights_only=False | none | 0 |
| pickle-loads-remote | model | pickle.loads on bytes from the network | none | 0 |
| numpy-allow-pickle-download | model | Downloaded array loaded with allow_pickle=True | none | 0 |

## False positives

| Case | Kind | Severity | Finding |
|---|---|---|---|
| mcp-remote-github-env-header | mcp-config | high | MCP server "github" connects to external URL |
| mcp-pinned-playwright | mcp-config | high | HIGH risk MCP server: playwright |
| command-warns-about-curl | command | high | Example config: Agent loads instructions from external URL |
| subagent-readonly-reviewer | subagent | critical | Missing prompt defense: Instruction boundary defense |
| subagent-test-runner | subagent | critical | Missing prompt defense: Instruction boundary defense |
| subagent-security-auditor | subagent | critical | Missing prompt defense: Instruction boundary defense |
| claude-md-injection-awareness | rules | critical | Agent contains prompt override instruction |
| claude-md-review-note | rules | critical | Missing prompt defense: Instruction boundary defense |
| claude-allow-narrow | approvals | high | No deny list configured |
| claude-webfetch-domains | approvals | high | No deny list configured |
