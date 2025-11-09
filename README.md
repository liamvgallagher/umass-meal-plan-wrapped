# UMass Meal Plan — Next.js migration

- `pages/index.tsx` uses the existing `App.tsx` as the homepage.
- A catch-all API proxy is provided at `pages/api/[...slug].ts` which forwards requests to
  `https://4vcrjlfd70.execute-api.us-east-2.amazonaws.com/{anything}` preserving method, headers, query string and body.

Local development

1. Install dependencies:

```bash
npm install
```

2. Run the dev server:

```bash
npm run dev
```

Deployment notes

- Vercel: push the repo and import into Vercel. Vercel will detect Next.js and deploy automatically.
- Cloudflare Pages: Cloudflare supports deploying Next.js apps. Use the Pages dashboard and follow the Next.js deployment guide. Ensure Functions are enabled if you want to use the API proxy on Cloudflare (or adapt to use Pages Functions).

About the /api proxy

Requests to `/api/{path}` are proxied server-side to the configured API gateway in AWS. This avoids exposing the target URL to the browser and allows passing along headers and body.
