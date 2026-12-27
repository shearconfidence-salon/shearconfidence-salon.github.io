#!/usr/bin/env python3
"""Refresh individual stylist ratings from their public Fresha profile pages."""
import json
import re
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / "data" / "stylist-ratings.json"
PROFILES = {
    "dyanna": "https://www.fresha.com/p/dyanna-mcgrane-2190899",
    "michelle": "https://www.fresha.com/p/michelle-whitlock-2190900",
}
RATING_PATTERN = re.compile(r"([0-5](?:\.\d+)?)\s+rating\s+with\s+([\d,]+)\s+votes", re.I)
DESCRIPTION_PATTERN = re.compile(r"Rated\s+([0-5](?:\.\d+)?)\s+from\s+([\d,]+)\s+reviews", re.I)

def read_rating(url: str) -> dict:
    request = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (compatible; ShearConfidenceRatings/1.0)", "Accept-Language": "en-US,en;q=0.9"})
    with urllib.request.urlopen(request, timeout=30) as response:
        if response.status != 200:
            raise RuntimeError(f"Fresha returned HTTP {response.status} for {url}")
        html = response.read().decode("utf-8", errors="replace")
    match = RATING_PATTERN.search(html) or DESCRIPTION_PATTERN.search(html)
    if not match:
        raise RuntimeError(f"Could not find a verified rating and review count on {url}; leaving existing feed unchanged")
    rating = float(match.group(1))
    reviews = int(match.group(2).replace(",", ""))
    if not 0 <= rating <= 5 or reviews < 0:
        raise RuntimeError(f"Unexpected rating data on {url}")
    return {"rating": rating, "reviews": reviews, "url": url}

def main() -> None:
    stylists = {name: read_rating(url) for name, url in PROFILES.items()}
    feed = {"updated_at": datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z"), "source": "Public individual stylist profiles on Fresha", "refresh_interval_hours": 6, "stylists": stylists}
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(feed, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(feed, indent=2))

if __name__ == "__main__":
    main()
