"""Wellbeing services: owned records, explicit preferences, and traceable summaries."""
from collections import Counter
from datetime import date, datetime, timedelta, timezone
import hashlib
import hmac
import json
import re
import secrets
import sqlite3
import threading
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from fastapi import HTTPException, Request, Response
from pydantic import BaseModel, Field, field_validator

CATALOG = [
    {"id": "breathe", "title": "One minute of breathing", "minutes": 1, "kind": "calm", "steps": ["Sit comfortably.", "Breathe in gently for 4 seconds and out for 6.", "Repeat comfortably; return to normal breathing if you feel dizzy."]},
    {"id": "ground", "title": "Notice the room", "minutes": 2, "kind": "calm", "steps": ["Notice five things you can see.", "Notice four things you can feel and three you can hear.", "Choose one detail to focus on for a moment."]},
    {"id": "stretch", "title": "Release a little tension", "minutes": 2, "kind": "action", "steps": ["Lower your shoulders.", "Gently stretch your hands and change position.", "Stop any movement that feels uncomfortable."]},
    {"id": "connect", "title": "A small connection", "minutes": 3, "kind": "action", "steps": ["Think of someone you trust.", "Draft a simple message, such as: 'Do you have a moment to talk?'.", "You choose whether to send it. Buddy never sends it for you."]},
    {"id": "write", "title": "An unfiltered minute", "minutes": 2, "kind": "reflect", "steps": ["Name the feeling that comes closest.", "Write what has been taking up space in your mind.", "Finish with one thing you need today."]},
    {"id": "pause", "title": "A pause between tasks", "minutes": 1, "kind": "action", "steps": ["Put down your current task for a moment.", "Take a sip of water if you would like.", "Choose one small next step instead of the whole task."]},
]
CATALOG_IDS = {x["id"] for x in CATALOG}
DEFAULTS = {"timezone": "Asia/Kolkata", "reminders_enabled": False, "reminder_time": "19:00", "quiet_start": "22:00", "quiet_end": "08:00", "paused_until": None, "weekly_enabled": False, "weekly_day": 6, "weekly_time": "18:00", "retention_days": 0, "allow_history_guidance": False}
OWNED_TABLES = ("entries", "preferences", "toolkit", "activity_feedback", "plans", "notifications", "weekly_reports")


def now_iso():
    return datetime.now(timezone.utc).isoformat()


def ensure_schema(db):
    columns = {r[1] for r in db.execute("PRAGMA table_info(entries)")}
    for name, spec in {"tags": "TEXT NOT NULL DEFAULT '[]'", "sleep_hours": "REAL", "stress": "INTEGER", "context_answers": "TEXT NOT NULL DEFAULT '{}'", "updated_at": "TEXT"}.items():
        if name not in columns:
            db.execute(f"ALTER TABLE entries ADD COLUMN {name} {spec}")
    for sql in [
        "CREATE INDEX IF NOT EXISTS entries_owner_date ON entries(owner,created_at)",
        "CREATE TABLE IF NOT EXISTS accounts (owner TEXT PRIMARY KEY, username TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL, created_at TEXT NOT NULL)",
        "CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, owner TEXT NOT NULL, expires_at TEXT NOT NULL)",
        "CREATE TABLE IF NOT EXISTS login_attempts (key TEXT PRIMARY KEY, failures INTEGER NOT NULL, expires_at TEXT NOT NULL)",
        "CREATE TABLE IF NOT EXISTS preferences (owner TEXT PRIMARY KEY, settings TEXT NOT NULL)",
        "CREATE TABLE IF NOT EXISTS toolkit (owner TEXT NOT NULL, activity_id TEXT NOT NULL, PRIMARY KEY(owner,activity_id))",
        "CREATE TABLE IF NOT EXISTS activity_feedback (id INTEGER PRIMARY KEY, owner TEXT NOT NULL, activity_id TEXT NOT NULL, rating INTEGER NOT NULL, note TEXT NOT NULL, created_at TEXT NOT NULL)",
        "CREATE TABLE IF NOT EXISTS plans (id INTEGER PRIMARY KEY, owner TEXT NOT NULL, title TEXT NOT NULL, steps TEXT NOT NULL, completed TEXT NOT NULL, created_at TEXT NOT NULL)",
        "CREATE TABLE IF NOT EXISTS notifications (id INTEGER PRIMARY KEY, owner TEXT NOT NULL, kind TEXT NOT NULL, title TEXT NOT NULL, event_key TEXT NOT NULL UNIQUE, created_at TEXT NOT NULL, read INTEGER NOT NULL DEFAULT 0)",
        "CREATE TABLE IF NOT EXISTS weekly_reports (id INTEGER PRIMARY KEY, owner TEXT NOT NULL, period TEXT NOT NULL, report TEXT NOT NULL, created_at TEXT NOT NULL, UNIQUE(owner,period))",
    ]:
        db.execute(sql)


