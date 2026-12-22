#!/usr/bin/env python3
"""Apply curated Eddie Woo video matches to the generated lesson catalog.

Usage:
  python3 scripts/match_videos.py --metadata /path/to/youtube-uploads.json

The metadata file is a JSON list with id/title fields, such as the YouTube Data API
playlistItems export. If a lesson has no specific rule, its topic video is retained.
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / 'server' / 'curriculum.json'

# Ordered from specific to general. The first matching keyword wins.
RULES = [
    ('pascal', 'DJ1AlibmUIE'),
    ('combination', '-4PpUzZU26M'),
    ('binomial coefficients', 'V4Oc5-x3iso'),
    ('mutually exclusive', 'gAi27KJGvHI'),
    ('conditional', 'Kf6vht0-Boc'),
    ('independent', 'cB9NmCJgD8o'),
    ('complement', 'gAi27KJGvHI'),
    ('relative frequenc', 'or3yo-AEM5Q'),
    ('parallel', '1crBmAcFKWs'),
    ('perpendicular', '1crBmAcFKWs'),
    ('straight line', '1crBmAcFKWs'),
    ('completing the square', 'McDdEw_Fb5E'),
    ('discriminant', 'McDdEw_Fb5E'),
    ('quadratic', 'VaQRxA4kspA'),
    ('inverse proportion', 'T8H9bXx89pY'),
    ('hyperbol', 'T8H9bXx89pY'),
    ('cubic', 'tsGhEfvuUMM'),
    ('polynomial', 'tsGhEfvuUMM'),
    ('circle', 'aYN_aZ2fTc4'),
    ('square root', 'kJVw8D86_2g'),
    ('domain', 'EwZcwr_OPxA'),
    ('range', 'mOVbI_kDvKY'),
    ('translation', 'yfc1ZSKKMt0'),
    ('dilation', '5Hfz6Y12SvM'),
    ('vertical line', 'EwZcwr_OPxA'),
    ('sine rule', 'Z4tXgDDgOII'),
    ('cosine rule', 'G0vFAAya-Pg'),
    ('ambiguous case', 'YR9pJGmiKso'),
    ('radian', '5a15xwS7rW8'),
    ('arc length', 'sdeJAtfDHPE'),
    ('sector', 'sdeJAtfDHPE'),
    ('segment', 'sdeJAtfDHPE'),
    ('unit circle', 'n2elzauaDjQ'),
    ('exact values', 'f33PN26w4O4'),
    ('amplitude', '4_viqcSyc5c'),
    ('period', '4_viqcSyc5c'),
    ('angle sum', 'X61JFyyDvG4'),
    ('angle difference', 'X61JFyyDvG4'),
    ('indices', '7OstCuWfV9A'),
    ('radicals', '7OstCuWfV9A'),
    ('fractional indices', '7OstCuWfV9A'),
    ('scientific notation', '7OstCuWfV9A'),
    ('exponential', '7OstCuWfV9A'),
    ('arithmetic', 'JV5gLfXAEPk'),
    ('geometric', '-yEfaQwdSsU'),
    ('recursive', 'jGb5qtdbuc4'),
    ('difference quotient', '8oSSNUGcM24'),
    ('power rule', '-xss-s3-RZs'),
    ('tangent', '9D8xcMnXKHg'),
    ('velocity', 'Vq4U8E0pXvo'),
    ('position', 'Vq4U8E0pXvo'),
    ('optimisation', 'kpldb45NqPc'),
    ('optimization', 'kpldb45NqPc'),
    ('anti-derivative', '0GA7gMFNrj8'),
    ('anti-differentiation', '0GA7gMFNrj8'),
    ('unique number', 'KtQwEHZaiO4'),
    ('derivative of', 'KtQwEHZaiO4'),
    ('product rule', '8gX167CjWmA'),
    ('quotient rule', 'EDUFdEjcUYM'),
    ('chain rule', '4F_uzwC1Ppk'),
    ('composition', '4F_uzwC1Ppk'),
    ('second derivative', 'Rmf0kgtNsxA'),
    ('concavity', 'O-vMZMLIe5Q'),
    ('inflection', 'B4UEcYMJCLc'),
    ('indefinite', '1a8d3rWQPhg'),
    ('definite', 'c8W9_iaERnU'),
    ('area under', 'c8W9_iaERnU'),
    ('area between', 'cJsVixB70aA'),
    ('fundamental theorem', 'c8W9_iaERnU'),
    ('displacement', 'hm_G0_NkM8w'),
    ('acceleration', 'hm_G0_NkM8w'),
    ('expected value', '7v_Eu9TXerE'),
    ('variance', 'NLkGtiFjJHc'),
    ('standard deviation', 'NLkGtiFjJHc'),
    ('bernoulli', 'Lkom2Q13SaQ'),
    ('binomial', 'rTPoXiQHI6M'),
    ('discrete', 'Lkom2Q13SaQ'),
    ('natural logarithm', '7SvjIZCLbPE'),
    ('logarithm', 'ntBWrcbAhaY'),
    ('continuous', 'HZoHarCLnao'),
    ('probability density', 'RvlBWsMOrQc'),
    ('normal distribution', '93pwFxoXEg8'),
    ('random sample', '5ZCXfxCMnZs'),
    ('sampling', '5ZCXfxCMnZs'),
    ('sample proportion', 'ueXB7XUVNUs'),
    ('confidence interval', 'nb-yAvL3wSQ'),
    ('margin of error', 'nb-yAvL3wSQ'),
]


def code_override(code: str):
    """Resolve dot points where a keyword alone is ambiguous."""
    unit, topic, number = (int(part) for part in code.split('.'))
    if code == '1.2.17':
        return 'aYN_aZ2fTc4'
    if code == '1.2.18':
        return 'kJVw8D86_2g'
    if (unit, topic) == (3, 1):
        if number == 7:
            return '8gX167CjWmA'
        if number in (8, 9):
            return '4F_uzwC1Ppk'
        if number == 10:
            return 'eAsC3ZqqTHc'
        if 11 <= number <= 15:
            return 'Rmf0kgtNsxA'
        if number == 16:
            return 'iEuE-x7B4zE'
    if (unit, topic) == (3, 2) and number >= 18:
        return 'hm_G0_NkM8w'
    if (unit, topic) == (3, 3) and number >= 13:
        return 'rTPoXiQHI6M'
    if (unit, topic) == (4, 1) and 9 <= number <= 13:
        return '7SvjIZCLbPE'
    if (unit, topic) == (4, 2) and number >= 5:
        return '93pwFxoXEg8'
    if (unit, topic) == (4, 3):
        if number <= 3:
            return '5ZCXfxCMnZs'
        if number <= 6:
            return 'ueXB7XUVNUs'
        return 'nb-yAvL3wSQ'
    return None


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument('--metadata', required=True, help='JSON list of YouTube video metadata')
    args = parser.parse_args()
    metadata = json.loads(Path(args.metadata).read_text(encoding='utf-8'))
    by_id = {video['id']: video for video in metadata if video.get('id')}
    catalog = json.loads(CATALOG.read_text(encoding='utf-8'))
    missing = set()
    matched = 0
    for lesson in catalog['lessons']:
        text = f"{lesson['description']} {lesson['topicTitle']}".lower()
        video_id = code_override(lesson['code']) or next((video_id for keyword, video_id in RULES if keyword in text), None)
        if video_id is None:
            continue
        if video_id not in by_id:
            missing.add(video_id)
            continue
        video = by_id[video_id]
        lesson['video'] = {
            'provider': 'youtube', 'id': video_id, 'title': video['title'],
            'channel': 'Eddie Woo', 'channelId': 'UCq0EGvLTyy-LLT1oUSO_0FQ',
            'embedUrl': f'https://www.youtube.com/embed/{video_id}',
            'watchUrl': f'https://www.youtube.com/watch?v={video_id}',
            'thumbnailUrl': f'https://i.ytimg.com/vi/{video_id}/hqdefault.jpg',
            'localPath': None,
        }
        matched += 1
    CATALOG.write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f'Matched {matched} lessons with specific videos; {len(catalog["lessons"]) - matched} retain topic videos.')
    if missing:
        print('Metadata missing for:', ', '.join(sorted(missing)))


if __name__ == '__main__':
    main()
