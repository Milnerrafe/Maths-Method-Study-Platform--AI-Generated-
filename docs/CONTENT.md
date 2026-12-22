# Lesson content pipeline

## Sources and privacy

- Eddie Woo transcripts are read from the SRT sidecars written by Downey in `server/videos/downloads`.
- Cleaned full transcripts are written to `server/transcripts/` and are ignored by Git. The checked-in curriculum contains original paraphrases, explanations, and questions, not full transcript text.
- No YouTube API request is needed for videos with sidecar SRT files. Videos still downloading are marked `pending_transcript` rather than being described as transcript-based.
- SCSA material is used as a source of syllabus and assessment style. Questions in `content/unit-*.json` are original SCSA-inspired questions, not reproduced exam papers or marking keys.

Useful SCSA pages:

- [Mathematics Methods](https://senior-secondary.scsa.wa.edu.au/syllabus-and-support-materials/mathematics/mathematics-methods)
- [Past ATAR course exams](https://senior-secondary.scsa.wa.edu.au/further-resources/past-atar-course-exams/mathematics-methods-past-atar-course-exams)
- Year 11 and Year 12 sample assessment tasks are linked from the main page. The ATAR examination covers Units 3 and 4; use Year 11 sample assessment tasks for Units 1 and 2.

## Build the transcript index

```bash
set -a; . ./.env; set +a
.venv/bin/python scripts/transcript_tools.py --apply
```

The command writes `server/transcript-index.json` and cleaned local transcripts. Re-run it as Downey completes downloads. It does not call the YouTube API.

## Author and merge content

Each `content/unit-N.json` file is keyed by lesson code. A lesson can contain:

- `contentStatus`: `transcript_based`, `pending_transcript` (the transcript is unavailable), or `pending_review` (the video exists but its coverage of the dot point needs review).
- `explanation`: an intro and headed sections with optional bullets.
- `workedExample`: statement, steps, answer, and full explanation.
- `questions`: three or more original questions. Use `multipleChoice`, `shortAnswer`, or `extendedResponse`; include a model answer, full explanation, marks, difficulty, and SCSA focus.
- `animations`: one accessible SVG animation specification. Shared types are `quadratic`, `derivative`, `integral`, `trigonometry`, `probability`, `logarithm`, `sequences`, `cubic`, `exponential`, `power`, `normal`, and `default`.
- `transcript`: video ID, availability, and key terms.

Extended responses are self-assessed in the UI and show a neutral model answer. Multiple-choice and short-answer questions are auto-marked; short-answer `answer` may be a string or an array of acceptable strings.

Validate and merge without writing:

```bash
.venv/bin/python scripts/merge_lesson_content.py
```

Merge the reviewed content into the catalog:

```bash
.venv/bin/python scripts/merge_lesson_content.py --apply --include-pending
```

Use `--include-pending` only when pending-transcript drafts are intentionally being published with their status visible. Rebuild the semantic search index after content changes:

```bash
.venv/bin/python scripts/build_search_index.py
```

## Checks

```bash
.venv/bin/python -m unittest server.test_app -v
npm --prefix frontend run build
node frontend/tests/smoke.mjs
node frontend/tests/pwa.mjs
node frontend/tests/accessibility.mjs
```
