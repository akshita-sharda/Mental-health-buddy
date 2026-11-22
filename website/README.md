# Mental Health Buddy — website

A responsive website with a Python FastAPI backend. No Streamlit is used.

## Run

From the original project root:

```powershell
python -m pip install -r website/requirements.txt
python -m uvicorn website.server:app --host 127.0.0.1 --port 8000
```

Open http://127.0.0.1:8000. The interface is buildless HTML, CSS and JavaScript.

## Optional facial-expression analysis

Use Python 3.11 or 3.12, install `website/requirements-ml.txt`, and keep the original model at `models/emotion_model.h5`. Python 3.14 is not the target environment for this optional model. The app reports unavailable inference honestly; it never substitutes fake predictions. Uploaded images are processed in memory and are not saved.

## Data

Personal records live in `website/buddy.sqlite3`. Guests are isolated by a random HttpOnly cookie. Optional username/password accounts use scrypt password hashing and hashed, expiring session tokens. Creating an account migrates that browser's guest records; signing into an existing account opens its own records. Signing out starts a fresh guest space. Export guest data before clearing cookies. Password recovery by email is not configured.

The privacy centre provides full JSON export, optional history consent, retention choices (keep until deletion, 30, 90, or 365 days), and confirmed permanent deletion. Retention covers check-ins, feedback, plans, inbox reminders, and cached weekly reports. Existing journal files and legacy CSV data are not automatically imported, modified, or deleted. Database backups and exports are separate copies and are not affected by deleting data inside Buddy. Database contents are not encrypted at rest; protect the host and use HTTPS for deployment.

## Connected features

| Feature | Behaviour |
| --- | --- |
| What I need | Vent, calm, reflect, and small-action flows using structured prompts |
| Adaptive check-ins | Optional questions vary with mood, energy, and context tags |
| Context | Sleep hours, stress rating, tags, and follow-up answers saved with check-ins |
| Journal | Edit, delete, date/tag filtering, and private keyword search with limited related terms |
| Coping toolkit | Six activities, favourites, completion feedback and personal ranking |
| Weekly reflection | Counts, averages, tagged associations and helpful activities; source check-in IDs included |
| Small steps | Editable-before-saving plans, step completion, and deletion |
| Conversation notes | Date-selected summary, editable preview and explicit text download; no sending |
| Reminders | Daily check-in inbox, weekly reflection generation, quiet hours, pause and timezone |
| Privacy | Export, retention, account deletion and explicit consent for historical context |

These features require the Python server; they are not simulated in standalone browser mode. Reflection and guided flows use local deterministic logic. No external LLM, embeddings, or therapist chat service is connected, and guidance text is not stored unless the user saves it as a journal entry or plan.

## Scheduler and notifications

The app starts a background scheduler with the FastAPI process and checks every 30 seconds. Keep one server process running for reminders, scheduled summaries, and retention jobs. Jobs are idempotent per owner and scheduled slot. Missed slots have a 24-hour catch-up window. Reminders scheduled during quiet hours move to the next end of quiet hours. Pause dates are inclusive in the selected IANA timezone.

Inbox notifications can be generated with the browser closed while the server runs. Desktop notifications are optional, require an explicit browser permission, and are delivered only while the page remains open, outside quiet hours. There is no background web push, email, SMS, or external notification provider. Notifications contain no mood or journal content.

Static hosting works in explicit local-device mode using browser storage; it cannot run TensorFlow or the Python API. Never publish the SQLite database or existing private journal CSVs. The hosted UI and local full-stack version share the same frontend.

## Verification

Run `python -m unittest website.test_server website.test_features -v`. Tests use a temporary database and cover ownership, editing/search, validation, account sessions, consent, activity ranking, plans, report sources, scheduling, quiet hours, retention, and deletion. These are direct service tests; HTTP and browser verification require an environment that permits local sockets. Check JavaScript with `node --check website/dist/assets/app.js` and `node --check website/dist/assets/features.js`.

The camera estimates facial expressions, not mental health. Mood trends use self-reported check-ins. Daily habits are checklist progress, not a health score.
