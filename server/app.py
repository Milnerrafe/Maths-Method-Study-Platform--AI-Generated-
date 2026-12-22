from __future__ import annotations

import json
import os
import re
import sqlite3
from datetime import datetime, timezone
from functools import wraps
from pathlib import Path

from dotenv import load_dotenv
from flask import Flask, g, jsonify, request, send_file, send_from_directory, session
from werkzeug.security import check_password_hash, generate_password_hash

from .search import SemanticSearch

BASE_DIR = Path(__file__).resolve().parent
ROOT_DIR = BASE_DIR.parent
load_dotenv(ROOT_DIR / ".env")
CATALOG_PATH = BASE_DIR / "curriculum.json"

SCHEMA = """
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL,
    playback_rate REAL NOT NULL DEFAULT 1.0
);
CREATE TABLE IF NOT EXISTS lessons (
    code TEXT PRIMARY KEY,
    year INTEGER NOT NULL,
    unit INTEGER NOT NULL,
    topic TEXT NOT NULL,
    topic_title TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    position INTEGER NOT NULL UNIQUE,
    hours INTEGER NOT NULL,
    summary TEXT NOT NULL,
    video_json TEXT NOT NULL,
    interactive_json TEXT NOT NULL,
    worked_example_json TEXT NOT NULL,
    questions_json TEXT NOT NULL,
    explanation_json TEXT,
    animations_json TEXT,
    content_status TEXT,
    transcript_json TEXT,
    content_note TEXT
);
CREATE TABLE IF NOT EXISTS progress (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    lesson_code TEXT NOT NULL REFERENCES lessons(code) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'not_started',
    score INTEGER NOT NULL DEFAULT 0,
    total_questions INTEGER NOT NULL DEFAULT 0,
    last_position_seconds REAL NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL,
    completed_at TEXT,
    UNIQUE(user_id, lesson_code)
);
CREATE INDEX IF NOT EXISTS idx_progress_user ON progress(user_id, updated_at);
CREATE INDEX IF NOT EXISTS idx_lessons_unit ON lessons(unit, position);
"""


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def create_app(test_config: dict | None = None) -> Flask:
    app = Flask(__name__)
    app.config.from_mapping(
        SECRET_KEY=os.environ.get("SECRET_KEY", "local-development-only-change-me"),
        DATABASE=os.environ.get("DATABASE_PATH", str(BASE_DIR / "data" / "study_maths.sqlite3")),
        VIDEO_DIR=os.environ.get("VIDEO_DIR", str(BASE_DIR / "videos")),
        YOUTUBE_CHANNEL_ID=os.environ.get("YOUTUBE_CHANNEL_ID", "UCq0EGvLTyy-LLT1oUSO_0FQ"),
        DESMOS_API_KEY=os.environ.get("DESMOS_API_KEY", ""),
        SEARCH_ENABLED=os.environ.get("SEARCH_ENABLED", "1") == "1",
        SEARCH_INDEX_PATH=os.environ.get("SEARCH_INDEX_PATH", str(BASE_DIR / "search_index.json")),
        SEARCH_MODEL=os.environ.get("SEARCH_MODEL", "BAAI/bge-small-en-v1.5"),
        SEARCH_CACHE_DIR=os.environ.get("FASTEMBED_CACHE_PATH"),
        SESSION_COOKIE_HTTPONLY=True,
        SESSION_COOKIE_SAMESITE="Lax",
        SESSION_COOKIE_SECURE=os.environ.get("SESSION_COOKIE_SECURE", "0") == "1",
        MAX_CONTENT_LENGTH=2 * 1024 * 1024,
    )
    if test_config:
        app.config.update(test_config)

    Path(app.config["DATABASE"]).parent.mkdir(parents=True, exist_ok=True)
    Path(app.config["VIDEO_DIR"]).mkdir(parents=True, exist_ok=True)

    def get_db() -> sqlite3.Connection:
        if "db" not in g:
            g.db = sqlite3.connect(app.config["DATABASE"])
            g.db.row_factory = sqlite3.Row
            g.db.execute("PRAGMA foreign_keys = ON")
        return g.db

    @app.teardown_appcontext
    def close_db(_error=None):
        db = g.pop("db", None)
        if db is not None:
            db.close()

    def init_db() -> None:
        db = get_db()
        db.executescript(SCHEMA)
        user_columns = {row["name"] for row in db.execute("PRAGMA table_info(users)")}
        if "playback_rate" not in user_columns:
            db.execute("ALTER TABLE users ADD COLUMN playback_rate REAL NOT NULL DEFAULT 1.0")
        lesson_columns = {row["name"] for row in db.execute("PRAGMA table_info(lessons)")}
        for column in ("explanation_json", "animations_json", "content_status", "transcript_json", "content_note"):
            if column not in lesson_columns:
                db.execute(f"ALTER TABLE lessons ADD COLUMN {column} TEXT")
        catalog = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
        for lesson in catalog["lessons"]:
            db.execute(
                """
                INSERT INTO lessons (
                    code, year, unit, topic, topic_title, title, description, position, hours, summary,
                    video_json, interactive_json, worked_example_json, questions_json,
                    explanation_json, animations_json, content_status, transcript_json, content_note
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(code) DO UPDATE SET
                    year=excluded.year, unit=excluded.unit, topic=excluded.topic,
                    topic_title=excluded.topic_title, title=excluded.title,
                    description=excluded.description, position=excluded.position, hours=excluded.hours,
                    summary=excluded.summary, video_json=excluded.video_json,
                    interactive_json=excluded.interactive_json,
                    worked_example_json=excluded.worked_example_json, questions_json=excluded.questions_json,
                    explanation_json=excluded.explanation_json, animations_json=excluded.animations_json,
                    content_status=excluded.content_status, transcript_json=excluded.transcript_json,
                    content_note=excluded.content_note
                """,
                (
                    lesson["code"], lesson["year"], lesson["unit"], lesson["topic"], lesson["topicTitle"],
                    lesson["title"], lesson["description"], lesson["position"], lesson["hours"], lesson["summary"],
                    json.dumps(lesson["video"], ensure_ascii=False), json.dumps(lesson["interactive"], ensure_ascii=False),
                    json.dumps(lesson["workedExample"], ensure_ascii=False), json.dumps(lesson["questions"], ensure_ascii=False),
                    json.dumps(lesson.get("explanation", {}), ensure_ascii=False),
                    json.dumps(lesson.get("animations", []), ensure_ascii=False),
                    lesson.get("contentStatus"),
                    json.dumps(lesson.get("transcript", {}), ensure_ascii=False),
                    lesson.get("contentNote"),
                ),
            )
        db.commit()

    with app.app_context():
        init_db()

    semantic_search = SemanticSearch(
        app.config["SEARCH_INDEX_PATH"],
        model_name=app.config["SEARCH_MODEL"],
        cache_dir=app.config["SEARCH_CACHE_DIR"],
    ) if app.config["SEARCH_ENABLED"] else None

    def current_user():
        user_id = session.get("user_id")
        if not user_id:
            return None
        return get_db().execute("SELECT id, email, created_at, playback_rate FROM users WHERE id = ?", (user_id,)).fetchone()

    def user_payload(user):
        return {
            "id": user["id"], "email": user["email"], "createdAt": user["created_at"],
            "playbackRate": user["playback_rate"],
        }

    def login_required(view):
        @wraps(view)
        def wrapped(*args, **kwargs):
            if current_user() is None:
                return jsonify({"error": "Authentication required"}), 401
            return view(*args, **kwargs)
        return wrapped

    def lesson_from_row(row: sqlite3.Row, include_content: bool = False, progress_row=None) -> dict:
        item = {
            "code": row["code"], "year": row["year"], "unit": row["unit"], "topic": row["topic"],
            "topicTitle": row["topic_title"], "title": row["title"], "description": row["description"],
            "position": row["position"], "hours": row["hours"], "summary": row["summary"],
            "video": json.loads(row["video_json"]),
        }
        if include_content:
            item.update({
                "interactive": json.loads(row["interactive_json"]),
                "workedExample": json.loads(row["worked_example_json"]),
                "questions": json.loads(row["questions_json"]),
                "explanation": json.loads(row["explanation_json"] or "{}"),
                "animations": json.loads(row["animations_json"] or "[]"),
                "contentStatus": row["content_status"],
                "transcript": json.loads(row["transcript_json"] or "{}"),
                "contentNote": row["content_note"],
            })
        if progress_row is not None:
            item["progress"] = {
                "status": progress_row["status"], "score": progress_row["score"],
                "totalQuestions": progress_row["total_questions"],
                "lastPositionSeconds": progress_row["last_position_seconds"],
                "updatedAt": progress_row["updated_at"], "completedAt": progress_row["completed_at"],
            }
        else:
            item["progress"] = None
        return item

    def get_lesson_row(code: str) -> sqlite3.Row | None:
        return get_db().execute("SELECT * FROM lessons WHERE code = ?", (code,)).fetchone()

    def get_progress_row(user_id: int, code: str):
        return get_db().execute(
            "SELECT * FROM progress WHERE user_id = ? AND lesson_code = ?", (user_id, code)
        ).fetchone()

    def widget_context():
        user = current_user()
        db = get_db()
        total = db.execute("SELECT COUNT(*) FROM lessons").fetchone()[0]
        completed = 0
        if user:
            completed = db.execute(
                "SELECT COUNT(*) FROM progress WHERE user_id = ? AND status = 'completed'", (user["id"],)
            ).fetchone()[0]
        if user:
            completed_codes = {
                row["lesson_code"] for row in db.execute(
                    "SELECT lesson_code FROM progress WHERE user_id = ? AND status = 'completed'", (user["id"],)
                )
            }
        else:
            completed_codes = set()
        next_row = next(
            (row for row in db.execute("SELECT * FROM lessons ORDER BY position") if row["code"] not in completed_codes),
            None,
        )
        percent = round(completed / total * 100, 1) if total else 0
        return {
            "progressText": f"{completed}/{total} dot points complete" if user else f"{total} dot points to explore",
            "percentText": f"{percent}% complete" if user else "Start your study path",
            "continueText": f"Continue {next_row['code']}: {next_row['topic_title']}" if next_row else "Browse lessons",
            "continueCode": next_row["code"] if next_row else "",
        }

    def widget_response(data):
        response = jsonify(data)
        response.headers["Cache-Control"] = "no-store"
        return response

    @app.get("/api/widgets/progress")
    def progress_widget():
        return widget_response(widget_context())

    @app.get("/api/widgets/quick-actions")
    def quick_actions_widget():
        return widget_response(widget_context())

    @app.get("/api/desmos/config")
    def desmos_config():
        # Desmos calculator.js is a browser API; its key is intentionally
        # delivered at runtime from the server environment, never committed.
        return jsonify({
            "enabled": bool(app.config["DESMOS_API_KEY"]),
            "apiKey": app.config["DESMOS_API_KEY"],
        })

    @app.get("/api/health")
    def health():
        count = get_db().execute("SELECT COUNT(*) FROM lessons").fetchone()[0]
        return jsonify({"status": "ok", "lessons": count, "database": "sqlite"})

    @app.get("/api/search/status")
    def search_status():
        indexed = bool(semantic_search and semantic_search.index_path.is_file())
        return jsonify({
            "mode": "semantic" if indexed else "lexical",
            "indexed": indexed,
            "model": app.config["SEARCH_MODEL"] if indexed else None,
        })

    @app.post("/api/auth/register")
    def register():
        payload = request.get_json(silent=True) or {}
        email = str(payload.get("email", "")).strip().lower()
        password = str(payload.get("password", ""))
        if not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", email):
            return jsonify({"error": "Enter a valid email address"}), 400
        if len(password) < 8:
            return jsonify({"error": "Password must be at least 8 characters"}), 400
        db = get_db()
        if db.execute("SELECT 1 FROM users WHERE email = ?", (email,)).fetchone():
            return jsonify({"error": "An account with this email already exists"}), 409
        now = utc_now()
        cursor = db.execute(
            "INSERT INTO users (email, password_hash, created_at) VALUES (?, ?, ?)",
            (email, generate_password_hash(password), now),
        )
        db.commit()
        session.clear()
        session["user_id"] = cursor.lastrowid
        session.permanent = True
        return jsonify({"user": {"id": cursor.lastrowid, "email": email, "createdAt": now, "playbackRate": 1.0}}), 201

    @app.post("/api/auth/login")
    def login():
        payload = request.get_json(silent=True) or {}
        email = str(payload.get("email", "")).strip().lower()
        password = str(payload.get("password", ""))
        user = get_db().execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
        if user is None or not check_password_hash(user["password_hash"], password):
            return jsonify({"error": "Email or password is incorrect"}), 401
        session.clear()
        session["user_id"] = user["id"]
        session.permanent = True
        return jsonify({"user": user_payload(user)})

    @app.post("/api/auth/logout")
    def logout():
        session.clear()
        return jsonify({"ok": True})

    @app.get("/api/auth/me")
    def me():
        user = current_user()
        if user is None:
            return jsonify({"user": None})
        return jsonify({"user": user_payload(user)})

    @app.put("/api/account/playback-rate")
    @login_required
    def update_playback_rate():
        payload = request.get_json(silent=True) or {}
        try:
            rate = float(payload.get("playbackRate"))
        except (TypeError, ValueError):
            return jsonify({"error": "Playback rate must be a number from 0.1 to 3"}), 400
        if not 0.1 <= rate <= 3:
            return jsonify({"error": "Playback rate must be from 0.1 to 3"}), 400
        rate = round(rate, 1)
        db = get_db()
        user = current_user()
        db.execute("UPDATE users SET playback_rate = ? WHERE id = ?", (rate, user["id"]))
        db.commit()
        return jsonify({"playbackRate": rate})

    @app.get("/api/lessons")
    def lessons():
        user = current_user()
        clauses = []
        params = []
        query = request.args.get("q", "").strip()
        for argument, column in [("year", "year"), ("unit", "unit"), ("topic", "topic")]:
            value = request.args.get(argument)
            if value:
                clauses.append(f"{column} = ?")
                params.append(value)
        where = " WHERE " + " AND ".join(clauses) if clauses else ""
        rows = get_db().execute(f"SELECT * FROM lessons{where} ORDER BY position", params).fetchall()

        scored_rows = None
        search_mode = "lexical"
        if query and semantic_search:
            ranked = semantic_search.rank(query, rows)
            if ranked is not None:
                scored_rows = [item for item in ranked if item[1] >= 0.5][:20]
                if not scored_rows:
                    scored_rows = ranked[:10]
                search_mode = "semantic"
        if query and scored_rows is None:
            term = query.casefold()
            rows = [
                row for row in rows
                if term in " ".join(str(row[key]) for key in (
                    "code", "title", "description", "topic_title", "summary"
                )).casefold()
            ]
            scored_rows = [(row, None) for row in rows]
        elif scored_rows is None:
            scored_rows = [(row, None) for row in rows]

        progress_rows = {}
        if user:
            progress_rows = {
                row["lesson_code"]: row
                for row in get_db().execute("SELECT * FROM progress WHERE user_id = ?", (user["id"],)).fetchall()
            }
        items = []
        for row, score in scored_rows:
            item = lesson_from_row(row, progress_row=progress_rows.get(row["code"]))
            if score is not None:
                item["searchScore"] = round(score, 4)
            items.append(item)
        return jsonify({"lessons": items, "total": len(items), "searchMode": search_mode})

    @app.get("/api/lessons/<code>")
    def lesson_detail(code: str):
        row = get_lesson_row(code)
        if row is None:
            return jsonify({"error": "Lesson not found"}), 404
        user = current_user()
        progress_row = get_progress_row(user["id"], code) if user else None
        return jsonify({"lesson": lesson_from_row(row, include_content=True, progress_row=progress_row)})

    @app.get("/api/progress")
    @login_required
    def progress_list():
        user = current_user()
        rows = get_db().execute(
            "SELECT * FROM progress WHERE user_id = ? ORDER BY updated_at DESC", (user["id"],)
        ).fetchall()
        return jsonify({"progress": [{
            "lessonCode": row["lesson_code"], "status": row["status"], "score": row["score"],
            "totalQuestions": row["total_questions"], "lastPositionSeconds": row["last_position_seconds"],
            "updatedAt": row["updated_at"], "completedAt": row["completed_at"],
        } for row in rows]})

    @app.put("/api/progress/<code>")
    @login_required
    def update_progress(code: str):
        if get_lesson_row(code) is None:
            return jsonify({"error": "Lesson not found"}), 404
        payload = request.get_json(silent=True) or {}
        user = current_user()
        allowed_statuses = {"not_started", "in_progress", "completed"}
        status = payload.get("status", "in_progress")
        if status not in allowed_statuses:
            return jsonify({"error": "Invalid progress status"}), 400
        score = max(0, int(payload.get("score", 0) or 0))
        total_questions = max(0, int(payload.get("totalQuestions", 0) or 0))
        last_position = max(0.0, float(payload.get("lastPositionSeconds", 0) or 0))
        now = utc_now()
        completed_at = now if status == "completed" else None
        db = get_db()
        db.execute(
            """
            INSERT INTO progress (user_id, lesson_code, status, score, total_questions, last_position_seconds, updated_at, completed_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(user_id, lesson_code) DO UPDATE SET
                status=excluded.status, score=excluded.score, total_questions=excluded.total_questions,
                last_position_seconds=excluded.last_position_seconds, updated_at=excluded.updated_at,
                completed_at=excluded.completed_at
            """,
            (user["id"], code, status, score, total_questions, last_position, now, completed_at),
        )
        db.commit()
        row = get_progress_row(user["id"], code)
        return jsonify({"progress": {
            "lessonCode": code, "status": row["status"], "score": row["score"],
            "totalQuestions": row["total_questions"], "lastPositionSeconds": row["last_position_seconds"],
            "updatedAt": row["updated_at"], "completedAt": row["completed_at"],
        }})

    @app.get("/api/continue")
    def continue_learning():
        user = current_user()
        completed = set()
        if user:
            completed = {
                row["lesson_code"] for row in get_db().execute(
                    "SELECT lesson_code FROM progress WHERE user_id = ? AND status = 'completed'", (user["id"],)
                ).fetchall()
            }
        row = get_db().execute("SELECT * FROM lessons ORDER BY position").fetchall()
        next_row = next((item for item in row if item["code"] not in completed), row[-1] if row else None)
        if user:
            latest = get_db().execute(
                """
                SELECT p.lesson_code, p.status, l.position
                FROM progress p JOIN lessons l ON l.code = p.lesson_code
                WHERE p.user_id = ? ORDER BY p.updated_at DESC LIMIT 1
                """,
                (user["id"],),
            ).fetchone()
            if latest and latest["status"] == "in_progress":
                next_row = get_lesson_row(latest["lesson_code"])
            elif latest and latest["status"] == "completed":
                next_row = next(
                    (item for item in row if item["position"] > latest["position"] and item["code"] not in completed),
                    next_row,
                )
        if next_row is None:
            return jsonify({"lesson": None})
        progress_row = get_progress_row(user["id"], next_row["code"]) if user else None
        return jsonify({"lesson": lesson_from_row(next_row, progress_row=progress_row)})

    @app.get("/api/stats")
    @login_required
    def stats():
        user = current_user()
        total = get_db().execute("SELECT COUNT(*) FROM lessons").fetchone()[0]
        rows = get_db().execute("SELECT status, COUNT(*) AS count FROM progress WHERE user_id = ? GROUP BY status", (user["id"],)).fetchall()
        counts = {row["status"]: row["count"] for row in rows}
        completed = counts.get("completed", 0)
        return jsonify({"total": total, "completed": completed, "inProgress": counts.get("in_progress", 0), "percent": round(completed / total * 100, 1) if total else 0})

    def local_video(code: str) -> Path | None:
        row = get_lesson_row(code)
        if row is None:
            return None
        video = json.loads(row["video_json"])
        relative = video.get("localPath")
        if not relative:
            return None
        video_dir = Path(app.config["VIDEO_DIR"]).resolve()
        candidate = (video_dir / relative).resolve()
        try:
            candidate.relative_to(video_dir)
        except ValueError:
            return None
        return candidate if candidate.is_file() else None

    @app.get("/api/lessons/<code>/video")
    def video_source(code: str):
        row = get_lesson_row(code)
        if row is None:
            return jsonify({"error": "Lesson not found"}), 404
        video = json.loads(row["video_json"])
        path = local_video(code)
        if path is not None:
            return jsonify({"mode": "local", "streamUrl": f"/api/videos/{code}/stream", "title": video.get("title")})
        return jsonify({"mode": "youtube", "embedUrl": video.get("embedUrl"), "watchUrl": video.get("watchUrl"), "title": video.get("title")})

    @app.get("/api/videos/<code>/stream")
    def stream_video(code: str):
        path = local_video(code)
        if path is None:
            return jsonify({"error": "Local video is not available"}), 404
        mimetype = "video/mp4" if path.suffix.lower() == ".mp4" else None
        return send_file(path, mimetype=mimetype, conditional=True, as_attachment=False)

    @app.get("/")
    def index():
        return send_from_directory(ROOT_DIR / "frontend" / "dist", "index.html")

    @app.get("/<path:path>")
    def spa(path: str):
        if path.startswith("api/"):
            return jsonify({"error": "Not found"}), 404
        static_root = ROOT_DIR / "frontend" / "dist"
        requested = static_root / path
        if requested.is_file():
            return send_from_directory(static_root, path)
        static_prefixes = ("assets/", "icons/", "images/")
        static_extensions = {".js", ".css", ".png", ".jpg", ".jpeg", ".svg", ".webp", ".ico", ".woff", ".woff2", ".webmanifest"}
        if path.startswith(static_prefixes) or Path(path).suffix.lower() in static_extensions:
            return jsonify({"error": "Static file not found"}), 404
        return send_from_directory(static_root, "index.html")

    @app.errorhandler(404)
    def not_found(_error):
        if request.path.startswith("/api/"):
            return jsonify({"error": "Not found"}), 404
        return send_from_directory(ROOT_DIR / "frontend" / "dist", "index.html"), 404

    return app


app = create_app()


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", "5055")), debug=os.environ.get("FLASK_DEBUG", "0") == "1")
