# Study Maths

A guided SCSA Mathematics Methods ATAR study platform covering **178 numbered dot points** from the supplied Year 11 and Year 12 syllabuses (93 Year 11 + 85 Year 12).

## What is included

- Flask + SQLite API with email/password accounts, secure password hashes, sessions, semantic and lexical search, progress, statistics, and continue-where-you-left-off.
- React + Vite front end using IBM Carbon components, icons, and React KaTeX maths rendering, with Carbon grid/list and Server/YouTube toggles and a custom Carbon-styled player with integrated playback-speed controls.
- Every dot point has a lesson page with its exact syllabus wording, an Eddie Woo video, an interactive check, a worked example, three practice questions, answers, and a Next up rail.
- Authorized local MP4s are streamed by Flask with HTTP range support when available; YouTube embedding is the fallback. The Carbon native-player slider offers 0.1×–3× speed, defaults to 1×, and preserves the choice across lessons, browser sessions, and logged-in accounts.
- Responsive mobile layout with a Carbon bottom tab bar, dedicated Search and Continue pages, an adaptive lesson-resume widget, 16px mobile form controls to prevent Safari zoom, iOS-safe colors and safe-area spacing, a version footer, installable PWA manifest, service worker, offline indicator, install prompt, app shortcuts, and Windows Adaptive Card widgets.
- Offline lesson/catalog caching, explicit **Save for offline** video copies (up to 300 MB each), and account-specific progress queuing with synchronization after reconnecting.
- Every dot point has an explicit curated Eddie Woo video match (150 unique uploads across the 178 lessons). Reuse is intentional where one lesson covers related dot points. Lesson cards use local copies of the official YouTube thumbnails, and the supplied unit artwork appears beside each syllabus code. The example/question bank is currently topic-level seed content and can be expanded into unique dot-point assessments.
- Desmos graphing calculators enhance 48 interactive examples and 9 question cards, including tangents, derivatives, areas, logarithms, distributions, unit circles, and first-principles derivatives.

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
.venv/bin/python -m server.app
```

Open `http://127.0.0.1:5055`. Port 5055 is used because macOS AirPlay commonly occupies port 5000. For frontend hot reloading, run `cd frontend && npm run dev` in another terminal; Vite proxies `/api` to port 5055.

## Checks

```bash
python3 -m unittest server.test_app -v
cd frontend && npm run build
# With the Flask server running and Chrome installed:
cd frontend && npm run test:smoke
cd frontend && npm run test:assets
cd frontend && npm run test:pwa
cd frontend && npm run test:accessibility
```

The browser smoke test creates a temporary account, answers a lesson, verifies saved progress, checks local video playback and playback-rate persistence for both an account and a guest, checks the PWA manifest, and checks a 390px mobile viewport for horizontal overflow. The PWA test covers manifest/widgets, the lesson context menu, offline video playback, and offline progress synchronization after an offline reload. Set `CHROME_PATH` if Chrome is not at the default macOS path; set `BASE_URL` for another server.

## PWA and offline behavior

- Install the app from a supported browser for standalone launch, app shortcuts, and offline navigation. Videos are **not** downloaded automatically: use **Save for offline** on a local-video lesson. Each copy is stored as an IndexedDB blob with a 300 MB per-video limit; browser storage quotas can reduce the available space.
- Cached lessons and catalogs remain available offline. A cached account identity lets a logged-in user queue progress after an offline reload; queued records are tied to that account and sync when the session and network are available again.
- Windows Widgets Board support uses the manifest's Adaptive Card JSON templates and `/api/widgets/*` data endpoints. The progress widget requires authentication; quick actions are available without one. Widget and side-panel support depends on the installed Edge/Windows version.
- The manifest includes the `edge_side_panel` compatibility setting, but Microsoft has deprecated the Edge side panel. It is not a universally supported PWA feature.
- Right-clicking a lesson or curriculum link opens a Carbon web context menu with Open, Open in new tab, and Copy link actions. This is a web menu, not a native Windows context menu.

## Rich lesson content

Lessons can include transcript-grounded notes, original SCSA-inspired questions, full model explanations, SVG animations, and Desmos calculators. See [docs/CONTENT.md](docs/CONTENT.md) for the transcript index, authoring schema, merge process, and validation commands. Full video transcripts remain in the ignored `server/transcripts/` directory.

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

Official YouTube thumbnails are stored locally in `frontend/public/images/thumbnails/`. To download or reuse all 150 unique thumbnails and update the catalog URLs, run:

```bash
python3 scripts/download_thumbnails.py
python3 scripts/download_thumbnails.py --apply
```

The PDFs and `Plan of action..pdf` are intentionally ignored by git because they are source documents and the plan contains credentials.

## Semantic search

The dedicated `/search` page uses local `fastembed` embeddings from `BAAI/bge-small-en-v1.5`; no external search API is required. The `/continue` page shows the most recently opened lesson in an adaptive Carbon resume widget, with account progress as a fallback. Build or refresh the checked-in index after changing curriculum content:

```bash
.venv/bin/python scripts/build_search_index.py
```

The index is deployed as `server/search_index.json`; model files remain in the local fastembed cache and are not committed. Set `FASTEMBED_CACHE_PATH` to reuse a model cache on another machine. The server loads the model lazily, ranks the 20 strongest matches, and falls back to lexical search if the index or model is unavailable. Check `/api/search/status` for the active mode. Set `SEARCH_ENABLED=0` to disable semantic ranking explicitly.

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

FFmpeg must be on `PATH`. The worker automatically uses Apple VideoToolbox when available and falls back to libx264; use `--encoder libx264` or `--encoder videotoolbox` to force a backend. It encodes curated uploads into `server/videos/encoded/`, atomically updates their `video.localPath` values in `server/curriculum.json`, and leaves unfinished lessons on YouTube fallback. PreMute remains available through `scripts/video_pipeline.py --postprocessing permute` when its own FFmpeg dependency is configured.

## Deployment

See `deploy/README.md` for the systemd service, reverse-proxy example, and Cloudflare hostname plan. The intended public hostname is `studymaths.intelligencesystems.org`; the existing Cockpit service is not replaced.

## Artwork

The homepage uses the supplied hero artwork, the four supplied unit SVGs appear in thumbnail frames and on unit cards, and the supplied app-icon sheet is available as SVG plus 16, 32, 48, 180, 192, 512, 1024, and 2000 px PNGs. Native-resolution PNG fallbacks are used for Safari’s SVG/3D-transform rendering issues. Lesson thumbnails are local copies of the official YouTube images; see `scripts/download_thumbnails.py` to refresh them.
