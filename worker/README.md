# Shear Confidence Fresha API

This Cloudflare Worker is the server-side data layer for the GitHub Pages website.

## What it does
- Fetches the public Shear Confidence Fresha venue page and its JSON-LD catalog.
- Normalizes Fresha service categories, names, descriptions, prices, durations, booking URLs, business rating, address, and opening status.
- Retrieves the public DyAnna and Michelle profile pages for their current rating/review counts when Fresha exposes structured rating data.
- Serves one JSON endpoint: `/api/site-data`.
- Refreshes the shared snapshot on demand when it is older than five minutes.
- Persists every validated refresh in Cloudflare KV as the durable last-known-good fallback shared by all visitors/devices. A missing/invalid individual field never erases its saved value.
- Does not store credentials or make changes in Fresha.

## Deploy
1. Create a Cloudflare account and add the `shearconfidence.com` zone if it is not already there.
2. Create an API token with **Account / Workers Scripts / Edit** permissions.
3. Create a Cloudflare Workers KV namespace named `FRESHA_SNAPSHOT` and copy its namespace ID.
4. Add the GitHub Actions repository variable `FRESHA_SNAPSHOT_KV_ID` with that ID.
5. Add GitHub repository Actions secrets:
   - `CLOUDFLARE_API_TOKEN`
   - `CLOUDFLARE_ACCOUNT_ID`
6. Run the **Deploy Fresha API Worker** GitHub Actions workflow, or push a change under `worker/`.
7. Cloudflare will publish the Worker at a `workers.dev` address. Configure a custom domain such as `api.shearconfidence.com` in the Worker settings (requires the domain zone to be active in Cloudflare).
8. Set that endpoint in the website's `fresha-live-data.js` configuration. Do not point the browser at Fresha directly.

## Data freshness
The Worker rechecks Fresha at most once every five minutes during active traffic. A recent verified response is reused for five minutes. Each successful refresh updates the durable KV snapshot, which is the new fallback until replaced by a later valid refresh. If a field is missing or invalid, its previous saved value is retained. If the refresh fails, the entire last-known-good snapshot is returned with `cache.state = "stale-fallback"`. The response includes `generatedAt` and `cache` metadata.

## Important limitation
Fresha does not publish a supported public API for this use case. This Worker reads the public listing's structured data and visible opening-status field. If Fresha changes its page markup or blocks automated requests, the Worker fails closed rather than replacing the site catalog with incomplete data.
