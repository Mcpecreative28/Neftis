# Neftis

**AI and community for everyone, even on a low-end phone.**

Neftis is an open-source web platform that makes AI tools reachable for people who only have an entry-level smartphone and a small budget. Instead of requiring a powerful device or an expensive subscription, Neftis runs in the browser and lets you connect your own API key (BYOK) from any model provider, including the many that offer free tiers.

Live site: https://neftis.vercel.app

> **Status: early stage.** The visual shell is live, and the backend foundation is being rebuilt on the `rebuild/platform-foundation` branch. See [Roadmap](#roadmap) for what is working and what is planned. Nothing in this README claims a feature is finished before it is.

## Why Neftis exists

Many AI providers give free API access, but using it usually means desktop tools, command lines, or technical setup. A lot of developers and students, especially those with limited budget, only have a phone, and often a slow one. Neftis aims to close that gap:

- **Mobile-first and lightweight**: designed to stay usable on low-spec phones.
- **Bring your own key**: use free-tier keys from the provider you prefer; no lock-in to a single vendor.
- **Community and learning**: tools, games, learning material, and a community space in one place.
- **Security-minded**: provider keys are meant to be encrypted at rest and never returned to the browser.

## Planned routes

`/`, `/ai`, `/tools`, `/games`, `/learn`, `/community`, `/services`, `/login`, `/register`, `/dashboard`, `/profile`, `/settings`, `/admin`

## Tech stack

- Next.js (App Router), React, TypeScript
- Tailwind CSS
- Neon PostgreSQL + Drizzle ORM
- Neon Auth (email/password, Google; GitHub planned)
- Planned: Cloudflare R2 for private file storage
- Deployed on Vercel

Provider adapters planned: Gemini native API, OpenAI-compatible endpoints (custom base URL), Anthropic native API.

## Roadmap

The full contract is in [docs/architecture.md](docs/architecture.md).

- [x] Visual shell (themes, language, RTL, tools UI)
- [ ] Typed environment validation, database schema, migrations, authentication
- [ ] Encrypted provider connections (AES-256-GCM) and provider adapter layer
- [ ] Per-user usage accounting and quotas
- [ ] Private uploads and camera capture with file-picker fallback
- [ ] Dashboard, profile, settings, admin controls, community persistence
- [ ] Automated tests and security verification before merging to `main`

## Getting started

Requirements: Node.js and npm.

```bash
git clone https://github.com/Mcpecreative28/Neftis.git
cd Neftis
git checkout rebuild/platform-foundation
npm install
cp .env.example .env.local
# fill in DATABASE_URL and NEON_AUTH_COOKIE_SECRET (at least 32 characters)
npm run dev
```

Before opening a pull request, run:

```bash
npm run lint
npm run build
```

More setup detail: [README-SETUP.txt](README-SETUP.txt).

## Security

- Never commit real secrets. Use `.env.local` locally and server-side environment variables on Vercel.
- If you find a security issue, please do not open a public issue. Contact the maintainer privately through GitHub.

## Contributing

Contributions are welcome, especially from people who build and test on low-end phones. Please read [CONTRIBUTING.md](CONTRIBUTING.md).

## License

A license has not been added yet. Until one is added, all rights are reserved by the maintainer.
