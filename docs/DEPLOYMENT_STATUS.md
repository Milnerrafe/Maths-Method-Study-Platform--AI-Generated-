# Deployment status

## Fedora application

- **Public URL:** https://studymaths.intelligencesystems.org/
- **LAN URL:** http://192.168.20.3:8000/
- **Health:** `/api/health` returns `{"status":"ok","lessons":178,"database":"sqlite"}`.
- **Release:** user release `1.7.48`, deployed commit `2d1ace4`; commit tag `v1.6.48` and user-release tag `v1.7.48` are local tags.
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
- Lesson video playback does not use YouTube iframes. YouTube thumbnail image requests can still occur on pages that display lesson artwork.
- Semantic search is active with the `BAAI/bge-small-en-v1.5` model and the rebuilt 178-lesson index.

## Verification

- Eleven Flask/SQLite tests pass.
- The production frontend build passes at version `1.7.48`.
- Local and public browser smoke tests pass, including account creation, practice questions, progress persistence, Desmos, and local video playback preferences.
- Local and public PWA tests pass for manifest/widgets, offline video, and offline progress synchronization.
- Local and public accessibility audits report zero violation types across all tested pages.
- All 178 public lesson video-source endpoints return local mode, and the public browser audit confirmed playable local video in every lesson with no YouTube iframe.

## Public tunnel handoff

If the tunnel connector is on another LAN device, point `studymaths.intelligencesystems.org` to:

```text
http://192.168.20.3:8000
```

If it runs on the Fedora host itself, use `http://127.0.0.1:8000` instead. No Cloudflare tunnel or DNS mutation was completed by the agent.

The current LAN deployment uses `SESSION_COOKIE_SECURE=0` so login works over plain HTTP. After the public HTTPS tunnel is live, set `SESSION_COOKIE_SECURE=1` in `/opt/study-maths/.env` and run `sudo systemctl restart study-maths`.

## Artwork

The final SVG design brief is in `docs/ASSET_BRIEF.md`.
