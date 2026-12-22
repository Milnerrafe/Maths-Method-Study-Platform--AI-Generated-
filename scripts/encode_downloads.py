#!/usr/bin/env python3
"""Encode completed Downey downloads with FFmpeg and link them into the catalog.

Run continuously while Downey is processing:
  python3 scripts/encode_downloads.py --watch

Downey credentials come from DOWNIE_MCP_TOKEN in the git-ignored .env. FFmpeg
must be on PATH. No PreMute installation or preference changes are required.
"""
from __future__ import annotations

import argparse
import http.client
import json
import os
import subprocess
import time
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[1]
load_dotenv(ROOT / '.env')
DOWNLOADS = ROOT / 'server' / 'videos' / 'downloads'
ENCODED = ROOT / 'server' / 'videos' / 'encoded'
CATALOG = ROOT / 'server' / 'curriculum.json'
VIDEO_CATALOG = ROOT / 'server' / 'video-catalog.json'
LOCK = ROOT / 'server' / 'videos' / '.encode.lock'
SELECTED = {
    video['id'] for video in json.loads(VIDEO_CATALOG.read_text(encoding='utf-8'))
}


def downey(tool: str, arguments: dict) -> dict:
    token = os.environ.get('DOWNIE_MCP_TOKEN')
    if not token:
        raise RuntimeError('Set DOWNIE_MCP_TOKEN in .env')
    connection = http.client.HTTPConnection('127.0.0.1', 43872, timeout=60)
    headers = {
        'Content-Type': 'application/json',
        'Accept': 'application/json, text/event-stream',
        'Authorization': f'Bearer {token}',
    }
    payload = {'jsonrpc': '2.0', 'id': 1, 'method': 'tools/call', 'params': {'name': tool, 'arguments': arguments}}
    connection.request('POST', '/mcp', json.dumps(payload), headers)
    response = connection.getresponse()
    data = json.loads(response.read().decode())
    connection.close()
    if data.get('error'):
        raise RuntimeError(data['error'])
    return data.get('result', {}).get('structuredContent', {})


def video_id(url: str) -> str:
    return parse_qs(urlparse(url).query)['v'][0]


def link_video(identifier: str) -> None:
    catalog = json.loads(CATALOG.read_text(encoding='utf-8'))
    changed = False
    for lesson in catalog['lessons']:
        if lesson['video']['id'] == identifier:
            lesson['video']['localPath'] = f'encoded/{identifier}.mp4'
            changed = True
    if changed:
        temporary = CATALOG.with_name(f'.{CATALOG.name}.tmp')
        temporary.write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        temporary.replace(CATALOG)


def encode(identifier: str, source: Path) -> Path | None:
    # The catalog may contain obsolete fallback matches from an earlier run.
    # Only encode uploads that are still referenced by the curated mapping.
    if identifier not in SELECTED:
        return None
    ENCODED.mkdir(parents=True, exist_ok=True)
    destination = ENCODED / f'{identifier}.mp4'
    if destination.exists():
        link_video(identifier)
        return destination
    if not source.is_file():
        return None
    temporary = ENCODED / f'.{identifier}.part.mp4'
    command = [
        'ffmpeg', '-y', '-i', str(source),
        '-vf', 'scale=1280:720:force_original_aspect_ratio=decrease',
        '-c:v', 'libx264', '-preset', 'veryfast', '-threads', '4',
        '-b:v', '1500k', '-maxrate', '2000k', '-bufsize', '4000k',
        '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart',
        str(temporary),
    ]
    print(f'Encoding {identifier} from {source.name}', flush=True)
    result = subprocess.run(command, capture_output=True, text=True)
    if result.returncode != 0:
        print(f'FFmpeg failed for {identifier}: {result.stderr[-1500:]}', flush=True)
        temporary.unlink(missing_ok=True)
        return None
    temporary.replace(destination)
    link_video(identifier)
    print(f'Created {destination} ({destination.stat().st_size} bytes)', flush=True)
    return destination


def process_finished() -> int:
    result = downey('list_downloads', {})
    completed = 0
    for item in result.get('downloads', []):
        if item.get('state') != 'finished':
            continue
        identifier = video_id(item.get('url', ''))
        if identifier not in SELECTED:
            continue
        detail = downey('get_download', {'download_id': item['download_id']}).get('download', {})
        identifier = video_id(detail.get('url', item.get('url', '')))
        source = Path(detail.get('file_path', ''))
        if encode(identifier, source):
            completed += 1
    return completed


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument('--watch', action='store_true', help='Poll Downey and encode newly completed downloads')
    parser.add_argument('--interval', type=int, default=30)
    args = parser.parse_args()
    pid = str(os.getpid())
    if LOCK.exists():
        try:
            running_pid = int(LOCK.read_text(encoding='utf-8').strip())
            os.kill(running_pid, 0)
        except (ValueError, ProcessLookupError):
            # Empty locks and dead PIDs are left by interrupted workers.
            LOCK.unlink(missing_ok=True)
        except PermissionError:
            raise SystemExit('Another encode worker is already running.')
        else:
            raise SystemExit('Another encode worker is already running.')
    LOCK.write_text(pid, encoding='utf-8')
    try:
        while True:
            try:
                process_finished()
            except Exception as error:
                print(f'Queue check failed: {error}', flush=True)
            if not args.watch:
                break
            time.sleep(args.interval)
    finally:
        if LOCK.exists() and LOCK.read_text(encoding='utf-8').strip() == pid:
            LOCK.unlink(missing_ok=True)


if __name__ == '__main__':
    main()
