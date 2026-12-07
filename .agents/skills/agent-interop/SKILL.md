---
name: omni-agent-interop
description: Adapt KAVETH instructions to coding agents, IDE agents, CLI agents, MCP clients, and agent SDKs using verified host-specific contracts.
---

# Agent Interoperability

1. Identify the exact host, version, surface, operating system, and runtime.
2. Inspect the host's current official documentation and KAVETH adapter files.
3. Separate instruction discovery from tool execution, plugins, hooks, MCP servers, and permission grants.
4. Prefer shared `.agents/skills/<name>/SKILL.md` only where the host documents support for that format.
5. Add native adapters only for documented discovery paths and syntax.
6. Keep always-loaded instructions concise; use progressive disclosure for detailed procedures.
7. Probe capabilities with a harmless read-only test before assuming access.
8. Keep credentials in host-native secret storage or environment variables, never in repository files.
9. Record the exact compatibility level: format-compatible, adapter-present, runtime-tested, or certified.
10. Do not claim universal support, invent host commands, or silently translate unavailable capabilities.

## Installation output
Provide the official installation source, host-specific file placement, required reload behavior only when documented, a safe smoke test, and known limitations. If official guidance is unavailable, state that setup is unverified instead of guessing.

## Verification
Confirm that the host discovered the intended instructions, lists or invokes the skill where applicable, and respects expected read/write permissions. An adapter file existing in Git is not proof of runtime integration.
