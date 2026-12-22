# Deployment status

## Fedora application

- **URL:** http://192.168.20.3:8000/
- **Health:** http://192.168.20.3:8000/api/health returns `{"status":"ok","lessons":178,"database":"sqlite"}`.
- **Install location:** `/opt/study-maths`
- **Service:** `study-maths.service` is enabled and active under systemd.
- **Listener:** Gunicorn on `0.0.0.0:8000`.
- **Firewall:** rich rules allow TCP `8000` only from `192.168.20.0/24` and `192.168.86.0/24`.
- **Cockpit:** port `9090` was not changed.
- **Database:** `/opt/study-maths/server/data/study_maths.sqlite3`; temporary smoke-test accounts were removed.

## Public tunnel handoff

The site owner will create the Cloudflare tunnel and DNS record manually. Point `studymaths.intelligencesystems.org` to:

```text
http://192.168.20.3:8000
```

If the tunnel connector runs on the Fedora host itself, use `http://127.0.0.1:8000` instead. No Cloudflare tunnel or DNS mutation was completed by the agent.

The current LAN deployment uses `SESSION_COOKIE_SECURE=0` so login works over plain HTTP. After the public HTTPS tunnel is live, set `SESSION_COOKIE_SECURE=1` in `/opt/study-maths/.env` and run `sudo systemctl restart study-maths`.

## Verification

- Seven Flask/SQLite tests pass.
- Production frontend build passes.
- Browser smoke test passes against `http://192.168.20.3:8000`: account creation, lesson practice, 3/3 scoring, saved progress, PWA manifest, and 390px mobile layout.
- YouTube embedding is active. No copyrighted videos were downloaded; the optional Downey/PreMute pipeline and local range-streaming player are ready for authorized MP4 files.

## Artwork

The final SVG design brief is in `docs/ASSET_BRIEF.md`.
