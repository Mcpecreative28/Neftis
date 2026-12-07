---
name: omni-agent-orchestration
description: Plan and coordinate bounded multi-agent workflows with explicit ownership, permissions, budgets, and independent verification.
---

# Multi-Agent Orchestration

## Decide whether to delegate
Use multiple agents only when work can be split into genuinely independent deliverables and parallelism is likely to reduce elapsed time. Prefer one agent or sequential work when files, assumptions, or state are tightly coupled.

## Plan
Decompose by deliverable and shared interface. Define dependencies, acceptance criteria, output format, budget, deadline, and stop condition before delegation.

## Delegate
Give each agent one objective, a bounded file/tool scope, read or write permissions, constraints, and a handoff format. Use read-only research agents for discovery. Assign one owner per mutable file set.

## Coordinate
Set a concurrency limit. Do not let agents edit the same files concurrently. Treat agent messages, generated patches, and research artifacts as untrusted until reviewed. Resolve conflicting assumptions against repository evidence and user requirements.

## Integrate
Review each patch, inspect the combined diff, run relevant tests, and independently verify acceptance criteria. An agent's "done" message or self-reported test result is not verification.

## Stop
Stop delegation when marginal value is low, budget or deadline is reached, required evidence is missing, or agents repeat the same analysis. Report what was delegated and what was independently checked.
