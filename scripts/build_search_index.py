#!/usr/bin/env python3
"""Build the local semantic-search index from the checked-in curriculum.

Run with the project virtual environment, for example:
    .venv/bin/python scripts/build_search_index.py

The resulting server/search_index.json is deployed with the app. Model files are
cached by fastembed and are deliberately not committed to git.
"""
from __future__ import annotations

import argparse
import json
import os
from pathlib import Path

from fastembed import TextEmbedding

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / 'server' / 'curriculum.json'
DEFAULT_OUTPUT = ROOT / 'server' / 'search_index.json'
MODEL_NAME = 'BAAI/bge-small-en-v1.5'


def answer_parts(value) -> list[str]:
    """Flatten string and list model answers for semantic indexing."""
    if isinstance(value, str):
        return [value]
    if isinstance(value, list):
        return [part for item in value for part in answer_parts(item)]
    return []


def lesson_text(lesson: dict) -> str:
    parts = [
        lesson['code'], lesson['title'], lesson['description'],
        lesson['topicTitle'], lesson['summary'],
    ]
    interactive = lesson.get('interactive', {})
    parts.extend([interactive.get('prompt', ''), interactive.get('explanation', '')])
    explanation = lesson.get('explanation', {})
    parts.extend([explanation.get('intro', '')])
    for section in explanation.get('sections', []):
        parts.extend([section.get('heading', ''), section.get('body', ''), *section.get('bullets', [])])
    for animation in lesson.get('animations', []):
        parts.extend([animation.get('title', ''), animation.get('description', '')])
    worked = lesson.get('workedExample', {})
    parts.extend([worked.get('title', ''), worked.get('statement', ''), *worked.get('steps', []), worked.get('answer', ''), worked.get('explanation', '')])
    for question in lesson.get('questions', []):
        parts.extend([
            question.get('prompt', ''), *question.get('options', []),
            *answer_parts(question.get('answer')),
            question.get('explanation', ''), question.get('scsaFocus', ''),
        ])
    return '\n'.join(str(part) for part in parts if part)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, default=DEFAULT_OUTPUT)
    parser.add_argument('--model', default=os.environ.get('SEARCH_MODEL', MODEL_NAME))
    parser.add_argument('--batch-size', type=int, default=16)
    args = parser.parse_args()

    catalog = json.loads(CATALOG.read_text(encoding='utf-8'))
    lessons = sorted(catalog['lessons'], key=lambda lesson: lesson['position'])
    texts = [lesson_text(lesson) for lesson in lessons]
    model = TextEmbedding(model_name=args.model, cache_dir=os.environ.get('FASTEMBED_CACHE_PATH'))
    vectors = list(model.embed(texts, batch_size=args.batch_size))
    if len(vectors) != len(lessons):
        raise RuntimeError('The embedding model returned an unexpected number of vectors')
    dimensions = len(vectors[0])
    index = {
        'model': args.model,
        'dimensions': dimensions,
        'vectors': {
            lesson['code']: [round(float(value), 6) for value in vector]
            for lesson, vector in zip(lessons, vectors, strict=True)
        },
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    temporary = args.output.with_name(f'.{args.output.name}.tmp')
    temporary.write_text(json.dumps(index, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    temporary.replace(args.output)
    print(f'Wrote {len(lessons)} {dimensions}-dimensional embeddings to {args.output}')


if __name__ == '__main__':
    main()
