# Study Maths

A guided SCSA Mathematics Methods ATAR study platform covering **178 numbered dot points** from the supplied Year 11 and Year 12 syllabuses (93 Year 11 + 85 Year 12).

## What is included

- Flask + SQLite API with email/password accounts, secure password hashes, sessions, search, progress, statistics, and continue-where-you-left-off.
- React + Vite front end using IBM Carbon components and icons.
- Every dot point has a lesson page with its exact syllabus wording, an Eddie Woo video, an interactive check, a worked example, three practice questions, answers, and a Next up rail.
- Authorized local MP4s are streamed by Flask with HTTP range support when available; YouTube embedding is the fallback. The Carbon native-player slider offers 0.1×–3× speed, defaults to 1×, and preserves the choice across lessons, browser sessions, and logged-in accounts.
- Responsive mobile layout, installable PWA manifest, service worker, offline indicator, and install prompt.
- Every dot point has an explicit curated Eddie Woo video match (149 unique uploads across the 178 lessons). Reuse is intentional where one lesson covers related dot points. The example/question bank is currently topic-level seed content and can be expanded into unique dot-point assessments.
- Desmos graphing calculators enhance 20 interactive examples and 3 question cards, including tangents, derivatives, areas, logarithms, and distributions.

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

The browser smoke test creates a temporary account, answers a lesson, verifies saved progress, checks local video playback and playback-rate persistence for both an account and a guest, checks the PWA manifest, and checks a 390px mobile viewport for horizontal overflow. Set `CHROME_PATH` if Chrome is not at the default macOS path; set `BASE_URL` for another server.

## Curriculum maintenance

The checked-in `server/curriculum.json` is the runtime source of truth. To regenerate it from the supplied PDFs:

```bash
python3 scripts/generate_curriculum.py
```

To reapply the explicit video matches, run the dry-run report or apply it:

```bash
python3 scripts/expand_videos.py
python3 scripts/expand_videos.py --apply
```

The selected upload titles live in `server/video-catalog.json`. An optional full YouTube uploads export can be supplied with `--metadata /path/to/uploads.json` for validation. `scripts/match_videos.py` remains as a compatibility entry point for the same curated matcher.

The PDFs and `Plan of action..pdf` are intentionally ignored by git because they are source documents and the plan contains credentials.

## Desmos calculators

Set `DESMOS_API_KEY` in the git-ignored `.env`; see the [Desmos API documentation](https://www.desmos.com/api/v1.12/docs/index.html?lang=en). Flask exposes the browser key through `/api/desmos/config` at runtime. Desmos browser keys are designed for client-side use, but the key is still kept out of React source and git.

Calculator expressions live with the relevant content in `server/curriculum.json`. After regenerating the curriculum or changing the curated examples, review and apply them with:

```bash
python3 scripts/add_desmos.py
python3 scripts/add_desmos.py --apply
```

## Optional local video pipeline

Only download and redistribute videos you are authorized to use. YouTube remains the fallback and does not require a downloader.

Set `DOWNIE_MCP_URL` and `DOWNIE_MCP_TOKEN` in the environment or the git-ignored `.env`. Queue a download without PreMute post-processing, then run the FFmpeg worker:

```bash
python3 scripts/video_pipeline.py download https://www.youtube.com/watch?v=VIDEO_ID --destination /absolute/server/videos/downloads --postprocessing none
python3 scripts/encode_downloads.py --watch
```

FFmpeg must be on `PATH`. The worker encodes curated uploads into `server/videos/encoded/`, atomically updates their `video.localPath` values in `server/curriculum.json`, and leaves unfinished lessons on YouTube fallback. PreMute remains available through `scripts/video_pipeline.py --postprocessing permute` when its own FFmpeg dependency is configured.

## Deployment

See `deploy/README.md` for the systemd service, reverse-proxy example, and Cloudflare hostname plan. The intended public hostname is `studymaths.intelligencesystems.org`; the existing Cockpit service is not replaced.

## Artwork

The current SVGs are filler artwork. See `docs/ASSET_BRIEF.md` for the exact card and hero image brief to hand to a designer.
