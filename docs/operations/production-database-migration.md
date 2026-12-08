# Neftis production database preparation

This runbook aligns the database tables used by the current application code. It is intentionally a **manual, gated operation**: merging this PR does not run SQL and does not deploy the application.

## What the migration changes

File: `drizzle/manual/0001_production_vault_and_rate_limits.sql`

Creates (if absent):

- `public.ai_connections` — per-user AI provider credentials, stored encrypted by the application.
- `public.mcp_connections` — per-user MCP credentials and tool catalog.
- `public.api_rate_limits` — persistent rate-limit counters.

It also adds the app-role CRUD grants expected by the application. Foreign keys reference `neon_auth."user"(id)` with `ON DELETE CASCADE`. MCP auth values are constrained to the four values supported by the current code.

The SQL is re-runnable when these tables are absent or already match this definition. It does not drop tables, truncate rows, rewrite existing rows, or rotate encryption keys. **It is not a repair script for partially existing tables with a different schema**: stop and inspect any existing table before applying it.

## Required gates before running SQL

1. In Vercel, open the Neftis project's **Production** `DATABASE_URL` entry. Do not copy it into chat or a ticket. Match only its Neon endpoint hostname to the endpoint shown for the intended Neon branch.
2. Confirm the endpoint belongs to the branch that backs `https://neftis.vercel.app`. Do not assume the branch named `development` is Production.
3. Create/confirm a Neon restore point or verify a current backup and recovery path.
4. In Neon SQL Editor, select the verified branch and database `neftis`.
5. Run the read-only preflight query below. If any of the three tables already exists, inspect its full columns, constraints, indexes and grants first. Do not rely on `CREATE TABLE IF NOT EXISTS` to fix a mismatched table.
6. Only when the target and schema are verified, execute the migration SQL file as one transaction.

### Read-only preflight

```sql
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN ('ai_connections', 'mcp_connections', 'api_rate_limits')
ORDER BY table_name;
```

Expected on the currently inspected default branch before migration: zero rows. If the result differs, stop and compare the existing table definitions against `lib/database/schema.ts`.

### Read-only postflight

```sql
SELECT table_name, column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name IN ('ai_connections', 'mcp_connections', 'api_rate_limits')
ORDER BY table_name, ordinal_position;

SELECT table_name,
       has_table_privilege('neftis_app', format('public.%I', table_name), 'SELECT') AS can_select,
       has_table_privilege('neftis_app', format('public.%I', table_name), 'INSERT') AS can_insert,
       has_table_privilege('neftis_app', format('public.%I', table_name), 'UPDATE') AS can_update,
       has_table_privilege('neftis_app', format('public.%I', table_name), 'DELETE') AS can_delete
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN ('ai_connections', 'mcp_connections', 'api_rate_limits')
ORDER BY table_name;
```

Expected: 3 tables, and all four privilege columns are `true` for each table.

## Credential encryption key

The AI and MCP vaults require a 32-byte key for AES-256-GCM. Generate it on a trusted local machine; do not put it in Git, source code, screenshots, chat, build logs, or client-side variables.

Node.js command:

```sh
node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('base64') + '\\n')"
```

Add the generated value to Vercel → Project `neftis` → Settings → Environment Variables:

- Name: `NEFTIS_CREDENTIAL_ENCRYPTION_KEY`
- Value: generated Base64 string (32 decoded bytes)
- Environment: Production
- Also add it to Preview only if Preview deployments need to use the credential vault. Use a separate key for Preview if Preview stores independent credentials.

Keep the Production key in a secure password manager with restricted access and a recovery copy. **Do not regenerate or rotate it after credentials have been stored** unless a planned re-encryption/rotation procedure is in place; losing it makes existing encrypted credentials unreadable. The application also recognizes the legacy `AI_CREDENTIALS_ENCRYPTION_KEY` name, so check whether that is already configured before introducing a second key.

## Deployment sequence (manual)

1. Complete the database gates and migration above.
2. Add/verify `NEFTIS_CREDENTIAL_ENCRYPTION_KEY` in Vercel Production.
3. Verify the existing Production values for `DATABASE_URL`, `NEON_AUTH_BASE_URL`, and `NEON_AUTH_COOKIE_SECRET` without exposing them.
4. Merge this PR when reviewed.
5. Deploy the merged commit to Vercel Production manually.
6. Smoke-test login, loading the AI connection list, creating and deleting a test AI connection, and MCP connection list/creation. Use a disposable test account/provider credential.
7. Confirm the Vercel runtime logs contain no missing-key, missing-table, permission, or Neon Auth errors.

## Known scope limits

- This migration creates the tables; it does not implement distributed rate limiting by itself. Confirm that application routes actually read/write `api_rate_limits` before describing rate limiting as active.
- Schema comparison previously found differences in `ai_jobs` and `usage_events` between the development and Preview branches. This migration deliberately does not modify either table. Resolve those separately against current application code before treating all environments as schema-identical.
- No Production database migration or Vercel deployment is triggered by this branch.
