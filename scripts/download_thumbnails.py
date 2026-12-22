#!/usr/bin/env python3
"""Download official YouTube thumbnails and point catalog entries at them.

The JPEGs are stored in frontend/public/images/thumbnails so Vite serves them
as local static assets. Existing valid files are reused. YouTube's maxres image
is preferred, with smaller official thumbnails as fallbacks.

Usage:
  python3 scripts/download_thumbnails.py
  python3 scripts/download_thumbnails.py --apply
"""
from __future__ import annotations

import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
import json
from pathlib import Path
import ssl
import time
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

try:
    import certifi
    SSL_CONTEXT = ssl.create_default_context(cafile=certifi.where())
except ImportError:
    SSL_CONTEXT = ssl.create_default_context()

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / "server" / "curriculum.json"
OUTPUT = ROOT / "frontend" / "public" / "images" / "thumbnails"
SOURCES = ("maxresdefault", "sddefault", "hqdefault")


def valid_jpeg(data: bytes) -> bool:
    return len(data) > 1000 and data.startswith(b"\xff\xd8\xff") and data.endswith(b"\xff\xd9")


def download_one(identifier: str) -> tuple[str, str]:
    destination = OUTPUT / f"{identifier}.jpg"
    if destination.is_file() and valid_jpeg(destination.read_bytes()):
        return identifier, "cached"

    errors = []
    for source in SOURCES:
        url = f"https://i.ytimg.com/vi/{identifier}/{source}.jpg"
        for attempt in range(3):
            try:
                request = Request(url, headers={"User-Agent": "StudyMathsThumbnails/1.0"})
                with urlopen(request, timeout=30, context=SSL_CONTEXT) as response:
                    data = response.read()
                if not valid_jpeg(data):
                    raise ValueError(f"invalid JPEG from {url}")
                temporary = destination.with_suffix(".jpg.tmp")
                temporary.write_bytes(data)
                temporary.replace(destination)
                return identifier, source
            except (HTTPError, URLError, TimeoutError, ValueError) as error:
                errors.append(str(error))
                if attempt < 2:
                    time.sleep(1 + attempt)
    raise RuntimeError(f"Could not download {identifier}: {'; '.join(errors)}")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--apply", action="store_true", help="Also update thumbnailUrl in the catalog")
    args = parser.parse_args()

    catalog = json.loads(CATALOG.read_text(encoding="utf-8"))
    identifiers = sorted({lesson["video"]["id"] for lesson in catalog["lessons"]})
    OUTPUT.mkdir(parents=True, exist_ok=True)

    failures = []
    with ThreadPoolExecutor(max_workers=6) as executor:
        futures = {executor.submit(download_one, identifier): identifier for identifier in identifiers}
        for future in as_completed(futures):
            identifier = futures[future]
            try:
                _, source = future.result()
                print(f"{identifier}: {source}")
            except Exception as error:  # Report every failed download before exiting.
                failures.append((identifier, str(error)))
                print(f"{identifier}: FAILED: {error}")

    if failures:
        raise SystemExit(f"Failed to download {len(failures)} of {len(identifiers)} thumbnails")

    for lesson in catalog["lessons"]:
        identifier = lesson["video"]["id"]
        lesson["video"]["thumbnailUrl"] = f"/images/thumbnails/{identifier}.jpg"

    print(f"Downloaded or reused {len(identifiers)} official YouTube thumbnails in {OUTPUT}")
    if args.apply:
        temporary = CATALOG.with_name(f".{CATALOG.name}.tmp")
        temporary.write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        temporary.replace(CATALOG)
        print(f"Updated local thumbnail URLs for {len(catalog['lessons'])} lessons in {CATALOG}")
    else:
        print("Dry run only; rerun with --apply to update the catalog.")


if __name__ == "__main__":
    main()
