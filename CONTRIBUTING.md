# Contributing

Neftis is meant for people with cheap phones and small budgets, so changes that keep it light and easy to use matter more than clever ones.

## Before you start

- Work against the `rebuild/platform-foundation` branch. `main` is production and only gets updated after review.
- Skim [docs/architecture.md](docs/architecture.md). New code should fit the structure and security rules described there.
- For anything bigger than a small fix, comment on the issue first so two people don't build the same thing.

## Setup

```bash
git clone https://github.com/Mcpecreative28/Neftis.git
cd Neftis
git checkout rebuild/platform-foundation
npm install
cp .env.example .env.local
npm run dev
```

## Sending a change

1. Branch off `rebuild/platform-foundation`.
2. Keep the pull request to one topic.
3. Run `npm run lint` and `npm run build`, and only say they pass if you ran them.
4. Open the pull request against `rebuild/platform-foundation` and say what changed and how you checked it.

## Security

- Never commit secrets, API keys or `.env` files.
- Provider keys must not be logged, returned to the browser or visible to other accounts.
- Permission checks happen on the server. Don't trust user IDs or file keys sent from the client.
- Validate all input, uploads included (extension, MIME type, file signature, size).

## Easy ways to help

- Open the site on a small or slow phone and report anything that lags, overflows or breaks.
- Fix typos, translations and accessibility problems.
- Add tests for things that already work.

## Reporting a bug

Open an issue with what you expected, what happened, how to reproduce it, and your device and browser. Security problems go to the maintainer privately, not in a public issue.
