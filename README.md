# Goodwill Giving – Frontend (GitHub Pages)

Static PWA. It contains no secrets: it only talks to your Netlify API.

## Deploy

1. Create a GitHub repo (e.g. `goodwill-giving`) and push these files to the root of `main`.
2. Edit **`config.js`** and set your Netlify URL, e.g. `https://goodwill-giving-api.netlify.app` (no trailing slash).
3. In the repo: **Settings → Pages → Build and deployment → Source: Deploy from a branch → `main` / `/ (root)`**.
4. Your site appears at `https://<username>.github.io/goodwill-giving/`.
5. Back in Netlify, set `ALLOWED_ORIGIN` to `https://<username>.github.io` (origin only: no `/goodwill-giving`, no trailing slash) and redeploy.

## Before you launch

- Fill every yellow `[PLACEHOLDER]` in `terms.html` and `privacy.html`, and have a Kenyan lawyer review them.
- Using a custom API domain (not `*.netlify.app`)? Replace `https://*.netlify.app` in the CSP `<meta>` tag in `index.html`.
- After changing files, bump `CACHE` in `sw.js` (e.g. `goodwill-v3`) so installed apps refresh.
