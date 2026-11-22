# Universe Buddy

A complete, local-first frontend for a personal companion universe. React 19, TypeScript, Vite, Tailwind CSS 4, Framer Motion, GSAP, Three.js / React Three Fiber / Drei, and Zustand. No account wall, no journaling, and no stored chat history.

## A little universe, at your own pace

Universe Buddy explores how a companion interface can offer conversation and calming activities without requiring someone to describe or log their feelings. The central character is a shader-driven, expressive 3D spirit, supported by a static SVG fallback.

### Highlights

- Living 3D companion with expressions that follow the feeling in your words (it never follows the cursor), blinking, breathing, mood colour shifts, and hug interactions.
- Four-step companion onboarding and light/dark atmospheric themes.
- Ephemeral chat with explicit sample replies by default (English, Hinglish, Hindi), optional consent-gated live AI via the Python site, optional voice typing, an unsaved vent flow, and a persistent human-first card when crisis language appears.
- Calm Corner: breathing (even or longer-exhale rhythm, companion breathes along), five-step grounding, body scan, "put it down", and on-device soundscapes with a sleep wind-down timer. Plus a floating one-minute "need a minute?" overlay and a silent "just sit with me" room.
- Mobile navigation, keyboard controls, reduced motion, and plain-language privacy information.
- Strict type-check, 29 unit tests, eight screen-render checks, and preferences-only persistence verification.

**Project status:** working frontend prototype. Replies are simulated locally by default; a live AI is optional and only used after consent when the Python site is configured for it. Voice typing uses the browser's own speech service where available. Regional contacts for India are verified (checked 22 Nov 2026); other regions are empty. Browser/WebGL visual QA, real-device testing and Lighthouse have not been done.

## Run

Requires Node.js 22.12+ (Node 24 recommended) and npm.

```powershell
cd universe-buddy
npm ci
npm run dev
```

On Windows PowerShell, use `npm.cmd` instead of `npm` if script execution is restricted; no execution-policy change is needed.

Open the local address printed by Vite, normally `http://127.0.0.1:5173/`. This is the React frontend source. A production copy is also installed in the existing Python website at port 8000. Developing with Vite does not require the Python server, an AI key, or Streamlit.

```powershell
npm test
npm run test:render
npm run build
npm run preview
```

`npm run build` type-checks the project and produces `dist/`. `npm run preview` serves that production build, normally on port 4173. Hash routing makes all screens work on ordinary static hosting without URL rewrite rules. Do not use preview as a public production server.

## Optional existing Python website integration

The frontend runs independently. In the original development workspace, a production copy also lives in the sibling `website/dist` folder and is served at port 8000. The optional sync script only applies when that sibling Python project exists; it backs up its previous static UI and preserves databases and APIs.

After changing the frontend:

```powershell
npm run build
npm run sync:website
```

If the existing website server is stopped, run `python app.py` from the parent project directory using its Python environment. Alternatively use Vite development or production preview directly as described above.

## Screens

| Route | Experience |
| --- | --- |
| `/#/` | Immersive introduction, living companion, text reveal, GSAP scroll stories |
| `/#/meet` | Four steps: name, glow, vibe, reply style; skip with defaults |
| `/#/space` | Session-only conversation (demo or consented live AI), typing state, vent mode, optional mood atmosphere, optional voice typing, crisis card |
| `/#/calm` | Breathing (3 rhythms + longer exhale), grounding, body scan, put it down, soundscapes + sleep timer |
| `/#/sit` | A quiet room: the companion breathes slowly beside you. No input, no prompts |
| `/#/help` | Human support, trusted-person message, expandable regional service registry |
| `/#/settings` | Appearance, companion preferences, sound permission, motion, reset confirmation |
| `/#/privacy` | Plain-language storage and demo boundaries |

## Structure

