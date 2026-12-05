# Mental Health Buddy · Universe Buddy

**A little universe for breathing room, conversation, and being yourself.**

<p align="center"><img src="docs/screenshots/home.jpg" width="90%" alt="Universe Buddy home screen: a 3D companion called Nova under the headline 'a universe that feels like you'"></p>

[![Frontend checks](https://github.com/akshita-sharda/Mental-health-buddy/actions/workflows/ci.yml/badge.svg)](https://github.com/akshita-sharda/Mental-health-buddy/actions/workflows/ci.yml)

Mental Health Buddy is a wellbeing companion project by [Akshita Sharda](https://github.com/akshita-sharda), presented through its current **Universe Buddy** interface. It brings together an interactive 3D character, temporary conversations, guided breathing, grounding activities, and browser-generated soundscapes.

Universe Buddy is a companion-first wellbeing project for people who find it difficult to open up. Its current interface centres on an expressive 3D spirit, an atmospheric personal space, ephemeral conversation, and calming activities. There is no journaling interface or saved-chat feature in the current frontend.

> **Honest project status:** by default the React companion uses simulated, context-aware replies chosen on your device. It can optionally use a live AI through the Python site (see *Optional live companion*), but only after the person agrees on each visit. Voice typing uses the browser's own speech service where available. This project does not provide professional or emergency support. WebGL rendering, mobile layouts, voice typing and installation have not yet been tested on real devices.

## Highlights

- **Living companion:** a custom gradient shader, soft deformation, blinking eyes, expressions that follow the feeling in your words (it never follows the cursor), mood colours, idle movement, and tap/hold interactions.
- **A personal atmosphere:** dark and pearly light appearances, aurora layers, parallax stars, companion names, colours, vibes, and reply styles.
- **Ephemeral conversation:** memory-only chat, sample replies, typing indicators, optional mood atmosphere, and a vent flow that releases text without saving it.
- **Calm Corner:** paced breathing (including a longer-exhale rhythm, never a breath hold) with the companion breathing along, five-step grounding, a body scan, a "put it down" exercise whose text is never saved, and on-device rain, forest, ocean, and ambient-chord soundscapes with an optional sleep wind-down timer.
- **Always within reach:** a floating "need a minute?" button opens a one-minute breathing overlay from the chat and support screens, and "just sit with me" is a quiet room with no input and no prompts.
- **Speaks your language:** replies, quick starts and crisis detection work in English, Hinglish and Hindi (Devanagari). Crisis language is always answered on-device with a fixed, human-first reply and never waits on a model.
- **Softer late nights:** between 11pm and 5am the glow dims and the companion starts out sleepy (optional, read from your clock, never stored).
- **Trusted contact:** one family member or friend, saved only in the browser on the person's own device (never sent to a server), shown as one-tap call and message on the help page and the crisis card.
- **Expressive companion:** the creature's face follows the feeling in what the person writes (English, Hinglish, Hindi), read on the device from the words only, then settles back to neutral. It does not follow the cursor.
- **Cozy dark look:** plum and amber, rounded shapes, a soft candle glow.
- **Considered defaults:** optional sound, reduced motion, SVG fallback, keyboard controls, mobile navigation, and clear privacy/help pages.
- **Verified engineering:** strict TypeScript build, 39 unit tests, eight screen-render checks, and a preferences-only persistence check.

## Stack

| Layer | Technologies |
| --- | --- |
| Current frontend | React 19, TypeScript, Vite, Tailwind CSS 4 |
| Interaction | Framer Motion, GSAP, Three.js, React Three Fiber, Drei |
| UI state | Zustand; only lightweight preferences persist |
| Existing backend | Python, FastAPI, Uvicorn, SQLite |
| Optional legacy ML | TensorFlow/Keras emotion model and training utilities |

## Run the current frontend

Requirements: Node.js 22.12+; Node 24 recommended.

From the repository root:

```powershell
npm.cmd run setup
npm.cmd run dev
```

Open the local URL printed by Vite, normally `http://127.0.0.1:5173/`. Keep the terminal open. `npm.cmd` avoids PowerShell script-policy issues without changing security settings. On macOS/Linux, use `npm` instead of `npm.cmd`.

```powershell
npm.cmd test
npm.cmd run test:render
npm.cmd run build
npm.cmd run preview
```

The production build is generated in `universe-buddy/dist`. Hash routing supports ordinary static hosting without route rewrites.

## Run through the existing Python website

The Python server serves the compiled React frontend and retains its existing APIs. Build and copy the frontend before starting a fresh checkout:

```powershell
npm.cmd run setup
npm.cmd run build:website
python -m pip install -r requirements.txt
python app.py
```

Open `http://127.0.0.1:8000/#/`. The optional sync script copies the static files and backs up an existing interface. It does not modify databases.

The `website/README.md` and Python tests also document earlier backend capabilities. Those legacy capabilities (journal entries, accounts, plans) are not exposed by the new companion frontend.

## Optional live companion

The site already contains a consent-gated conversation endpoint. To switch the live companion on, set these environment variables before starting the Python site:

```powershell
$env:BUDDY_AI_ENDPOINT = "https://your-provider.example/v1/chat/completions"   # OpenAI-compatible chat endpoint
$env:BUDDY_AI_MODEL    = "your-model-name"
$env:BUDDY_AI_KEY      = "your-key"                                             # stays on the server
python app.py
```

- The Space screen asks the person once per visit before any message is sent, and names the provider host.
- Only the current session's messages are sent (at most 12). The site stores nothing; the provider has its own data policy, which the site owner should read and disclose.
- Requests are rate-limited per visitor, and the language, vibe and name hints reach the prompt only as allow-listed values.
- Crisis language is detected on the device first and never travels to the provider.
- If the service is missing or fails, the app falls back to demo replies and says so.
- In `npm run dev` the Vite dev server proxies `/api` to `127.0.0.1:8000`, so start the Python site too to try it.

## Repository structure

```text
universe-buddy/       Current React/TypeScript frontend
  src/components/    Companion, atmosphere, shared controls, quick-calm overlay
    calm/            Breathing, step guides (grounding, body scan), sounds, put-it-down
    chat/            Thread, composer with voice typing, consent, crisis card, mood picker
  src/pages/         Landing, onboarding, space, calm, sit, settings, help, privacy
  src/lib/           Companion adapter (demo + live), safety and language detection, audio, speech, state, breathing clock, tests
  qa/                Eight-screen rendering and persistence smoke check
website/             Existing FastAPI backend and tests
utils/               Optional legacy emotion detection and coping utilities
training/            Model training code
models/              Existing emotion-model weights
legacy/              Original application source, for reference
.vscode/             Local development tasks and Python launch configuration
.github/workflows/   Frontend and backend CI
app.py               Python website entry point
```

Raw training images, local runtime records, database files, dependency folders, generated builds, environment secrets, and local deliverable archives are intentionally excluded from Git. The source, lockfile, backend, model, training utilities, and tests are included. Raw datasets must be supplied separately to retrain the legacy model.

## Privacy and demo boundaries

- Chat messages live in React memory and clear when leaving the companion screen or reloading.
- Vent text is not appended to chat and is never sent to any adapter.
- Only lightweight UI and companion preferences are stored in localStorage; moods and chat are not persisted.
- Voice typing is optional and asks first. Where supported, the browser's own speech service may process the audio online; this app records and saves nothing. Ambient sounds are generated in the browser after a user tap.
- Live mode (if configured) sends the session's messages to the configured AI provider only after consent, as described above.
- Google Fonts is an external resource; system-font fallbacks work when it is unavailable.
- Shared devices, screenshots, browser extensions, device monitoring, and hosting logs are outside the app's privacy guarantees.
- The regional support registry only lists services checked against official sources: for India, Tele-MANAS (14416, free, 24x7) and the 112 emergency number, checked 22 Nov 2026. Re-check before each release. Other regions are intentionally empty until verified.

Provider API keys must never ship in the frontend. They live only in the server environment variables above.

## Validation

Type-checking, 29 unit tests and a server-render of all eight screens pass. The production build, Python tests, browser interaction, WebGL rendering, voice typing, installation, responsive visual QA and Lighthouse still need to be run on a real machine and device. See the checklist below.

See [frontend documentation](universe-buddy/README.md) and [remaining validation checks](universe-buddy/VALIDATION.md).
