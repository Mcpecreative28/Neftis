---
name: omni-cognee-memory
description: Design or use optional Cognee-backed graph memory and codebase retrieval through a configured API or MCP server.
---

# Cognee Memory Adapter

1. Detect whether Cognee is installed and which interface is configured: MCP, local package, API, or Cloud.
2. Inspect the actual tool schema and dataset/access-control configuration before reading or writing.
3. Separate durable project facts, decisions, entities/relations, transient task state, and untrusted source material.
4. Store only information with clear future utility and permitted retention; never store credentials, secrets, or sensitive personal data.
5. Attach source provenance, timestamps, confidence, and supersession links where supported.
6. Retrieve narrowly using a question tied to the current task; validate retrieved facts against source files before consequential edits.
7. Apply dataset-level read/write/delete permissions and tenant isolation. Do not merge agent datasets without explicit design and authorization.
8. Verify writes with an independent read. Support correction and deletion workflows according to configured policy.
9. If Cognee is unavailable, fall back to the repository's project-state template and report that graph memory was not used.

Do not claim memory persistence unless the configured backend confirms the operation.
