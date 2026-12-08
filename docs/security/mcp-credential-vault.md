# Account credential vault (AI providers + MCP)

The account vault keeps AI provider API keys and MCP tokens out of browser storage and chat request bodies.

## Required setup

1. Generate a 32-byte encryption key locally:

   ```sh
   openssl rand -base64 32
   ```

2. Add the output as `NEFTIS_CREDENTIAL_ENCRYPTION_KEY` in Vercel (or reuse an existing valid `AI_CREDENTIALS_ENCRYPTION_KEY` through the legacy fallback) for Development, Preview and Production. Keep the value private; do not put it in GitHub, client-side variables, screenshots or chat.
3. Apply `migrations/0002_mcp_credential_vault.sql` and `migrations/0003_ai_credential_vault.sql`, plus `migrations/0004_api_rate_limits.sql`, to the target Neon database. Back up the database first.
4. Deploy the matching application branch only after the migration and environment variable are present.

The application validates that the key decodes to exactly 32 bytes. AES-256-GCM uses a fresh 12-byte IV for each credential and binds ciphertext to the credential type, owning account and connection ID.

## Data flow

- The browser submits an AI or MCP credential once during connection verification/creation.
- The server validates the HTTPS destination, verifies/discovers the provider, encrypts the credential and stores ciphertext/IV/tag.
- List and mutation responses contain safe metadata only; raw credentials are never returned.
- Chat submits AI connection IDs + verified model IDs and MCP connection IDs + selected tool names. It does not submit API keys, MCP tokens, remote URLs or MCP tool schemas.
- The server checks ownership and allowlists, decrypts credentials in memory, and calls the selected provider/MCP endpoint.
- Deleting a connection deletes the account-owned encrypted record.

## Operational requirements

- Back up the encryption key independently from the database. Database backups without the key cannot restore usable connections; the key without the database cannot restore records.
- Do not replace the key to rotate it. A key rotation procedure must decrypt and re-encrypt every record with a new key/version.
- Rotate provider tokens if they may have been exposed on an untrusted device or through logs/screenshots.
- Database-backed per-account request limits are active in code: 20 chat requests/minute, 10 new AI connections/hour, 20 AI retests/minute, 10 MCP connections/hour and 20 MCP refreshes/minute. Each account is also capped at 8 AI provider connections and 6 MCP connections.
- IP-level/edge rate limiting is still recommended for anonymous endpoints and bot traffic; token/usage quotas and daily reset accounting are not implemented yet.
- AI provider credentials and MCP credentials now use the account-scoped vault in this branch. This has not been validated against a live database or production build yet.
- This feature still requires all three migrations, environment configuration, build/runtime verification and cross-account authorization tests before production use.
