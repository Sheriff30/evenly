# Evenly

An app for groups that share what they spend. Write down who paid; it works out who owes what, and settles everyone in the fewest payments.

**Live:** https://evenly-orcin-tau.vercel.app

## What it does

- A group for every trip or flat, in any of fifteen currencies
- Split an expense equally, by parts, or by exact amounts, to the last cent
- Each person's balance, and the shortest list of payments that makes everyone even
- An invite link: whoever follows it picks their name and adds what they pay for
- A demo to try without an account

## How it is built

- Vue 3.5, Vue Router, TypeScript, Vite, Tailwind CSS 4 and Reka UI
- Supabase for accounts and data. The key in `.env.production` is the project's public one, made to be seen: Row Level Security is what protects the data.
- TanStack Query for what the server knows, Pinia for who is signed in
- English and Arabic, light and dark
- Money is kept in whole cents, and an expense is saved with its shares in one database function that checks they add up

## Run it

```bash
pnpm install
cp .env.example .env   # your Supabase project's URL and publishable key
pnpm dev
```

Run `supabase/migrations` on the project, add the `evenly` schema under **Settings → Data API → Exposed schemas**, and turn on **Authentication → Sign In / Up → Allow anonymous sign-ins** for the demo.

`pnpm check` runs the formatting, lint, type and test checks.

Typefaces: Bricolage Grotesque and Readex Pro.
