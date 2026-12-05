# Contributing to Neftis

Thanks for wanting to help. Neftis is built for people with limited devices and budgets, so contributions that keep it light, fast, and accessible are especially valuable.

## Ground rules

- Work on the `rebuild/platform-foundation` branch. `main` is the production branch and is only updated after review and approval.
- Read [docs/architecture.md](docs/architecture.md) first. It describes the intended structure, service boundaries, and security rules. Changes should extend it, not replace it.
- Keep the app usable on low-end phones: avoid heavy dependencies, large images, and expensive client-side work without a good reason.
- Be kind and constructive in issues and reviews.

## Getting set up

```bash
git clone https://github.com/Mcpecreative28/Neftis.git
cd Neftis
git checkout rebuild/platform-foundation
npm install
cp .env.example .env.local
npm run dev
```

## Making a change

1. Open or pick an issue. For anything big, comment first so work is not duplicated.
2. Create a branch from `rebuild/platform-foundation`.
3. Keep the change focused. One topic per pull request.
4. Run `npm run lint` and `npm run build`. Only say they pass if you actually ran them.
5. Open a pull request against `rebuild/platform-foundation` and describe what changed and how you tested it.

## Security rules (non-negotiable)

- Never commit secrets, API keys, tokens, or `.env` files.
- Provider keys must never be logged, returned to the browser, or exposed to another account.
- Authorization is always checked on the server. Never trust owner IDs or object keys sent by the client.
- Validate all input, including uploads (extension, MIME type, file signature, size).

## Good first contributions

- Test the UI on a low-end or small-screen phone and report layout or performance problems.
- Improve documentation, translations, and accessibility.
- Add tests for existing behavior.
- Fix small bugs labeled `good first issue`.

## Reporting bugs

Open an issue with: what you expected, what happened, steps to reproduce, and your device and browser. For security problems, do not post publicly; contact the maintainer privately through GitHub.
