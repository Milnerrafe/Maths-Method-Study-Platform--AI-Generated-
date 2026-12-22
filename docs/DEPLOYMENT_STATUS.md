# Deployment status

## Fedora application

- **Public URL:** https://studymaths.intelligencesystems.org/
- **LAN URL:** http://192.168.20.3:8000/
- **Health:** `/api/health` returns `{"status":"ok","lessons":178,"database":"sqlite"}`.
- **Release:** user release `1.10.55`, deployed commit `16da538`; commit tag `v1.9.55` and user-release tag `v1.10.55` are local tags.
- **Install location:** `/opt/study-maths`
- **Service:** `study-maths.service` is enabled and active under systemd.
- **Listener:** Gunicorn on `0.0.0.0:8000`.
- **Firewall:** rich rules allow TCP `8000` only from `192.168.20.0/24` and `192.168.86.0/24`.
- **Cockpit:** port `9090` was not changed.
- **Database:** `/opt/study-maths/server/data/study_maths.sqlite3`.

## Content and media

- The catalog contains 178 lessons: 168 `transcript_based` and 10 explicitly marked `pending_review` coverage gaps.
- The remaining review lessons are `3.2.11`, `3.2.15`, `4.1.4`, `4.1.8`, `4.3.3`, and `4.3.6`–`4.3.10`.
- The transcript index contains 150 available Downey SRT transcripts. Full cleaned transcripts remain in the ignored `server/transcripts/` directory.
- All 178 lessons reference local encoded MP4s, covering 150 unique videos. Every encoded duration matches its full source duration, and all 150 remote files match the local size manifest.
- Lesson video playback does not use YouTube iframes. All 150 unique official YouTube thumbnails are stored locally and served from `/images/thumbnails/`; the public browser audit observed zero YouTube network requests.
- The supplied hero artwork and four unit SVGs are deployed. Rounded unit icons and syllabus numbers sit inside thumbnail frames with corner offsets; unit cards use plain Carbon-style metadata rather than pills. The supplied app-icon sheet is deployed as SVG and 16, 32, 48, 180, 192, 512, and 1024 px PNGs, with PWA and Apple touch-icon references.
- Grid/list uses Carbon ContentSwitcher in icon mode, and Server/YouTube uses a Carbon toggle. Login uses a User icon; logout retains its icon. The custom player includes play, seek, mute, fullscreen, and integrated playback-speed controls; the local-video tag has been removed.
- The lessons filter supports All lessons (default), Completed, and Not completed.
- Semantic search is active with the `BAAI/bge-small-en-v1.5` model and the rebuilt 178-lesson index.

## Verification

- Eleven Flask/SQLite tests pass.
- The production frontend build passes at version `1.10.55`.
- Local and public browser smoke tests pass, including account creation, practice questions, progress persistence, Desmos, and local video playback preferences.
- Local and public asset browser tests pass for all 150 local thumbnails, thumbnail unit/code badges, Carbon view/source controls, hero artwork, PWA icons, and mobile layout.
- Local and public browser checks cover the ContentSwitcher, User login icon, and All/Completed/Not completed progress filters.
- Local and public PWA tests pass for manifest/widgets, offline video, and offline progress synchronization.
- Local and public accessibility audits report zero violation types across all tested pages.
- All 178 public lesson video-source endpoints return local mode, and the public browser audit confirmed playable local video in every lesson with no YouTube iframe or YouTube network requests.
- All 150 public thumbnail URLs and all 14 branding/static asset checks returned valid image or manifest responses.

## Public tunnel handoff

If the tunnel connector is on another LAN device, point `studymaths.intelligencesystems.org` to:

```text
http://192.168.20.3:8000
```

If it runs on the Fedora host itself, use `http://127.0.0.1:8000` instead. No Cloudflare tunnel or DNS mutation was completed by the agent.

The current LAN deployment uses `SESSION_COOKIE_SECURE=0` so login works over plain HTTP. After the public HTTPS tunnel is live, set `SESSION_COOKIE_SECURE=1` in `/opt/study-maths/.env` and run `sudo systemctl restart study-maths`.

## Artwork

The supplied unit SVGs, full hero artwork sheet, and full app-icon sheet are deployed unchanged. Rounded unit icons and syllabus numbers are overlaid on thumbnail frames; the header keeps light text and login-icon contrast on hover. Official YouTube thumbnails are downloaded by `scripts/download_thumbnails.py` and stored in `frontend/public/images/thumbnails/`; see `README.md` for the refresh command.
