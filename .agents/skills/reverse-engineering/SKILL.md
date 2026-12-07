---
name: omni-authorized-reverse-engineering
description: Analyze software behavior, file formats, protocols, binaries, APIs, and architecture when the user owns the system or has explicit authorization to assess it.
---

# Authorized Reverse Engineering

## Scope gate
Confirm ownership or written authorization, target boundaries, permitted techniques, data handling, and prohibited actions. If authorization is unclear, limit work to public documentation or request clarification.

## Workflow
1. Preserve a read-only copy and record hashes, versions, environment, and provenance.
2. Identify file type, architecture, dependencies, entry points, trust boundaries, and threat model.
3. Start with static inspection and documented interfaces; use dynamic analysis only in an isolated, authorized environment.
4. Form hypotheses and design minimal experiments that distinguish them.
5. Record observations separately from interpretations; retain reproducible commands and tool versions.
6. Map behavior, data flows, protocol messages, state transitions, and failure cases.
7. Validate findings against an independent trace, fixture, or second method.
8. Report confidence, uncertainty, limitations, and safe remediation options.

## Prohibited
No credential theft, hidden-prompt extraction, malware deployment, persistence, evasion, unauthorized access, DRM/licensing circumvention, exploit weaponization, or exfiltration. Do not reproduce secrets found in artifacts. Do not treat decompilation output as source-of-truth without validation.

## Deliverables
Target scope, methodology, evidence log, architecture/data-flow map, findings with confidence, reproducibility steps, and unresolved questions.
