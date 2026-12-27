# Shear Confidence Fresha API

This Cloudflare Worker is the server-side data layer for the GitHub Pages website.

## What it does
- Fetches the public Shear Confidence Fresha venue page and its JSON-LD catalog.
- Normalizes Fresha service categories, names, descriptions, prices, durations, booking URLs, business rating, address, and opening status.
- Retrieves the public DyAnna and Michelle profile pages for their current rating/review counts when Fresha exposes structured rating data.
- Serves one JSON endpoint: `/api/site-data`.
- Refreshes the cached snapshot on demand when it is older than five minutes; serves the last good snapshot if Fresha is temporarily unavailable.
- Does not store credentials or make changes in Fresha.

## Deploy
1. Create a Cloudflare account and add the `shearconfidence.com` zone if it is not already there.
2. Create an API token with **Account / Workers Scripts / Edit** permissions.
3. Add GitHub repository Actions secrets:
   - `CLOUDFLARE_API_TOKEN`
   - `CLOUDFLARE_ACCOUNT_ID`
4. Run the **Deploy Fresha API Worker** GitHub Actions workflow, or push a change under `worker/`.
5. Cloudflare will publish the Worker at a `workers.dev` address. Configure a custom domain such as `api.shearconfidence.com` in the Worker settings (requires the domain zone to be active in Cloudflare).
6. Set that endpoint in the website's `fresha-live-data.js` configuration. Do not point the browser at Fresha directly.

## Data freshness
The Worker rechecks Fresha at most once every five minutes during active traffic. A customer page load calls the Worker, but a recent verified response is reused for five minutes to protect Fresha and keep page loads fast. When a refresh fails, the last successful snapshot is returned with `cache.state = "stale-fallback"`. The response includes `generatedAt` and `cache` metadata.

## Important limitation
Fresha does not publish a supported public API for this use case. This Worker reads the public listing's structured data and visible opening-status field. If Fresha changes its page markup or blocks automated requests, the Worker fails closed rather than replacing the site catalog with incomplete data.
