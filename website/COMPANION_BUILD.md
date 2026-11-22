# Companion-first rebuild

This replaces the journal-led home experience. The core works without accounts, mood reports, camera access, microphone access, database history, or AI availability.

## Working core

- `#home`: four support choices, with no onboarding form.
- `#quiet`: quiet company, optional on-device ambient sound, and user-requested prompts.
- `#calm`: breathing, sensory grounding, gentle relaxation, and visual rest.
- `#calm/breath`: adjustable duration and comfortable pace, pause/continue, early finish, source guidance link. No breath holds.
- `#practice`: four scripted, three-exchange rehearsals: introduction, asking a question, a boundary, and a phone enquiry. Examples, own wording, read-along, retry, and completion are available. Rehearsal text stays in browser memory.
- `#talk`: provider availability state, explicit consent, support-style selection, ephemeral conversation, retryable failures, and a clear-session control.
- `#human`: trusted-person and professional-support suggestions, with general emergency-care guidance. No invented hotline numbers or automatic contacting.
- Light/dim appearance and reduced-motion preference. No autoplay sound.

Old saved records remain accessible under More, to preserve existing users' access and deletion/export controls. They are not part of the new core journey.

## Run

From the project root, run `python app.py` and open `http://127.0.0.1:8000/`. Restart an already-running Python process to load the new companion API routes. Frontend edits require a browser refresh, not a frontend build.

## Optional open conversation

Configure environment variables in the local terminal before starting the server:

```powershell
$env:BUDDY_AI_ENDPOINT = "https://YOUR-PROVIDER/chat/completions"
$env:BUDDY_AI_MODEL = "YOUR-MODEL-NAME"
$env:BUDDY_AI_KEY = "YOUR-LOCAL-SECRET"
python app.py
```

These are placeholders, not working credentials. The endpoint must accept the Chat Completions-compatible JSON interface: model, messages, temperature, max_tokens; replies must contain choices[0].message.content. HTTPS is required for remote hosts; plain HTTP is allowed only for localhost. Redirects are rejected. API keys are kept server-side and are not returned to the browser. No provider is bundled or configured by this rebuild.

Users must explicitly consent before messages go to the configured host. Buddy does not store conversation text in SQLite or browser storage; messages remain in page memory until clear/refresh. Provider retention policies still apply. The adapter includes role validation, request size limits, timeouts, failure states, and a wellbeing system instruction, but it is not a clinically validated safety system. Clinical content review, model safety evaluation, rate limiting, and production hardening are still required before public clinical use.

## Content and files

- `experience.py`: exercise/scenario content and optional model adapter.
- `dist/assets/experience.js`: companion flows and timers.
- `dist/assets/experience.css`: current visual system and responsive appearance.
- `dist/assets/companion-content.json`: browser catalogue, allowing exercises and rehearsal to work independently of model availability.

After editing the Python content, run `python -m website.export_content`. Tests verify that browser and server content match.

Breathing guidance source: https://www.nhs.uk/mental-health/self-help/guides-tools-and-activities/breathing-exercises-for-stress/

Grounding/relaxation reference: https://www.who.int/publications/i/item/9789240003927/

Exercise wording is original and links to its guidance reference. No clinical outcome is guaranteed. The visual pause and scripted rehearsal are product activities, not medical interventions.

## Verification

`python -m unittest website.test_server website.test_features website.test_experience -v`

`node --check website/dist/assets/experience.js`

Service tests cover owned records, consent, missing-provider handling, provider response/error handling with mocks, validation, and catalogue parity. No paid provider calls were made during testing.

Browser checks completed: desktop home, breathing begin/pause/finish, three-step rehearsal with examples/read-along, quiet prompts, unavailable-conversation state, light/dim switch, and 390px breakpoint metrics without horizontal overflow. Actual audio output and a live model integration were not verified.


## Botanical frontend

The current frontend takes its visual direction from the supplied botanical reference: a soft blue outer canvas, white rounded page, ribbon logo, bold sans-serif headings, and periwinkle accents. The landing page copy is action-led and does not request a mood report.

`studio.js` renders the landing composition. `studio.css` styles the landing page and core support screens. `botanical.js` supplies an original inline SVG portrait with flowers, leaves, and a calm expression, replacing the former WebGL orb. No third-party image request is needed at runtime. CSS animates opening flowers, swaying foliage, floating details, and a gentle breathing movement. `motion.js` handles finite staggered entrance transitions. The existing breathing timer also scales the illustration with its phase.

Reduced motion honors the operating system and the More menu setting. Dim appearance remains available but the new design defaults to light. Browser checks verified the illustration, breathing begin/pause/finish, reduced motion, and the 390px layout without horizontal overflow. The service/backend and optional AI configuration are unchanged.
