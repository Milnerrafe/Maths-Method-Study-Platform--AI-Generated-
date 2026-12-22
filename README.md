# Study Maths

A guided SCSA Mathematics Methods ATAR study platform covering **178 numbered dot points** from the supplied Year 11 and Year 12 syllabuses (93 Year 11 + 85 Year 12).

## What is included

- Flask + SQLite API with email/password accounts, secure password hashes, sessions, search, progress, statistics, and continue-where-you-left-off.
- React + Vite front end using IBM Carbon components and icons.
- Every dot point has a lesson page with its exact syllabus wording, an Eddie Woo video, an interactive check, a worked example, three practice questions, answers, and a Next up rail.
- YouTube embedding by default. If an authorized local MP4 is supplied, Flask streams it with HTTP range support and the native player offers 0.5×–3× speed. A local playback error switches to YouTube.
- Responsive mobile layout, installable PWA manifest, service worker, offline indicator, and install prompt.
- Curated video matching for 139 lessons; the other lessons retain a relevant topic-level Eddie Woo video. The example/question bank is currently topic-level seed content and can be expanded into unique dot-point assessments.

## Local development

Requirements: Python 3.11+, Node 20+, and npm.

```bash
python3 -m venv .venv
. .venv/bin/activate
pip install -r server/requirements.txt
cp .env.example .env
# Set SECRET_KEY in .env. Never commit .env.
cd frontend
npm ci
npm run build
cd ..
python3 -m server.app
```

Open `http://127.0.0.1:5055`. Port 5055 is used because macOS AirPlay commonly occupies port 5000. For frontend hot reloading, run `cd frontend && npm run dev` in another terminal; Vite proxies `/api` to port 5055.

## Checks

```bash
python3 -m unittest server.test_app -v
cd frontend && npm run build
# With the Flask server running and Chrome installed:
cd frontend && npm run test:smoke
```

The browser smoke test creates a temporary account, answers a lesson, verifies saved progress, checks the PWA manifest, and checks a 390px mobile viewport for horizontal overflow. Set `CHROME_PATH` if Chrome is not at the default macOS path; set `BASE_URL` for another server.

## Curriculum maintenance

The checked-in `server/curriculum.json` is the runtime source of truth. To regenerate it from the supplied PDFs:

```bash
python3 scripts/generate_curriculum.py
```

To reapply concept-specific video matches, export Eddie Woo's YouTube uploads metadata as a JSON list with `id` and `title`, then run:

```bash
python3 scripts/match_videos.py --metadata /path/to/uploads.json
```

The PDFs and `Plan of action..pdf` are intentionally ignored by git because they are source documents and the plan contains credentials.

## Optional local video pipeline

Only download and redistribute videos you are authorized to use. YouTube embedding is the default and does not require a downloader.

Set these environment variables (or place them in the git-ignored `.env`):

```bash
DOWNIE_MCP_URL=http://127.0.0.1:43872/mcp
DOWNIE_MCP_TOKEN=...
PREMUTE_MCP_URL=http://127.0.0.1:43871/mcp
PREMUTE_MCP_TOKEN=...
```

Then use `scripts/video_pipeline.py` to probe, queue, or convert media. Put finalized MP4 files in `server/videos/` and set the corresponding lesson's `video.localPath` to a relative filename in `server/curriculum.json`. Restart Flask after changing the catalog. The API will use the local file only when it exists; otherwise it returns the YouTube embed.

## Deployment

See `deploy/README.md` for the systemd service, reverse-proxy example, and Cloudflare hostname plan. The intended public hostname is `studymaths.intelligencesystems.org`; the existing Cockpit service is not replaced.

## Artwork

The current SVGs are filler artwork. See `docs/ASSET_BRIEF.md` for the exact card and hero image brief to hand to a designer.
