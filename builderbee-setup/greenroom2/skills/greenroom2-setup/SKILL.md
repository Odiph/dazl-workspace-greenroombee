---
name: greenroom2-setup
description: How to run the Greenroom Next.js app (greenroom2-web) and its Vitest unit tests in Builderbee, including the production-database caveat. Load before starting the preview or running tests in greenroom2.
---

# Greenroom (greenroom2) setup

## App: `greenroom2-web`
- Next.js 16 (App Router, Turbopack), npm, from `greenroom2/`.
- Start it with the preview tools (app id `greenroom2-web`), not from the shell.
- It needs the custom hook [`builderbee-setup/greenroom2/web.hooks.ts`](../../web.hooks.ts):
  Builderbee's default launcher appends Vite flags (`-c ...`) that make `next dev` exit with
  `error: unknown option '-c'`. The hook runs `npx next dev --port <free> --hostname 0.0.0.0`
  and waits for `/` to respond (first compile is slow; `hookReadyTimeoutMs` is 180000).
- Visual editing is off.
- Env: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SESSION_SECRET`, `OWNER_KEY`.
  Without them the home page renders, but talk and admin pages fail.
- **Local dev uses the production Supabase database.** Do not run `npm run seed` / `seed:demo` casually.

## Tests: Vitest
- Working directory: `greenroom2/`. Dependencies are installed by starting the preview (npm).
- Full suite: `npm test` (`vitest run`, 15 files, node environment).
- Single test: `npx vitest run src/lib/access.test.ts`.
- `src/lib/db.test.ts` writes rows to the **production** Supabase DB when `SUPABASE_URL` and
  `SUPABASE_SERVICE_ROLE_KEY` are set; otherwise it is skipped. To run the suite safely:
  `env -u SUPABASE_URL -u SUPABASE_SERVICE_ROLE_KEY npm test`.
- Checks run at setup (2026-12-24): runner starts (with the Supabase vars unset; it ran to
  completion: 14 files / 90 tests passed, db.test skipped) and the single test (12 passed).
  A full run with Supabase keys set was deliberately not performed.
- Expected noise: a Vite `configLoader: 'native'` warning about `__dirname`, and a logged
  `pruneAttempts failed Error: db down` from a test that simulates a DB failure. Neither is a failure.
