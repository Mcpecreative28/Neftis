# Neftis

AI and community that works on a cheap phone.

Neftis runs in the browser, so you don't need a laptop or a fast device. Plug in your own API key from any AI provider (plenty of them have free tiers) and use chat, tools and learning material from there.

Live site: https://neftis.vercel.app

## Why

Free API keys exist, but most tools built around them assume a desktop and some comfort with the command line. Plenty of students and young developers only have a phone, often a slow one, and can't pay for a subscription. Neftis is an attempt to make that setup actually usable.

The main ideas:

- Light pages that stay usable on low-spec phones
- Bring your own key, with no lock-in to one provider
- Tools, games, learning and community in one place
- AI provider and MCP credentials stored in an authenticated, account-scoped encrypted vault (implementation in progress; requires database migrations and a server key)

## Where it stands

The current integration work is in PR [#59](https://github.com/Mcpecreative28/Neftis/pull/59) on `product/neftis-experience-platform`. Authentication and Neon database foundations exist. The AI provider and MCP credential vaults are implemented in this branch but are not production-ready until both SQL migrations are applied, the encryption key is configured, and the branch passes fresh build/runtime checks.

Still outstanding:

- key rotation tooling, distributed request rate limits, token/usage quotas and database RLS strategy
- verified per-user quotas and abuse controls
- private file uploads and camera capture
- live integration and mobile/desktop interaction QA

The plan and the security rules for each piece are in [docs/architecture.md](docs/architecture.md).

## Stack

Next.js (App Router) with React and TypeScript, Tailwind CSS, Neon Postgres with Drizzle, Neon Auth, deployed on Vercel. Cloudflare R2 is planned for file storage.

## Run it locally

You need Node.js and npm.

```bash
git clone https://github.com/Mcpecreative28/Neftis.git
cd Neftis
git checkout product/neftis-experience-platform
npm install
cp .env.example .env.local
npm run dev
```

Open `.env.local` and fill in `DATABASE_URL`, `NEON_AUTH_BASE_URL`, and `NEON_AUTH_COOKIE_SECRET` (at least 32 characters). For the MCP vault, generate a 32-byte key with `openssl rand -base64 32` and set it as `NEFTIS_CREDENTIAL_ENCRYPTION_KEY`. Apply [`migrations/0002_mcp_credential_vault.sql`](migrations/0002_mcp_credential_vault.sql) and [`migrations/0003_ai_credential_vault.sql`](migrations/0003_ai_credential_vault.sql), plus [`migrations/0004_api_rate_limits.sql`](migrations/0004_api_rate_limits.sql) and [`migrations/0005_workspace_memories.sql`](migrations/0005_workspace_memories.sql) to the Neon database before enabling saved AI or MCP connections. Never commit the generated key. See [the credential vault security guide](docs/security/mcp-credential-vault.md).

Before sending a pull request, run `npm run lint` and `npm run build`.

## AI agent workflow

The repository includes portable KAVETH operating instructions adapted from [OMNI-Intelligence-X](https://github.com/Mcpecreative28/OMNI-Intelligence-X). Start with [AGENTS.md](AGENTS.md), then read the [AI operations guide](docs/ai-operations/README.md) and load only the relevant skill from [`.agents/skills/`](.agents/skills/). These instructions improve workflow consistency; they do not add model capabilities, credentials, tools, or external runtimes by themselves.

## Contributing

Help is welcome, especially testing on real low-end phones. See [CONTRIBUTING.md](CONTRIBUTING.md) and the open issues.

## Security

Never commit real keys or `.env` files. If you find a security problem, please don't post it in a public issue. Message the maintainer privately on GitHub instead.

## License

No license has been added yet, so for now all rights are reserved by the maintainer.
