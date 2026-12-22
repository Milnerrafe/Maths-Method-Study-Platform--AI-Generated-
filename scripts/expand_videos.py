#!/usr/bin/env python3
"""Apply curated Eddie Woo video matches to the syllabus catalog.

The previous greedy YouTube-search matcher produced irrelevant pairings. This
script uses an explicit lesson-to-video mapping and a small, committed catalog
of the selected uploads. It is a dry run unless --apply is supplied.

Usage:
  python3 scripts/expand_videos.py
  python3 scripts/expand_videos.py --apply
  python3 scripts/expand_videos.py --metadata /path/to/uploads.json --apply

The optional metadata export is a JSON list with id/title fields. The committed
server/video-catalog.json is used when it is omitted.
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / 'server' / 'curriculum.json'
VIDEO_CATALOG = ROOT / 'server' / 'video-catalog.json'
ENCODED = ROOT / 'server' / 'videos' / 'encoded'
CHANNEL = 'UCq0EGvLTyy-LLT1oUSO_0FQ'

# Every syllabus dot point has an explicit match. Reuse is intentional when a
# single Eddie Woo lesson covers several related dot points; no irrelevant
# video is introduced just to make the unique-video count look larger.
LESSON_VIDEO_IDS = {
    # Unit 1: Counting and probability
    '1.1.1': 'Ul4nl1S968E',
    '1.1.2': 'z4ykeFZSpwg',
    '1.1.3': 'QVhrqwmPXxw',
    '1.1.4': 'QAS2VRMmmA4',
    '1.1.5': 'gAi27KJGvHI',
    '1.1.6': 'ooP63a03l7Q',
    '1.1.7': 'CRM-714YSdc',
    '1.1.8': 'BBwaOmq1osM',
    '1.1.9': 'aCvtSuFQYnY',
    '1.1.10': 'P8bzkynq9oY',
    '1.1.11': 'Kf6vht0-Boc',
    '1.1.12': 'SRjLMIbV7fk',
    '1.1.13': 'uTdMans65jc',
    '1.1.14': 'Nhi3KciPGO8',
    '1.1.15': '2IiDyfoeD3k',
    # Unit 1: Functions and graphs
    '1.2.1': 'jv3pW32krDI',
    '1.2.2': '0jlrgJrlt_w',
    '1.2.3': 'KK0okXH4XDE',
    '1.2.4': 'X_2qm7n76lw',
    '1.2.5': 'YEUKESyfcLk',
    '1.2.6': 'nhLVnAi1roM',
    '1.2.7': 'TGI74Tg9hYc',
    '1.2.8': 'QsWz8eC5G90',
    '1.2.9': 'c9URwvkvcC0',
    '1.2.10': 'NFv6-1oI5LE',
    '1.2.11': 'eDhdho01QWc',
    '1.2.12': '_4JCnX5zbr0',
    '1.2.13': 'x4NkROT90-k',
    '1.2.14': 'WEVLoks9j_o',
    '1.2.15': 'jiY5jInyrfo',
    '1.2.16': 'jiY5jInyrfo',
    '1.2.17': 'aYN_aZ2fTc4',
    '1.2.18': 'kJVw8D86_2g',
    '1.2.19': 'OwXDlwFpwhw',
    '1.2.20': 'EwZcwr_OPxA',
    '1.2.21': 'i4g1krYYIFE',
    '1.2.22': 'yfc1ZSKKMt0',
    '1.2.23': '5Hfz6Y12SvM',
    '1.2.24': 'dmOVijQv5OE',
    # Unit 1: Trigonometric functions
    '1.3.1': 'DEapEOdZJbQ',
    '1.3.2': 'ILRrqghJzdE',
    '1.3.3': '0jlrgJrlt_w',
    '1.3.4': 'Z4tXgDDgOII',
    '1.3.5': '5a15xwS7rW8',
    '1.3.6': 'OJEwU7YnAE8',
    '1.3.7': 'FRQNRr4BfnI',
    '1.3.8': 'YN5qlkbsGg0',
    '1.3.9': 'n2elzauaDjQ',
    '1.3.10': '1aWgEUiGDDU',
    '1.3.11': '3dSta0NHomY',
    '1.3.12': '1LBXrqQyWE0',
    '1.3.13': 'AOW3L-QWkHI',
    '1.3.14': 'X61JFyyDvG4',
    '1.3.15': '4_viqcSyc5c',
    '1.3.16': 'I0iT3WUNMp4',
    # Unit 2: Exponential functions
    '2.1.1': 'JkHrXvco36I',
    '2.1.2': '5V8V-Q47tPs',
    '2.1.3': 'YFWoj_JrwnM',
    '2.1.4': 'VmfPVNoQgEE',
    '2.1.5': '7OstCuWfV9A',
    '2.1.6': '7OstCuWfV9A',
    '2.1.7': '3DOrApDak-Q',
    # Unit 2: Arithmetic and geometric sequences and series
    '2.2.1': 'uOJ08FcJ2VM',
    '2.2.2': 'ELVIeTjlW-A',
    '2.2.3': 'WhIoGlTKwb0',
    '2.2.4': 'ZZaUO_35hdk',
    '2.2.5': 'yo2DtZDYzKY',
    '2.2.6': 'jGb5qtdbuc4',
    '2.2.7': 'u_cU4vE1raQ',
    '2.2.8': '2z248Y6Cvbc',
    '2.2.9': 'XlemAkVfGeI',
    # Unit 2: Introduction to differential calculus
    '2.3.1': '8oSSNUGcM24',
    '2.3.2': 'JB8DJOfMEMs',
    '2.3.3': '8oSSNUGcM24',
    '2.3.4': 'wzelvGiFOSA',
    '2.3.5': 'NRSmIE5MMBQ',
    '2.3.6': '8oSSNUGcM24',
    '2.3.7': '593arm_0W6g',
    '2.3.8': 'Vq4U8E0pXvo',
    '2.3.9': '7fJeIzy6FRU',
    '2.3.10': '8oSSNUGcM24',
    '2.3.11': 'wzelvGiFOSA',
    '2.3.12': 'hGeoqx7mLmA',
    '2.3.13': 'MnZfIhVBys8',
    '2.3.14': 'u3na7Avih0Q',
    '2.3.15': 'hGeoqx7mLmA',
    '2.3.16': 'Vq4U8E0pXvo',
    '2.3.17': '9D8xcMnXKHg',
    '2.3.18': 'fLixH0ulQNE',
    '2.3.19': 'Vq4U8E0pXvo',
    '2.3.20': 'eJWdGwoXwzc',
    '2.3.21': 'kpldb45NqPc',
    '2.3.22': 'Kk_xbdffrkM',
    # Unit 3: Further differentiation and applications
    '3.1.1': 'U_gpNS8bsLc',
    '3.1.2': 'Ma8v8fiAgDg',
    '3.1.3': 'KtQwEHZaiO4',
    '3.1.4': '8qatxhYCTew',
    '3.1.5': '7nTaMJoV2NI',
    '3.1.6': 'qZI17YQxv-A',
    '3.1.7': 'vnzjMYg2s9Q',
    '3.1.8': 'cCUk5kLBXVc',
    '3.1.9': 'AXP_tTlEyUk',
    '3.1.10': 'Gp5EDpCrUAM',
    '3.1.11': 'Rmf0kgtNsxA',
    '3.1.12': 'fLixH0ulQNE',
    '3.1.13': 'tIyXhqRNZcs',
    '3.1.14': 'adZAMXaLC5A',
    '3.1.15': 'Of1lkx9IXu4',
    '3.1.16': 'iEuE-x7B4zE',
    # Unit 3: Integrals
    '3.2.1': '0GA7gMFNrj8',
    '3.2.2': '1a8d3rWQPhg',
    '3.2.3': 'Kk_xbdffrkM',
    '3.2.4': 'Zgu6uZysGO0',
    '3.2.5': 'LZXM6nSCFA4',
    '3.2.6': 'RA9hcWcwzk4',
    '3.2.7': 'UmWIZQkTp9k',
    '3.2.8': 'intYIosyC7k',
    '3.2.9': 'nbedyaUrJXM',
    '3.2.10': 'c8W9_iaERnU',
    '3.2.11': 'W5An0dfd7gM',
    '3.2.12': 'c8W9_iaERnU',
    '3.2.13': 'e5tF_17rjqs',
    '3.2.14': 'gAFSnrEFYHc',
    '3.2.15': 'W5An0dfd7gM',
    '3.2.16': 'SaJpsnvXJgk',
    '3.2.17': 'VSl6kIxQmlM',
    '3.2.18': 'hm_G0_NkM8w',
    '3.2.19': 'c8W9_iaERnU',
    '3.2.20': 'UyM3qudctYs',
    '3.2.21': 'hm_G0_NkM8w',
    '3.2.22': 'hm_G0_NkM8w',
    # Unit 3: Discrete random variables
    '3.3.1': 'Lkom2Q13SaQ',
    '3.3.2': '1-XmMhOIgaA',
    '3.3.3': 'kFOL5PtUxY0',
    '3.3.4': 'hqvh7T7Y51w',
    '3.3.5': '7v_Eu9TXerE',
    '3.3.6': 'Eat4P1mFxfs',
    '3.3.7': 'DUt0v_BZpFc',
    '3.3.8': 'TiFKXbs5bEo',
    '3.3.9': 'A4BQ5Ji0w7k',
    '3.3.10': 'A4BQ5Ji0w7k',
    '3.3.11': 'KFrmwThf2Vk',
    '3.3.12': 'iETWPV2ui4Y',
    '3.3.13': 'A4BQ5Ji0w7k',
    '3.3.14': 'MBF4ImobQzE',
    '3.3.15': 'KFrmwThf2Vk',
    '3.3.16': 'iETWPV2ui4Y',
    # Unit 4: The logarithmic function
    '4.1.1': 'ntBWrcbAhaY',
    '4.1.2': '16H9vgX0_Mo',
    '4.1.3': '2V5h5gMMVGo',
    '4.1.4': 'MEAwyRUsX2o',
    '4.1.5': '3DOrApDak-Q',
    '4.1.6': 'rcuqWUCa-FQ',
    '4.1.7': 'fQ50T0yvmmw',
    '4.1.8': 'rcuqWUCa-FQ',
    '4.1.9': '3tbjtsmexpQ',
    '4.1.10': 'I0qxOtGUjmA',
    '4.1.11': 'I0qxOtGUjmA',
    '4.1.12': 'JVLLFfNmX6E',
    '4.1.13': 'SNg4t5a7VOc',
    '4.1.14': 'PghX8aiFZZY',
    # Unit 4: Continuous random variables and the normal distribution
    '4.2.1': '1-XmMhOIgaA',
    '4.2.2': 'HZoHarCLnao',
    '4.2.3': 'qLxGgi9YhPs',
    '4.2.4': 'DUt0v_BZpFc',
    '4.2.5': '93pwFxoXEg8',
    '4.2.6': 'mHTp7azBhGs',
    '4.2.7': 'afusinDRvc0',
    # Unit 4: Interval estimates for proportions
    '4.3.1': 'Ia_L0Nnjn6g',
    '4.3.2': '4xQfcwkDr9M',
    '4.3.3': '5ZCXfxCMnZs',
    '4.3.4': 'ueXB7XUVNUs',
    '4.3.5': 'rTPoXiQHI6M',
    '4.3.6': '70JM-26dJfQ',
    '4.3.7': 'nb-yAvL3wSQ',
    '4.3.8': 'nb-yAvL3wSQ',
    '4.3.9': 'nb-yAvL3wSQ',
    '4.3.10': 'TEOW-9vEnXQ',
}


def load_selected_videos(metadata_path: Path | None) -> dict[str, dict]:
    if metadata_path:
        records = json.loads(metadata_path.read_text(encoding='utf-8'))
    else:
        records = json.loads(VIDEO_CATALOG.read_text(encoding='utf-8'))
    by_id = {record['id']: record for record in records if record.get('id')}
    missing = sorted(set(LESSON_VIDEO_IDS.values()) - set(by_id))
    if missing:
        raise SystemExit('Selected videos missing from metadata: ' + ', '.join(missing))
    return by_id


def video_payload(video: dict, local_path: str | None) -> dict:
    identifier = video['id']
    return {
        'provider': 'youtube',
        'id': identifier,
        'title': video['title'],
        'channel': 'Eddie Woo',
        'channelId': CHANNEL,
        'embedUrl': f'https://www.youtube.com/embed/{identifier}',
        'watchUrl': f'https://www.youtube.com/watch?v={identifier}',
        'thumbnailUrl': f'https://i.ytimg.com/vi/{identifier}/hqdefault.jpg',
        'localPath': local_path,
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument('--apply', action='store_true', help='Write the updated catalog')
    parser.add_argument('--metadata', type=Path, help='Optional full YouTube uploads export')
    args = parser.parse_args()

    catalog = json.loads(CATALOG.read_text(encoding='utf-8'))
    lessons = catalog['lessons']
    codes = {lesson['code'] for lesson in lessons}
    missing_codes = sorted(codes - set(LESSON_VIDEO_IDS))
    extra_codes = sorted(set(LESSON_VIDEO_IDS) - codes)
    if missing_codes or extra_codes:
        raise SystemExit(f'Mapping mismatch; missing={missing_codes}, extra={extra_codes}')
    videos = load_selected_videos(args.metadata)

    before = len({lesson['video']['id'] for lesson in lessons})
    changed = 0
    for lesson in lessons:
        identifier = LESSON_VIDEO_IDS[lesson['code']]
        encoded = ENCODED / f'{identifier}.mp4'
        old = lesson['video']
        # Keep a valid existing local source when the curated ID is unchanged.
        local_path = old.get('localPath') if old['id'] == identifier else None
        if local_path and not (ROOT / 'server' / 'videos' / local_path).is_file():
            local_path = None
        if encoded.is_file():
            local_path = f'encoded/{identifier}.mp4'
        payload = video_payload(videos[identifier], local_path)
        if payload != old:
            changed += 1
            if not args.apply:
                print(f"{lesson['code']}: {old['id']} -> {identifier} | {videos[identifier]['title']}")
        lesson['video'] = payload

    after = len({lesson['video']['id'] for lesson in lessons})
    local_lessons = sum(bool(lesson['video'].get('localPath')) for lesson in lessons)
    print(f'Lessons={len(lessons)} unique_videos={before}->{after} changed={changed} local_lessons={local_lessons}')
    if args.apply:
        temporary = CATALOG.with_name(f'.{CATALOG.name}.tmp')
        temporary.write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        temporary.replace(CATALOG)
        print(f'Updated {CATALOG}')
    else:
        print('Dry run only; rerun with --apply to write the catalog.')


if __name__ == '__main__':
    main()
