# Deploying to Cloudflare Pages

This repository is a Next.js app configured to run on Cloudflare Pages. It includes an Edge-style API proxy at `pages/api/[...slug].ts` which forwards requests to:

`https://4vcrjlfd70.execute-api.us-east-2.amazonaws.com/{path}{query}`

This guide shows recommended build settings, environment variables, and Pages Functions notes.

---

## 1. Prepare the repo

- Ensure `package.json` has these scripts:
  - `dev`: `next dev`
  - `build`: `next build`

- Commit and push your changes to the branch you want to deploy (e.g., `main`).

## 2. Create a Pages project

1. Open the Cloudflare dashboard → Pages → Create a project.
2. Connect to your Git provider and pick the repository & branch.

## 3. Build settings (recommended)

- Framework preset: Next.js (if available). If not, use "None".
- Build command:

```bash
npm ci && npm run build
```

- Build output directory:

```
.next
```

- Node version: Use Node 18+ (set via Pages UI or engines in package.json).

## 4. Functions / Edge notes

- Our API route is declared with `export const runtime = 'edge'` and uses the Web Fetch API.
- Cloudflare Pages maps Next.js Edge API routes to Pages Functions (Cloudflare Workers).
- Ensure Functions are enabled in the Pages project settings (this is usually automatic for Next.js projects).

## 5. Environment variables

Set these in Pages → Settings → Environment variables:

- `NODE_ENV=production`
- Any secrets you need for upstream authentication, e.g. `UPSTREAM_API_KEY` (do NOT store secrets in client-side code).
- Any `NEXT_PUBLIC_*` values for client-side configuration.

If the upstream API requires an API key, update `pages/api/[...slug].ts` to inject an Authorization header server-side using the env var.