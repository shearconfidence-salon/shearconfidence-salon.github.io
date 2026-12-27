#!/usr/bin/env python3
"""Fetch the current opening-status label displayed on the public Fresha venue page."""
import json
import urllib.request
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / "data" / "business-status.json"
FRESHA_URL = "https://www.fresha.com/a/shear-confidence-fayette-106-east-7th-street-vtdhahzx"

class OpeningStatusParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.capture_depth = 0
        self.parts = []
        self.found = False

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if not self.found and tag == "p" and attrs.get("data-qa") == "opening-times":
            self.capture_depth = 1
            self.found = True
        elif self.capture_depth:
            self.capture_depth += 1

    def handle_endtag(self, tag):
        if self.capture_depth:
            self.capture_depth -= 1

    def handle_data(self, data):
        if self.capture_depth:
            cleaned = " ".join(data.split())
            if cleaned:
                self.parts.append(cleaned)

def main():
    request = urllib.request.Request(
        FRESHA_URL,
        headers={
            "User-Agent": "Mozilla/5.0 (compatible; ShearConfidenceStatus/1.0)",
            "Accept-Language": "en-US,en;q=0.9",
        },
    )
    with urllib.request.urlopen(request, timeout=30) as response:
        if response.status != 200:
            raise RuntimeError(f"Fresha returned HTTP {response.status}")
        html = response.read().decode("utf-8", errors="replace")

    parser = OpeningStatusParser()
    parser.feed(html)
    label = " ".join(parser.parts).strip()
    if not label or not parser.found:
        raise RuntimeError("Fresha opening-status field was not found; existing feed left unchanged")

    normalized = label.casefold()
    if normalized.startswith("open"):
        state = "open"
    elif normalized.startswith("closed"):
        state = "closed"
    else:
        state = "unknown"

    feed = {
        "updated_at": datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z"),
        "source": "Fresha public venue opening-times field",
        "status": label,
        "state": state,
        "source_url": FRESHA_URL,
        "refresh_interval_minutes": 15,
    }
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(feed, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(feed, indent=2))

if __name__ == "__main__":
    main()
