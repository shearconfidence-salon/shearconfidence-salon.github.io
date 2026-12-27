# Shear Confidence Salon & Spa

A responsive, mobile-first website published through GitHub Pages.

## Live Fresha integration

Fresha is the source of truth for the salon's public service catalog and business information wherever Fresha exposes the data. The browser loads `fresha-live-data.js`, which requests a normalized payload from the Cloudflare Worker in `worker/`.

The Worker retrieves the public Fresha listing and stylist profile pages server-side, normalizes service names, categories, descriptions, prices, durations, booking links, business opening status, business rating, and stylist ratings. It refreshes its cached snapshot on demand when older than five minutes and serves the last good snapshot if Fresha is temporarily unavailable.

### Required one-time deployment setup

The website source and Worker are committed, but the live API cannot be deployed from this repository until Cloudflare credentials are configured.

1. Create or use a Cloudflare account.
2. Create an API token with **Account / Workers Scripts / Edit** permissions.
3. In GitHub, open **Settings → Secrets and variables → Actions → New repository secret** and add:
   - `CLOUDFLARE_API_TOKEN`
   - `CLOUDFLARE_ACCOUNT_ID`
4. Run **Actions → Deploy Fresha API Worker → Run workflow** (or push a change under `worker/`).
5. After deployment, configure the Worker custom domain `api.shearconfidence.com` in Cloudflare, or use the assigned `workers.dev` URL.
6. If using the `workers.dev` URL, update the default API URL in `fresha-live-data.js` to that exact URL plus `/api/site-data`. If using the custom domain, the default URL is already set.

The Worker uses the public Fresha pages and does not modify the salon's Fresha account. Fresha does not provide a supported public API for this integration, so this depends on its public page structure remaining readable. The parser fails closed if the catalog cannot be read rather than replacing the page with an empty menu.

## Hosting

The static site is served from the repository root by GitHub Pages. The dedicated mobile experience lives in `mobile/`; `device-router.js` routes phone visitors to it. The site uses a custom domain in `CNAME`.

Keep the site and Worker source in this repository. Once the one-time Cloudflare deployment is complete, the salon owner can update services, prices, hours, and staff details in Fresha without needing a separate website content edit whenever those fields are exposed publicly.
