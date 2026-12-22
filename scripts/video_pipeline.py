#!/usr/bin/env python3
"""Optional Downey/PreMute helper for locally hosted lesson videos.

Credentials are read from the environment, never from the repository:
  DOWNIE_MCP_URL (default http://127.0.0.1:43872/mcp)
  DOWNIE_MCP_TOKEN
  PREMUTE_MCP_URL (default http://127.0.0.1:43871/mcp)
  PREMUTE_MCP_TOKEN

Examples:
  python3 scripts/video_pipeline.py probe https://www.youtube.com/watch?v=VIDEO_ID
  python3 scripts/video_pipeline.py download https://www.youtube.com/watch?v=VIDEO_ID --destination /absolute/video/folder
  python3 scripts/video_pipeline.py presets
  python3 scripts/video_pipeline.py convert --path /absolute/input.mp4 --preset-id PRESET --destination /absolute/output

Only use this for videos you are authorized to download and redistribute.
"""
from __future__ import annotations

import argparse
import json
import os
import urllib.request
from pathlib import Path


def call(service: str, method: str, arguments: dict):
    if service == 'downie':
        url = os.environ.get('DOWNIE_MCP_URL', 'http://127.0.0.1:43872/mcp')
        token = os.environ.get('DOWNIE_MCP_TOKEN')
    else:
        url = os.environ.get('PREMUTE_MCP_URL', 'http://127.0.0.1:43871/mcp')
        token = os.environ.get('PREMUTE_MCP_TOKEN')
    if not token:
        raise SystemExit(f'Set {service.upper()}_MCP_TOKEN in the environment first.')
    payload = json.dumps({'jsonrpc': '2.0', 'id': 1, 'method': 'tools/call', 'params': {'name': method, 'arguments': arguments}}).encode()
    request = urllib.request.Request(url, data=payload, headers={
        'Content-Type': 'application/json',
        'Accept': 'application/json, text/event-stream',
        'Authorization': f'Bearer {token}',
    })
    with urllib.request.urlopen(request, timeout=360) as response:
        body = response.read().decode('utf-8')
    # Downey and PreMute currently return JSON; also accept an SSE data line.
    if body.lstrip().startswith('event:') or '\ndata:' in body:
        body = next(line[5:].strip() for line in body.splitlines() if line.startswith('data:'))
    result = json.loads(body)
    if result.get('error'):
        raise RuntimeError(result['error'])
    return result.get('result', result)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    subparsers = parser.add_subparsers(dest='command', required=True)
    probe = subparsers.add_parser('probe', help='Inspect a download URL without queueing it')
    probe.add_argument('url')
    download = subparsers.add_parser('download', help='Add a URL to Downey’s download queue')
    download.add_argument('url')
    download.add_argument('--destination', required=True, help='Absolute existing destination folder')
    download.add_argument('--postprocessing', choices=['none', 'permute'], default='none', help='Downey post-processing step (default: none)')
    download.add_argument('--wait-seconds', type=int, default=30)
    subparsers.add_parser('presets', help='List PreMute video presets')
    convert = subparsers.add_parser('convert', help='Convert a local video with PreMute')
    convert.add_argument('--path', required=True)
    convert.add_argument('--preset-id', required=True)
    convert.add_argument('--destination', required=True)
    convert.add_argument('--wait-seconds', type=int, default=30)
    args = parser.parse_args()

    if args.command == 'probe':
        result = call('downie', 'probe_url', {'url': args.url})
    elif args.command == 'download':
        destination = Path(args.destination).expanduser().resolve()
        if not destination.is_dir():
            raise SystemExit('Destination must be an existing absolute folder.')
        result = call('downie', 'add_download', {
            'urls': [args.url], 'destination_folder': str(destination),
            'postprocessing': args.postprocessing, 'wait_seconds': args.wait_seconds,
        })
    elif args.command == 'presets':
        result = call('premute', 'list_presets', {'media_type': 'video'})
    else:
        source = Path(args.path).expanduser().resolve()
        destination = Path(args.destination).expanduser().resolve()
        if not source.is_file():
            raise SystemExit('Input path must be an existing file.')
        destination.mkdir(parents=True, exist_ok=True)
        result = call('premute', 'convert', {
            'paths': [str(source)], 'preset_id': args.preset_id,
            'destination_folder': str(destination), 'wait_seconds': args.wait_seconds,
            'name': f'Study Maths — {source.stem}',
        })
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