def preferences(db, owner):
    row = db.execute("SELECT settings FROM preferences WHERE owner=?", (owner,)).fetchone()
    return {**DEFAULTS, **(json.loads(row[0]) if row else {})}


def session_owner(db, token):
    if not token or len(token) != 64:
        return None
    digest = hashlib.sha256(token.encode()).hexdigest()
    row = db.execute("SELECT owner FROM sessions WHERE token_hash=? AND expires_at>?", (digest, now_iso())).fetchone()
    return row[0] if row else None


def serialize_entry(row):
    return {k: json.loads(row[k]) if k in {"habits", "tags", "context_answers"} else row[k] for k in row.keys() if k != "owner"}


def owned_entries(db, owner, start=None, end=None):
    rows = db.execute("SELECT * FROM entries WHERE owner=? ORDER BY created_at DESC,id DESC", (owner,)).fetchall()
    return [serialize_entry(r) for r in rows if (not start or datetime.fromisoformat(r["created_at"]) >= start) and (not end or datetime.fromisoformat(r["created_at"]) < end)]


def parse_range(start, end, zone):
    try:
        a = datetime.combine(date.fromisoformat(start), datetime.min.time(), tzinfo=zone) if start else None
        b = datetime.combine(date.fromisoformat(end) + timedelta(days=1), datetime.min.time(), tzinfo=zone) if end else None
    except (ValueError, OverflowError):
        raise HTTPException(422, "Use valid dates in YYYY-MM-DD format.")
    if a and b and a >= b:
        raise HTTPException(422, "The start date must be on or before the end date.")
    return a, b


def make_summary(records, feedback=()):
    counts = Counter(r["mood"] for r in records)
    tags = Counter(t for r in records for t in set(r["tags"]))
    associations = []
    for tag, count in tags.most_common():
        associated = [r for r in records if tag in r["tags"]]
        associations.append({"tag": tag, "checkins": count, "moods": dict(Counter(r["mood"] for r in associated)), "source_ids": [r["id"] for r in associated]})
    helpful = Counter(r["activity_id"] for r in feedback if r["rating"] >= 4)
    return {"generated_at": now_iso(), "entry_count": len(records), "mood_counts": dict(counts), "average_energy": round(sum(r["energy"] for r in records)/len(records), 1) if records else None, "average_sleep": round(sum(r["sleep_hours"] for r in records if r["sleep_hours"] is not None)/sum(r["sleep_hours"] is not None for r in records), 1) if any(r["sleep_hours"] is not None for r in records) else None, "contexts": associations, "helpful_activities": [{"activity_id": k, "helpful_ratings": v} for k,v in helpful.most_common()], "source_ids": [r["id"] for r in records], "method": "Counts and averages of your saved check-ins and activity feedback. Associations are not causes or a diagnosis."}


class Settings(BaseModel):
    timezone: str = "Asia/Kolkata"
    reminders_enabled: bool = False
    reminder_time: str = "19:00"
    quiet_start: str = "22:00"
    quiet_end: str = "08:00"
    paused_until: str | None = None
    weekly_enabled: bool = False
    weekly_day: int = Field(default=6, ge=0, le=6)
    weekly_time: str = "18:00"
    retention_days: int = 0
    allow_history_guidance: bool = False

    @field_validator("timezone")
    @classmethod
    def valid_zone(cls, value):
        try:
            ZoneInfo(value)
        except (ZoneInfoNotFoundError, ValueError):
            raise ValueError("Choose a valid IANA timezone, such as Asia/Kolkata.")
        return value

    @field_validator("reminder_time", "quiet_start", "quiet_end", "weekly_time")
    @classmethod
    def valid_time(cls, value):
        if not re.fullmatch(r"(?:[01]\d|2[0-3]):[0-5]\d", value):
            raise ValueError("Use a 24-hour time, HH:MM.")
        return value

    @field_validator("retention_days")
    @classmethod
    def valid_retention(cls, value):
        if value not in {0, 30, 90, 365}:
            raise ValueError("Retention must be 0, 30, 90, or 365 days.")
        return value

    @field_validator("paused_until")
    @classmethod
    def valid_pause(cls, value):
        if value:
            date.fromisoformat(value)
        return value


