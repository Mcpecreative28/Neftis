# MCP credential vault

The connector vault keeps MCP API tokens out of browser storage and chat request bodies.

## Required setup

1. Generate a 32-byte encryption key locally:

   ```sh
   openssl rand -base64 32
   ```

2. Add the output as `NEFTIS_CREDENTIAL_ENCRYPTION_KEY` in Vercel for Development, Preview and Production. Keep the value private; do not put it in GitHub, client-side variables, screenshots or chat.
3. Apply `migrations/0002_mcp_credential_vault.sql` to the target Neon database. Back up the database first.
4. Deploy the matching application branch only after the migration and environment variable are present.

The application validates that the key decodes to exactly 32 bytes. AES-256-GCM uses a fresh 12-byte IV for each credential and binds ciphertext to the owning account and connection ID.

## Data flow

- The browser submits a credential once during connection creation.
- The server validates the HTTPS destination, performs MCP discovery, encrypts the credential and stores ciphertext/IV/tag.
- List and mutation responses contain safe metadata only.
- Chat submits connection IDs and selected tool names, never the remote URL, credential or tool schema.
- The server checks ownership, intersects requested tools with the saved allowlist, decrypts the credential in memory and calls the remote MCP endpoint.
- Disconnect deletes the account-owned record.

## Operational requirements

- Back up the encryption key independently from the database. Database backups without the key cannot restore usable connections; the key without the database cannot restore records.
- Do not replace the key to rotate it. A key rotation procedure must decrypt and re-encrypt every record with a new key/version.
- Rotate provider tokens if they may have been exposed on an untrusted device or through logs/screenshots.
- Configure edge rate limits for `POST /api/mcp`, `POST /api/mcp/:id/refresh`, and `POST /api/chat`. In-memory per-instance counters are not a substitute for distributed rate limiting.
- The vault currently covers MCP credentials only. BYOK AI provider credentials remain browser-local and are sent in chat requests; do not treat the whole product as having server-side encrypted key storage.
- This feature still requires migration, environment configuration, build/runtime verification and cross-account authorization tests before production use.