```text
universe-buddy/
  index.html
  package.json
  vite.config.ts
  tsconfig.json
  src/
    main.tsx
    App.tsx
    styles.css             # tokens, atmosphere, landing, onboarding, chat
    support.css            # activities, settings, support pages
    responsive.css         # tablet/mobile and reduced motion
    components/
      Atmosphere.tsx       # aurora, grain, parallax stars, cursor glow
      Companion.tsx        # interaction, idle bubbles, hug, static fallback
      CompanionScene.tsx   # lazy R3F shader spirit, eyes, particles
      UI.tsx               # shared buttons, headings, glass surface
    lib/
      store.ts             # preferences-only Zustand persistence
      hooks.ts             # system/in-app reduced motion and haptics
      companion.ts         # demo + live reply adapter, language-aware sample replies
      safety.ts            # crisis + language detection (English, Hinglish, Hindi)
      speech.ts            # optional browser dictation wrapper
      companion.test.ts    # response relevance, cancellation, safety tests
      breathing.ts         # monotonic elapsed time and breath phases
      breathing.test.ts    # pause/resume, timing drift, completion tests
      audio.ts             # on-device sound generation and cleanup
    pages/
      Landing.tsx
      Onboarding.tsx
      Space.tsx
      Calm.tsx
      Settings.tsx
      Help.tsx
      Privacy.tsx
```

## Companion and motion

The companion is a real WebGL object with a custom gradient/Fresnel shader, mild vertex deformation, soft ear-like forms, blinking eyes, idle breathing, a head tilt, brows, ears and mouth that change with the mood (it does not follow the cursor). Typing and simulated thinking energize it. Tapping four times triggers a giggle; holding for 650 ms triggers a warm hug. Keyboard users can focus the companion and press `H` for a hug, or activate it normally to say hello.

R3F is lazy-loaded separately from the main UI. Rendering pauses offscreen or when the document is hidden. Low-core devices get fewer particles and capped pixel density. Reduced motion uses demand rendering and suppresses decorative CSS/GSAP/Framer animation. A lightweight SVG companion replaces unavailable or failed WebGL. The native pointer remains visible under the decorative glow, so controls remain easy to locate.

## Honest demo behaviour

- By default `requestReply()` in `src/lib/companion.ts` returns contextual canned replies after a simulated delay. These are not an LLM and cannot understand, diagnose, monitor, or provide emergency support. When the site has a live AI configured and the person agrees, replies come from it instead; failures fall back to sample replies.
- Messages exist only in React state on the companion screen. Navigation away, reload, and reset clear them. No message history is saved in localStorage or sent over the network.
- Vent text disappears after sending and is not appended to the conversation or passed to the reply adapter. The release particles contain no message text. Device monitoring, screenshots, extensions, and shoulder-surfing are outside this guarantee.
- Only companion/UI preferences persist, under `universe-buddy-preferences`. Mood, messages, typing, and thinking do not persist.
- Voice typing is optional and asks first. Where supported, the browser's own speech service may process audio online. Nothing is recorded or saved by this app.
- Sounds are synthesized with Web Audio after a user tap. Rain, forest, and ocean are noise-based textures. Lo-fi drift is an ambient sustained chord, not a prerecorded music track. Sound stops on navigation or when the tab is hidden.
- Google Fonts is the only intentionally external runtime resource. Browser/system fallback fonts remain available if offline. No analytics or ad scripts are included.

## Connecting real AI later

Replace only `sendMessageToCompanion()` with a call to your own authenticated server endpoint. Preserve cancellation support. Do not put provider keys in this app or in a `VITE_` environment variable. Before enabling a real service, update consent, privacy disclosures, retention information, age-appropriate safeguards, and response handling. The rest of the UI is deliberately independent of the provider.

## Regional support

`src/pages/Help.tsx` contains the typed `regionalServices` registry. It is deliberately empty rather than displaying invented numbers. Add independently verified service names, contact details, availability, and verification dates before public release. The current page clearly explains that no verified regional helplines have been configured.

## Validation status

- Dependency installation succeeded and `package-lock.json` records the resolved versions.
- `npm run build` passed strict TypeScript checking and built the production bundle.
- All 29 adapter, safety, breathing-rhythm, time and speech tests passed.
- `npm run test:render` renders all eight screens
- The existing Python server returned HTTP 200 for the new index and initial JS/CSS assets.
- WebGL is a separate lazy-loaded chunk. Its size is approximately 890 KB uncompressed / 240 KB gzipped; this produces a Vite chunk-size advisory, not a build error.
- Interactive browser/WebGL, mobile visual, screen-reader, and Lighthouse checks are still unverified because browser controls are unavailable in this session. A 90+ score is a target, not a measured result.

See `VALIDATION.md` for the remaining checks. Generated `dist/`, dependencies, and local verification reports are ignored by Git. Build locally with `npm run build`. GitHub Actions runs tests, screen-render checks, and the production build on pushes and pull requests.