class Credentials(BaseModel):
    username: str = Field(min_length=3, max_length=40, pattern=r"^[a-zA-Z0-9_.-]+$")
    password: str = Field(min_length=10, max_length=128)


class Feedback(BaseModel):
    activity_id: str
    rating: int = Field(ge=1, le=5)
    note: str = Field(default="", max_length=500)


class PlanInput(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    steps: list[str] = Field(min_length=1, max_length=5)

    @field_validator("steps")
    @classmethod
    def valid_steps(cls, value):
        if any(not x.strip() or len(x) > 300 for x in value):
            raise ValueError("Use 1 to 5 short, nonempty steps.")
        return [x.strip() for x in value]


class PlanProgress(BaseModel):
    completed: list[int] = Field(default_factory=list, max_length=5)


class GuideInput(BaseModel):
    mode: str
    text: str = Field(default="", max_length=5000)
    use_history: bool = False


class DeleteData(BaseModel):
    confirmation: str
    password: str = Field(default="", max_length=128)


def password_hash(password, salt=None):
    salt = salt or secrets.token_hex(16)
    digest = hashlib.scrypt(password.encode(), salt=bytes.fromhex(salt), n=16384, r=8, p=1).hex()
    return f"{salt}:{digest}"


def verify_password(password, stored):
    return hmac.compare_digest(password_hash(password, stored.split(":")[0]), stored)


def create_session(db, owner, response, secure):
    token = secrets.token_hex(32)
    db.execute("INSERT INTO sessions VALUES (?,?,?)", (hashlib.sha256(token.encode()).hexdigest(), owner, (datetime.now(timezone.utc)+timedelta(days=30)).isoformat()))
    response.set_cookie("buddy_auth", token, httponly=True, secure=secure, samesite="strict", max_age=2592000)


def quiet_time(local, prefs):
    time = local.strftime("%H:%M")
    start, end = prefs["quiet_start"], prefs["quiet_end"]
    return start <= time < end if start < end else time >= start or time < end if start != end else False


def due_slot(local, clock, prefs, weekday=None):
    """Find a due slot, moving reminders in quiet hours to the next quiet end."""
    for offset in (0, 1):
        day = local.date()-timedelta(days=offset)
        if weekday is not None and day.weekday()!=weekday:
            continue
        hour, minute = map(int,clock.split(':'))
        scheduled = datetime.combine(day,datetime.min.time(),tzinfo=local.tzinfo).replace(hour=hour,minute=minute)
        if quiet_time(scheduled,prefs):
            if prefs['quiet_start']>prefs['quiet_end'] and clock>=prefs['quiet_start']:
                scheduled += timedelta(days=1)
            hour,minute = map(int,prefs['quiet_end'].split(':'))
            scheduled = scheduled.replace(hour=hour,minute=minute)
        if scheduled<=local and local-scheduled<timedelta(days=1):
            return day
    return None


def scheduler_tick(connect, now=None):
    now = now or datetime.now(timezone.utc)
    with connect() as db:
        db.execute("DELETE FROM sessions WHERE expires_at<=?", (now.isoformat(),))
        db.execute("DELETE FROM login_attempts WHERE expires_at<=?", (now.isoformat(),))
        for row in db.execute("SELECT owner,settings FROM preferences").fetchall():
            owner, prefs = row["owner"], {**DEFAULTS, **json.loads(row["settings"])}
            local = now.astimezone(ZoneInfo(prefs["timezone"]))
            day, time = local.date().isoformat(), local.strftime("%H:%M")
            if prefs["retention_days"]:
                cutoff = (now-timedelta(days=prefs["retention_days"])).isoformat()
                removed = 0
                for table in ("entries", "activity_feedback", "plans", "notifications", "weekly_reports"):
                    removed += db.execute(f"DELETE FROM {table} WHERE owner=? AND created_at<?", (owner, cutoff)).rowcount
                # Cached reports can contain references to older entries; invalidate them.
                if removed:
                    db.execute("DELETE FROM weekly_reports WHERE owner=?", (owner,))
            paused = bool(prefs["paused_until"] and day <= prefs["paused_until"])
            if paused or quiet_time(local, prefs):
                continue
            daily_slot = due_slot(local,prefs["reminder_time"],prefs)
            weekly_slot = due_slot(local,prefs["weekly_time"],prefs,prefs["weekly_day"])
            if prefs["reminders_enabled"] and daily_slot:
                has_today = any(datetime.fromisoformat(r["created_at"]).astimezone(local.tzinfo).date() == local.date() for r in db.execute("SELECT created_at FROM entries WHERE owner=? AND created_at>=?", (owner, (now-timedelta(days=2)).isoformat())))
                if not has_today:
                    db.execute("INSERT OR IGNORE INTO notifications(owner,kind,title,event_key,created_at) VALUES (?,?,?,?,?)", (owner, "checkin", "A moment for you, if you want one. Your check-in is ready.", f"{owner}:checkin:{daily_slot.isoformat()}", now.isoformat()))
            if prefs["weekly_enabled"] and weekly_slot:
                period = f"{weekly_slot.isocalendar().year}-W{weekly_slot.isocalendar().week:02}"
                exists = db.execute("SELECT 1 FROM weekly_reports WHERE owner=? AND period=?", (owner, period)).fetchone()
                if not exists:
                    records = owned_entries(db, owner, now-timedelta(days=7), now+timedelta(seconds=1))
                    feedback = db.execute("SELECT * FROM activity_feedback WHERE owner=? AND created_at>=?", (owner, (now-timedelta(days=7)).isoformat())).fetchall()
                    db.execute("INSERT INTO weekly_reports(owner,period,report,created_at) VALUES (?,?,?,?)", (owner, period, json.dumps(make_summary(records, feedback)), now.isoformat()))
                    db.execute("INSERT OR IGNORE INTO notifications(owner,kind,title,event_key,created_at) VALUES (?,?,?,?,?)", (owner, "weekly", "Your weekly reflection is ready to explore.", f"{owner}:weekly:{period}", now.isoformat()))


def install(app, connect, check_origin):
    def owner(request):
        return request.state.owner

    @app.get("/api/account")
    def account(request: Request):
        with connect() as db:
            row = db.execute("SELECT username FROM accounts WHERE owner=?", (owner(request),)).fetchone()
        return {"authenticated": bool(row), "username": row[0] if row else None}

    @app.post("/api/account/register", status_code=201)
    def register(body: Credentials, request: Request, response: Response):
        check_origin(request)
        with connect() as db:
            if db.execute("SELECT 1 FROM accounts WHERE owner=?", (owner(request),)).fetchone():
                raise HTTPException(409, "Sign out before creating another account.")
            new_owner = secrets.token_hex(32)
            try:
                db.execute("INSERT INTO accounts VALUES (?,?,?,?)", (new_owner, body.username.lower(), password_hash(body.password), now_iso()))
            except sqlite3.IntegrityError:
                raise HTTPException(409, "That username is unavailable.")
            # Creating an account keeps the current browser's guest records.
            for table in OWNED_TABLES:
                db.execute(f"UPDATE {table} SET owner=? WHERE owner=?", (new_owner, owner(request)))
            create_session(db, new_owner, response, request.url.scheme == "https")
        return {"username": body.username.lower(), "authenticated": True}

    @app.post("/api/account/login")
    def login(body: Credentials, request: Request, response: Response):
        check_origin(request)
        key = body.username.lower()
        with connect() as db:
            attempt = db.execute("SELECT * FROM login_attempts WHERE key=? AND expires_at>?", (key, now_iso())).fetchone()
            if attempt and attempt["failures"] >= 8:
                raise HTTPException(429, "Too many attempts. Try again in 15 minutes.")
            row = db.execute("SELECT * FROM accounts WHERE username=?", (key,)).fetchone()
            valid = verify_password(body.password, row["password_hash"]) if row else verify_password(body.password, password_hash("dummy-password-for-timing")) and False
            if not valid:
                db.execute("INSERT INTO login_attempts VALUES (?,?,?) ON CONFLICT(key) DO UPDATE SET failures=failures+1,expires_at=excluded.expires_at", (key, 1, (datetime.now(timezone.utc)+timedelta(minutes=15)).isoformat()))
                # Commit the counter before raising the HTTP error.
                db.commit()
                raise HTTPException(401, "Username or password is incorrect.")
            db.execute("DELETE FROM login_attempts WHERE key=?", (key,))
            create_session(db, row["owner"], response, request.url.scheme == "https")
        return {"authenticated": True, "username": key}

    @app.post("/api/account/logout")
    def logout(request: Request, response: Response):
        check_origin(request)
        with connect() as db:
            token = request.cookies.get("buddy_auth", "")
            db.execute("DELETE FROM sessions WHERE token_hash=?", (hashlib.sha256(token.encode()).hexdigest(),))
        response.delete_cookie("buddy_auth")
        response.delete_cookie("buddy_session")
        return {"signed_out": True}

    @app.get("/api/preferences")
    def get_preferences(request: Request):
        with connect() as db:
            return preferences(db, owner(request))

    @app.put("/api/preferences")
    def put_preferences(body: Settings, request: Request):
        check_origin(request)
        with connect() as db:
            db.execute("INSERT INTO preferences VALUES (?,?) ON CONFLICT(owner) DO UPDATE SET settings=excluded.settings", (owner(request), body.model_dump_json()))
        scheduler_tick(connect)
        return body.model_dump()

    @app.get("/api/checkin/questions")
    def questions(mood: str = "okay", energy: int = 3, tags: str = ""):
        questions = [{"id":"need", "label":"What would feel helpful today?", "options":["Rest", "Connection", "Space to think", "One small action"]}]
        if mood in {"low", "rough"} or energy <= 2:
            questions.append({"id":"support", "label":"Would you like to make room for support?", "options":["Talk to someone", "Take a quiet pause", "Write it out", "Not right now"]})
        if any(x in tags.lower() for x in ["exam", "work", "study"]):
            questions.append({"id":"workload", "label":"What feels most manageable next?", "options":["Break a task down", "Take a break", "Ask for help", "Leave it for now"]})
        if mood in {"great", "good"}:
            questions.append({"id":"helped", "label":"What would you like to remember about today?", "options":["A person", "An activity", "A small win", "An ordinary moment"]})
        return {"questions": questions}

    @app.get("/api/toolkit")
    def toolkit(request: Request):
        with connect() as db:
            saved = {r[0] for r in db.execute("SELECT activity_id FROM toolkit WHERE owner=?", (owner(request),))}
            ratings = {r["activity_id"]: r for r in db.execute("SELECT activity_id,AVG(rating) AS average,COUNT(*) AS count FROM activity_feedback WHERE owner=? GROUP BY activity_id", (owner(request),))}
        items = [{**a, "saved": a["id"] in saved, "average_rating": round(ratings[a["id"]]["average"], 1) if a["id"] in ratings else None, "rating_count": ratings[a["id"]]["count"] if a["id"] in ratings else 0} for a in CATALOG]
        return sorted(items, key=lambda a: (a["average_rating"] or 0, a["saved"]), reverse=True)

    @app.put("/api/toolkit/{activity_id}")
    def save_tool(activity_id: str, request: Request):
        check_origin(request)
        if activity_id not in CATALOG_IDS:
            raise HTTPException(404, "Activity not found.")
        with connect() as db:
            db.execute("INSERT OR IGNORE INTO toolkit VALUES (?,?)", (owner(request), activity_id))
        return {"saved": True}

    @app.delete("/api/toolkit/{activity_id}")
    def remove_tool(activity_id: str, request: Request):
        check_origin(request)
        with connect() as db:
            db.execute("DELETE FROM toolkit WHERE owner=? AND activity_id=?", (owner(request), activity_id))
        return {"saved": False}

    @app.post("/api/activities/feedback", status_code=201)
    def feedback(body: Feedback, request: Request):
        check_origin(request)
        if body.activity_id not in CATALOG_IDS:
            raise HTTPException(422, "Choose a listed activity.")
        with connect() as db:
            cursor = db.execute("INSERT INTO activity_feedback(owner,activity_id,rating,note,created_at) VALUES (?,?,?,?,?)", (owner(request), body.activity_id, body.rating, body.note.strip(), now_iso()))
        return {"id": cursor.lastrowid, "saved": True}

    @app.get("/api/reflections")
    def reflection(request: Request, start: str = "", end: str = ""):
        with connect() as db:
            zone = ZoneInfo(preferences(db, owner(request))["timezone"])
            a, b = parse_range(start, end, zone)
            if not start and not end:
                a = datetime.now(timezone.utc)-timedelta(days=7)
            records = owned_entries(db, owner(request), a, b)
            feedback = [r for r in db.execute("SELECT * FROM activity_feedback WHERE owner=?", (owner(request),)) if (not a or datetime.fromisoformat(r["created_at"])>=a) and (not b or datetime.fromisoformat(r["created_at"])<b)]
            return make_summary(records, feedback)

    @app.get("/api/reflections/archive")
    def reflection_archive(request: Request):
        with connect() as db:
            return [{"id":r["id"], "period":r["period"], "report":json.loads(r["report"])} for r in db.execute("SELECT * FROM weekly_reports WHERE owner=? ORDER BY id DESC", (owner(request),))]

    @app.get("/api/conversation-summary")
    def conversation_summary(request: Request, start: str = "", end: str = ""):
        with connect() as db:
            zone = ZoneInfo(preferences(db, owner(request))["timezone"])
            a, b = parse_range(start, end, zone)
            if not start and not end:
                a = datetime.now(timezone.utc)-timedelta(days=7)
            records = owned_entries(db, owner(request), a, b)
        summary = make_summary(records)
        period = f"{start or 'first entry'} to {end or 'today'}" if start or end else "Last seven days"
        lines = ["My reflection notes", f"Period: {period}", "", f"Check-ins: {len(records)}", "Feelings I recorded: " + (", ".join(f"{k}: {v}" for k,v in summary["mood_counts"].items()) or "None yet"), "Contexts I tagged: " + (", ".join(x["tag"] for x in summary["contexts"]) or "None"), "", "Things I want to discuss:", "- ", "", "These are my self-reported notes, not a clinical assessment.", "Source check-in IDs: " + ", ".join(str(r["id"]) for r in records)]
        return {"text": "\n".join(lines), "source_ids": summary["source_ids"]}

    @app.post("/api/guide")
    def guide(body: GuideInput, request: Request):
        check_origin(request)
        if body.mode not in {"vent", "calm", "reflect", "plan"}:
            raise HTTPException(422, "Choose vent, calm, reflect, or plan.")
        sources = []
        context = None
        if body.use_history:
            with connect() as db:
                if not preferences(db, owner(request))["allow_history_guidance"]:
                    raise HTTPException(403, "Enable history use in Privacy before including past check-ins.")
                recent = owned_entries(db, owner(request), datetime.now(timezone.utc)-timedelta(days=7))
                sources = [r["id"] for r in recent]
                context = make_summary(recent)
        prompts = {"vent":["What happened, in your own words?", "Which part is taking up the most space?", "Would you prefer to be heard, have company, or explore a next step?"], "calm":["Notice where your feet meet the floor.", "Let your next breath be comfortable and unforced.", "Would you like to try one of your saved calming activities?"], "reflect":["What feeling comes closest to this experience?", "What mattered to you in that moment?", "What do you need, and what could you ask for?"], "plan":["Name just one task or concern.", "What is the smallest part you could do in five minutes?", "Choose when to try it, with permission to adjust."]}
        return {"mode":body.mode, "prompts":prompts[body.mode], "suggested_steps": ["Write down the one thing taking up space.", "Choose a small part to try for five minutes.", "Pause and decide whether to continue."] if body.mode=="plan" else [], "source_ids":sources, "context":context, "method":"Structured prompts, not an AI therapist. This text is not stored; saved action plans are stored only when you choose Save."}

    @app.get("/api/plans")
    def plans(request: Request):
        with connect() as db:
            return [{"id":r["id"], "title":r["title"], "steps":json.loads(r["steps"]), "completed":json.loads(r["completed"]), "created_at":r["created_at"]} for r in db.execute("SELECT * FROM plans WHERE owner=? ORDER BY id DESC", (owner(request),))]

    @app.post("/api/plans", status_code=201)
    def add_plan(body: PlanInput, request: Request):
        check_origin(request)
        if not body.title.strip():
            raise HTTPException(422, "Give this plan a short title.")
        with connect() as db:
            cursor = db.execute("INSERT INTO plans(owner,title,steps,completed,created_at) VALUES (?,?,?,?,?)", (owner(request), body.title.strip(), json.dumps(body.steps), "[]", now_iso()))
        return {"id":cursor.lastrowid}

    @app.patch("/api/plans/{plan_id}")
    def update_plan(plan_id: int, body: PlanProgress, request: Request):
        check_origin(request)
        with connect() as db:
            row = db.execute("SELECT steps FROM plans WHERE id=? AND owner=?", (plan_id, owner(request))).fetchone()
            if not row:
                raise HTTPException(404, "Plan not found.")
            if any(x<0 or x>=len(json.loads(row[0])) for x in body.completed):
                raise HTTPException(422, "Choose valid plan steps.")
            db.execute("UPDATE plans SET completed=? WHERE id=? AND owner=?", (json.dumps(sorted(set(body.completed))), plan_id, owner(request)))
        return {"saved":True}

    @app.delete("/api/plans/{plan_id}")
    def delete_plan(plan_id: int, request: Request):
        check_origin(request)
        with connect() as db:
            if not db.execute("DELETE FROM plans WHERE id=? AND owner=?", (plan_id, owner(request))).rowcount:
                raise HTTPException(404, "Plan not found.")
        return {"deleted":True}

    @app.get("/api/notifications")
    def notifications(request: Request):
        with connect() as db:
            return [dict(r) for r in db.execute("SELECT id,kind,title,created_at,read FROM notifications WHERE owner=? ORDER BY id DESC LIMIT 50", (owner(request),))]

    @app.put("/api/notifications/{notification_id}/read")
    def read_notification(notification_id: int, request: Request):
        check_origin(request)
        with connect() as db:
            if not db.execute("UPDATE notifications SET read=1 WHERE id=? AND owner=?", (notification_id, owner(request))).rowcount:
                raise HTTPException(404, "Notification not found.")
        return {"read":True}

    @app.get("/api/privacy/export")
    def export_data(request: Request):
        with connect() as db:
            result = {"exported_at":now_iso(), "entries":owned_entries(db, owner(request)), "preferences":preferences(db,owner(request))}
            account = db.execute("SELECT username,created_at FROM accounts WHERE owner=?",(owner(request),)).fetchone()
            result["account"] = dict(account) if account else None
            for table in OWNED_TABLES[2:]:
                result[table] = [{k:r[k] for k in r.keys() if k not in {"owner","event_key"}} for r in db.execute(f"SELECT * FROM {table} WHERE owner=?", (owner(request),))]
        return result

    @app.post("/api/privacy/delete")
    def delete_data(body: DeleteData, request: Request, response: Response):
        check_origin(request)
        if body.confirmation != "DELETE MY DATA":
            raise HTTPException(422, "Type DELETE MY DATA to confirm.")
        with connect() as db:
            row = db.execute("SELECT password_hash FROM accounts WHERE owner=?", (owner(request),)).fetchone()
            if row and not verify_password(body.password, row[0]):
                raise HTTPException(403, "Enter your account password to delete the account.")
            for table in OWNED_TABLES:
                db.execute(f"DELETE FROM {table} WHERE owner=?", (owner(request),))
            db.execute("DELETE FROM sessions WHERE owner=?", (owner(request),))
            db.execute("DELETE FROM accounts WHERE owner=?", (owner(request),))
        response.delete_cookie("buddy_auth")
        response.delete_cookie("buddy_session")
        return {"deleted":True}

    stop = threading.Event()
    worker = None

    @app.on_event("startup")
    def start_scheduler():
        nonlocal worker
        stop.clear()
        def run():
            while not stop.is_set():
                try:
                    scheduler_tick(connect)
                except Exception:
                    import logging
                    logging.getLogger("buddy.scheduler").exception("Scheduled maintenance failed")
                stop.wait(30)
        worker = threading.Thread(target=run, daemon=True, name="buddy-scheduler")
        worker.start()

    @app.on_event("shutdown")
    def stop_scheduler():
        stop.set()
        if worker:
            worker.join(timeout=2)
