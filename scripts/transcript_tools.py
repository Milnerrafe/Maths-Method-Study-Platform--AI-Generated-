#!/usr/bin/env python3
"""Index local Downey transcripts without committing transcript text.

Downey writes an SRT beside many downloaded videos.  This script reads those
files, writes cleaned plain-text transcripts to the ignored server/transcripts
folder, and records only source metadata in server/transcript-index.json.
No YouTube API requests are made.
"""
from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

from encode_downloads import downey, video_id
from expand_videos import LESSON_VIDEO_IDS

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / "server" / "curriculum.json"
VIDEO_CATALOG = ROOT / "server" / "video-catalog.json"
INDEX = ROOT / "server" / "transcript-index.json"
TRANSCRIPTS = ROOT / "server" / "transcripts"
DOWNLOADS = ROOT / "server" / "videos" / "downloads"

TIME = re.compile(r"\d+\s*\n\d{2}:\d{2}:\d{2},\d{3}\s*-->\s*\d{2}:\d{2}:\d{2},\d{3}\s*\n")


def parse_srt(text: str) -> list[dict[str, str]]:
    """Return caption text and timestamps from a SRT file."""
    captions = []
    for block in re.split(r"\n\s*\n", text.replace("\r\n", "\n").replace("\r", "\n")):
        lines = [line.strip() for line in block.splitlines() if line.strip()]
        if not lines:
            continue
        time_index = next((i for i, line in enumerate(lines) if "-->" in line), None)
        if time_index is None:
            continue
        stamp = lines[time_index]
        body = " ".join(lines[time_index + 1:]).strip()
        if not body:
            continue
        captions.append({"timestamp": stamp, "text": body})
    return captions


def clean_transcript(captions: list[dict[str, str]]) -> str:
    """Join auto-caption fragments into readable paragraphs."""
    sentences = []
    for caption in captions:
        text = re.sub(r"\s+", " ", caption["text"]).strip()
        text = re.sub(r"^(?:\[?music\]?|\[?applause\]?)$", "", text, flags=re.I).strip()
        if text:
            sentences.append(text)
    # Captions are already in playback order.  Keep punctuation and mathematical
    # notation intact; only whitespace and caption fragmentation are normalised.
    return " ".join(sentences).strip()


def word_count(text: str) -> int:
    return len(re.findall(r"\b[\w’'-]+\b", text))


def load_video_titles() -> dict[str, str]:
    records = json.loads(VIDEO_CATALOG.read_text(encoding="utf-8"))
    return {record["id"]: record.get("title", "") for record in records if record.get("id")}


def download_paths(item: dict) -> tuple[Path | None, Path | None]:
    """Return the local media and SRT paths for a Downey queue item."""
    relative = relative_download_path(item.get("file_path", ""))
    if not relative:
        return None, None
    media = DOWNLOADS / relative
    if media.suffix.lower() != ".mp4":
        media = media.with_suffix(".mp4")
    return media, media.with_suffix(".srt")


def downey_items() -> dict[str, dict]:
    try:
        items = downey("list_downloads", {}).get("downloads", [])
    except Exception as error:
        print(f"Downey unavailable; using existing index where possible: {error}")
        return {}
    selected = {}
    for item in items:
        if not item.get("url"):
            continue
        identifier = video_id(item.get("url", ""))
        previous = selected.get(identifier)
        _, srt = download_paths(item)
        _, previous_srt = download_paths(previous) if previous else (None, None)
        # Duplicate queue entries can leave one timestamped file without its
        # sidecar. Prefer the entry whose transcript is actually available.
        if previous is None or (srt and srt.is_file() and not (previous_srt and previous_srt.is_file())):
            selected[identifier] = item
    return selected


def relative_download_path(raw: str) -> Path | None:
    if not raw:
        return None
    path = Path(raw)
    try:
        return path.resolve().relative_to(DOWNLOADS.resolve())
    except ValueError:
        # Downey normally uses the project download folder.  Fall back to the
        # filename so the index remains portable if a different folder is used.
        return Path(path.name)


def build(apply: bool = False) -> dict:
    catalog = json.loads(CATALOG.read_text(encoding="utf-8"))
    titles = load_video_titles()
    items = downey_items()
    lessons_by_video: dict[str, list[str]] = {}
    for lesson in catalog["lessons"]:
        identifier = LESSON_VIDEO_IDS.get(lesson["code"], lesson["video"]["id"])
        lessons_by_video.setdefault(identifier, []).append(lesson["code"])

    entries = []
    for identifier in sorted(lessons_by_video):
        item = items.get(identifier, {})
        mp4, srt = download_paths(item) if item else (None, None)
        title = item.get("title") or titles.get(identifier, "")
        entry = {
            "videoId": identifier,
            "title": title,
            "lessons": lessons_by_video[identifier],
            "status": "pending",
            "reason": "Downey download is not complete",
        }
        if srt and srt.is_file():
            captions = parse_srt(srt.read_text(encoding="utf-8", errors="replace"))
            text = clean_transcript(captions)
            entry.update({
                "status": "available",
                "reason": None,
                "source": {
                    "type": "Downey SRT",
                    "file": srt.name,
                    "captions": len(captions),
                    "words": word_count(text),
                },
                "transcript": f"transcripts/{identifier}.txt",
            })
            if apply:
                TRANSCRIPTS.mkdir(parents=True, exist_ok=True)
                (TRANSCRIPTS / f"{identifier}.txt").write_text(text + "\n", encoding="utf-8")
        elif mp4 and mp4.is_file():
            entry["reason"] = "MP4 exists but has no sidecar SRT; embedded captions or YouTube captions would be required"
        entries.append(entry)

    result = {
        "version": 1,
        "sourcePolicy": "Full transcripts are local ignored files; the curriculum stores original paraphrased content only.",
        "youtubeApiUsed": False,
        "entries": entries,
    }
    if apply:
        INDEX.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return result


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apply", action="store_true", help="Write cleaned transcripts and the index")
    args = parser.parse_args()
    result = build(args.apply)
    counts = {}
    for entry in result["entries"]:
        counts[entry["status"]] = counts.get(entry["status"], 0) + 1
    print(f"Transcript index: {len(result['entries'])} videos; {counts}")
    print(f"Cleaned transcripts: {TRANSCRIPTS}")
    if not args.apply:
        print("Dry run; pass --apply to write files.")


if __name__ == "__main__":
    main()
