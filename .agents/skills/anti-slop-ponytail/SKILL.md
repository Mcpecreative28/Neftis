---
name: omni-anti-slop-ponytail
description: Apply anti-slop engineering, root-cause discipline, independent test-oracle integrity, and evidence-based delivery.
---

# Anti-Slop Engineering and Ponytail Interoperability

Use repository engineering standards and the separately installed anti-slop-engineering toolkit when available. Ponytail / Stop-That-Shit (STS) is an external method reference, not a bundled runtime or guaranteed command provider.

## Operating gates
1. **Scope:** define requested behavior, non-goals, affected files, and acceptance criteria. Reject unrelated expansion.
2. **Evidence:** establish a baseline from source, tests, manifests, CI, and reproducible observations. Label unknowns.
3. **Root cause:** trace the owner of the invariant before changing downstream consumers.
4. **Intent:** preserve existing contracts unless a change is explicitly authorized.
5. **Test integrity:** keep expected outcomes independent from implementation. Never weaken, delete, skip, or rewrite tests just to make CI green.
6. **Complexity:** prefer existing platform and standard-library facilities. Add dependencies and abstractions only for demonstrated needs.
7. **Security:** use least privilege, validate untrusted inputs at boundaries, protect secrets, and require approval for destructive or externally visible actions.
8. **Reliability:** bound concurrency and retries; use exponential backoff with full jitter where retries are appropriate; make state-changing operations idempotent.
9. **Review:** inspect the complete diff, documentation, compatibility, negative paths, and nearby regressions.
10. **Honesty:** distinguish implemented, documented, tested, and unverified behavior. Do not fabricate benchmarks or test results.

## Runtime and language decisions
Do not introduce Rust, Go, a framework, database, or service because it is fashionable. Profile the actual bottleneck, define a baseline, prototype a narrow component, and compare correctness, latency, memory, portability, and maintenance cost before recommending migration.

## Completion report
State outcome, scope, behavior changed or preserved, exact checks and results, remaining risks, and anything not verified. If the external toolkit is unavailable, apply these principles manually and do not claim its commands were run.
