#!/usr/bin/env python3
"""Read-only quality audit for authoring content/unit-*.json files."""
from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ALLOWED_ANIMATIONS = {
    'quadratic', 'derivative', 'integral', 'trigonometry', 'probability',
    'logarithm', 'sequences', 'default', 'cubic', 'exponential', 'power', 'normal',
}
DRAFT = re.compile(r'(?i)\b(?:careful with order|need to be careful|todo|tbd|fix me|draft prose)\b')
TOTAL = re.compile(r'(?i)total\s+(\d+)\s+marks?')


def audit_desmos(code: str, question_id: str, calculator: dict, issues: list[str]) -> None:
    for expression in calculator.get('expressions', []):
        bounds = expression.get('sliderBounds')
        if not bounds:
            continue
        match = re.search(r'=-?\d+(?:\.\d+)?', expression.get('latex', ''))
        if not match:
            continue
        value = float(match.group(0).split('=')[1])
        if not bounds.get('min', value) <= value <= bounds.get('max', value):
            issues.append(f'{code}/{question_id}: slider {expression.get("id")} default {value} outside {bounds}')


def main() -> None:
    issues: list[str] = []
    empty_configs = 0
    entries = 0
    for path in sorted((ROOT / 'content').glob('unit-*.json')):
        data = json.loads(path.read_text(encoding='utf-8'))
        for code, entry in data.items():
            entries += 1
            question_ids = set()
            for question in entry.get('questions', []):
                qid = question.get('id', '?')
                if qid in question_ids:
                    issues.append(f'{code}: duplicate question id {qid}')
                question_ids.add(qid)
                answer = question.get('answer')
                if isinstance(answer, list) and any(isinstance(item, list) for item in answer):
                    issues.append(f'{code}/{qid}: nested answer list')
                for field in ('prompt', 'explanation'):
                    if DRAFT.search(str(question.get(field, ''))):
                        issues.append(f'{code}/{qid}: possible draft prose in {field}')
                total = TOTAL.search(question.get('explanation', ''))
                if total and int(total.group(1)) != question.get('marks'):
                    issues.append(f'{code}/{qid}: marks={question.get("marks")} but guidance total={total.group(1)}')
                if question.get('desmos'):
                    audit_desmos(code, qid, question['desmos'], issues)
            if DRAFT.search(json.dumps(entry.get('explanation', {}), ensure_ascii=False)):
                issues.append(f'{code}: possible draft prose in explanation')
            for animation in entry.get('animations', []):
                if animation.get('type') not in ALLOWED_ANIMATIONS:
                    issues.append(f'{code}: invalid animation type {animation.get("type")}')
                if not animation.get('config'):
                    empty_configs += 1
            transcript = entry.get('transcript', {})
            if entry.get('contentStatus') == 'pending_review' and transcript.get('status') == 'pending':
                issues.append(f'{code}: pending_review but transcript is pending')
    print(f'Audited {entries} lessons; empty animation configs: {empty_configs}')
    if issues:
        print(f'Issues: {len(issues)}')
        for issue in issues:
            print('-', issue)
        raise SystemExit(1)
    print('No audit issues found.')


if __name__ == '__main__':
    main()
