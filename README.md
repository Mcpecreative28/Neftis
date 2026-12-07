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
- API keys kept encrypted on the server and never sent back to the browser (planned, see below)

## Where it stands

Early days. The interface is live: themes, language switching, right-to-left support and the tools pages. The backend is being rebuilt on the `rebuild/platform-foundation` branch, and these parts are not finished yet:

- accounts and login
- database and migrations
- encrypted storage for API keys
- adapters for Gemini, OpenAI-compatible endpoints and Anthropic
- usage limits per user
- private file uploads and camera capture

The plan and the security rules for each piece are in [docs/architecture.md](docs/architecture.md).

## Stack

Next.js (App Router) with React and TypeScript, Tailwind CSS, Neon Postgres with Drizzle, Neon Auth, deployed on Vercel. Cloudflare R2 is planned for file storage.

## Run it locally

You need Node.js and npm.

```bash
git clone https://github.com/Mcpecreative28/Neftis.git
cd Neftis
git checkout rebuild/platform-foundation
npm install
cp .env.example .env.local
npm run dev
```

Open `.env.local` and fill in `DATABASE_URL` and `NEON_AUTH_COOKIE_SECRET` (at least 32 characters). More detail is in [README-SETUP.txt](README-SETUP.txt).

Before sending a pull request, run `npm run lint` and `npm run build`.

## AI agent workflow

The repository includes portable KAVETH operating instructions adapted from [OMNI-Intelligence-X](https://github.com/Mcpecreative28/OMNI-Intelligence-X). Start with [AGENTS.md](AGENTS.md), then read the [AI operations guide](docs/ai-operations/README.md) and load only the relevant skill from [`.agents/skills/`](.agents/skills/). These instructions improve workflow consistency; they do not add model capabilities, credentials, tools, or external runtimes by themselves.

## Contributing

Help is welcome, especially testing on real low-end phones. See [CONTRIBUTING.md](CONTRIBUTING.md) and the open issues.

## Security

Never commit real keys or `.env` files. If you find a security problem, please don't post it in a public issue. Message the maintainer privately on GitHub instead.

## License

No license has been added yet, so for now all rights are reserved by the maintainer.
