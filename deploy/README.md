# Deployment notes

## Application service

The intended layout is `/opt/study-maths`, with the Flask app bound to `0.0.0.0:8000` for LAN/tunnel access. Firewall access is restricted to the known LAN subnets `192.168.20.0/24` and `192.168.86.0/24`; Cockpit on port `9090` is unchanged. SQLite and local videos remain on the Fedora host. Copy the project there, create a virtual environment, install `server/requirements.txt`, build `frontend/dist`, and create `/opt/study-maths/.env` from `.env.example` with a strong random `SECRET_KEY` and:

```dotenv
SESSION_COOKIE_SECURE=0
DATABASE_PATH=/opt/study-maths/server/data/study_maths.sqlite3
VIDEO_DIR=/opt/study-maths/server/videos
```

Install `deploy/study-maths.service` as `/etc/systemd/system/study-maths.service`, then run:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now study-maths
sudo systemctl status study-maths
curl http://127.0.0.1:8000/api/health
```

The unit runs one Gunicorn worker with four threads, which avoids SQLite initialization races and is sufficient for this small application. Leave `SESSION_COOKIE_SECURE=0` for the LAN HTTP preview; set it to `1` and restart the service when the public HTTPS tunnel is live.

## Public hostname and tunnel

Use only `studymaths.intelligencesystems.org` for this project. If the tunnel connector is on another LAN device, point that hostname to `http://192.168.20.3:8000`; if it runs on the Fedora host itself, use `http://127.0.0.1:8000`. `cloudflared-example.yml` shows the LAN form. Alternatively, use the supplied nginx example on the host. Do not replace the Cockpit listener or add unrelated routes.

The expected DNS record is a proxied CNAME:

```text
studymaths.intelligencesystems.org -> <TUNNEL_ID>.cfargotunnel.com
```

The tunnel and DNS record will be configured manually by the site owner after deployment. Cloudflare tunnel creation was rejected by the API, so no tunnel or DNS mutation was completed. The app service itself is deployed independently over SSH.

## Verification after deployment

```bash
curl https://studymaths.intelligencesystems.org/api/health
curl -I https://studymaths.intelligencesystems.org/
```

Then run the browser smoke test with `BASE_URL=https://studymaths.intelligencesystems.org` if Chrome can reach the public URL. Check registration, progress persistence after reload, mobile layout, PWA installability, and YouTube fallback.
