#!/usr/bin/env python3
"""Refresh stylist photos and 5-star reviews from their public Fresha profiles.

Saved data is only replaced by a successful, valid read. A missing photo (Fresha
initials), a blocked page or a changed layout keeps what is already there.
"""
import datetime
import hashlib
import json
import pathlib
import re
import sys
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = ROOT / "assets/team/fresha.json"
PROFILES = {"dyanna": "dyanna-mcgrane-2190899", "michelle": "michelle-whitlock-2190900"}
PHOTO_PREFIX = "https://cdn-partners-api.fresha.com/user-account-avatars/"
AGENT = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36"


def fetch(url):
    request = urllib.request.Request(url, headers={"User-Agent": AGENT, "Accept-Language": "en-US"})
    with urllib.request.urlopen(request, timeout=30) as response:
        return response.read(5_000_000)


def parse(page, slug):
    found = re.search(r'<script id="__NEXT_DATA__"[^>]*>(.*?)</script>', page, re.S)
    if not found:
        raise ValueError("profile data not found on page")
    queries = json.loads(found.group(1))["props"]["pageProps"]["dehydratedState"]["queries"]
    pro = queries[0]["state"]["data"]["result"]["professional"]
    if pro["slug"] != slug:
        raise ValueError("page is for a different profile")
    avatar = pro.get("avatarSquare") or pro.get("avatar") or {}
    url = avatar.get("url") or ""
    reviews = []
    for edge in (pro.get("reviews") or {}).get("edges") or []:
        node = edge.get("node") or {}
        text = (node.get("text") or "").strip()
        name = ((node.get("author") or {}).get("name") or "").strip()
        if node.get("rating") != 5 or not text or not name:
            continue
        footer = (node.get("footer") or {}).get("text") or ""
        service = footer.split("\u2022", 1)[1].strip() if "\u2022" in footer else ""
        reviews.append({"name": name, "service": service, "text": text})
    return (url if url.startswith(PHOTO_PREFIX) else None), reviews[:6]


def extension(image):
    if image.startswith(b"\xff\xd8\xff"):
        return "jpg"
    if image.startswith(b"\x89PNG"):
        return "png"
    if image[:4] == b"RIFF" and image[8:12] == b"WEBP":
        return "webp"
    raise ValueError("downloaded file is not a photo")


def main(saved_pages):
    """saved_pages: optional {key: path} of saved profile pages, for offline testing."""
    data = json.loads(DATA.read_text()) if DATA.exists() else {}
    before = json.dumps(data, sort_keys=True)
    failed = False
    for key, slug in PROFILES.items():
        entry = data.setdefault(key, {})
        try:
            if key in saved_pages:
                page = pathlib.Path(saved_pages[key]).read_text(encoding="utf-8")
            else:
                page = fetch("https://www.fresha.com/p/" + slug).decode("utf-8", "replace")
            url, reviews = parse(page, slug)
        except Exception as error:
            print(f"{key}: kept saved data ({error})")
            failed = True
            continue
        if reviews:
            entry["reviews"] = reviews
        if not url:
            print(f"{key}: no uploaded photo, kept current image")
            continue
        entry["photoUrl"] = url
        if saved_pages:
            continue
        try:
            image = fetch(url)
            name = f"{key}-fresha-{hashlib.sha256(image).hexdigest()[:10]}.{extension(image)}"
            (DATA.parent / name).write_bytes(image)
            entry["photoFile"] = "assets/team/" + name
        except Exception as error:
            print(f"{key}: photo copy not saved ({error})")
            failed = True
    if json.dumps(data, sort_keys=True) != before:
        data["updated"] = datetime.date.today().isoformat()
        DATA.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main(dict(arg.split("=", 1) for arg in sys.argv[1:])))
