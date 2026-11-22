# Validation and release checklist

## Passed

- Dependencies installed; resolved versions are in `package-lock.json`.
- Strict TypeScript check and Vite production build succeeded.
- All 12 reply-adapter and monotonic breathing-clock tests passed.
- All eight screens passed dependency-aware server-side rendering checks.
- The persistence smoke check confirmed that mood, typing, thinking, reset state, and chat keys are not stored; clearing removed the app preference key.
- The existing server returned HTTP 200 for the new index and its initial production JS/CSS assets.
- Previous static UI backed up before production integration; databases and APIs untouched.

## Build advisory

The lazy 3D chunk is approximately 890 KB raw / 240 KB gzipped. Vite reports a chunk-size advisory. It is not downloaded in the reduced-motion SVG path. Browser controls are unavailable, so WebGL rendering, real interactions, visual responsiveness, and Lighthouse have not been certified.

## Browser verification still required

- Complete onboarding and reload; only selected preferences should return.
- Send a message, verify thinking state and sample reply, navigate away and back; no chat history should return.
- Enter vent mode, release text; neither text nor a sample reply should appear in the conversation or persistent storage.
- Select each mood; verify scene/companion changes and that the selection does not persist on reload.
- Preview voice input; confirm no microphone permission request.
- Begin/pause/resume/finish breathing. Complete or skip all five grounding steps.
- Start and stop each soundscape. Navigate away and hide the page; sound should stop.
- Toggle light appearance and reduced motion, including operating-system reduced motion.
- Test companion taps, long-press hug, keyboard focus and `H` hug.
- Verify reset cancel and confirm, and inspect the app's localStorage key.
- Check all pages at 360, 390, 768, and 1440 pixels, including mobile keyboard and safe-area padding.
- Check keyboard-only navigation, screen-reader chat announcements, contrast, and help access.
- Disable WebGL and verify SVG fallback. Check low-end device particle caps and lazy-loaded chunks.
- Measure Lighthouse on the production build; do not report an unmeasured 90+ score.
- Add verified regional support services before public release.

## New since the last validation (still to verify on a real machine and device)

- Run `npm.cmd run build` and `npm.cmd run test:render`. In the last session only type-checking, the unit tests, and a server-render of every screen were possible; the production build could not run there.
- Run the Python tests (`python -m unittest website.test_companion_style website.test_experience website.test_features website.test_server -v`). Only the dependency-free helper tests have been run.
- Companion breathes along in Calm (scale follows in/out); the orb is used instead when reduced motion is on.
- Quick calm: the button appears only on space, help, settings and privacy; Esc closes it; closing resets the minute; it never overlaps the mobile nav.
- Sit with me: no input, no prompts; soft rain toggles; leaving stops the sound.
- Sleep timer: with a timer the sound fades out near the end and the sky dims; without one, hiding the page stops the sound. Check on iOS Safari and Android Chrome with the screen locked.
- Late nights (11pm-5am): dimmer sky and a sleepy companion on arrival, only when the setting is on. Test by changing the device clock.
- Voice typing: the notice appears first; it types into the box; denying the microphone shows a clear message; the button is hidden where unsupported. Test `hi-IN` and `en-IN`.
- Live mode: with the three BUDDY_AI_* variables set, the consent card names the host; declining keeps demo mode; a failing provider falls back to a sample reply with a notice; crisis wording never reaches the provider.
- Crisis card appears for English, Hinglish and Hindi crisis wording, in chat and in vent mode, and links to Help.
- Help (India): Tele-MANAS 14416 and 112 are listed and re-checked against official pages before release.

## Cozy update (check on a real browser and phone)
- Cozy look: plum and amber colours, rounded shapes, warmer headings (Fraunces), a soft candle glow at the bottom of the screen. Check contrast and readability on every screen, in both late-night and normal hours.
- Candle glow and creature motion stop with reduced motion on (Settings and the OS setting).
- Creature expressions: type sad, worried, tired, good-news and happy messages in English, Hinglish and Hindi. The face should change, hold for about 30 seconds, then ease back to neutral. It should never follow the cursor. It reads words only, so it can guess wrong.
- Reduced motion or no WebGL: the still face should also change with the mood.
- Trusted contact: add, change and remove one on /help. Confirm the number appears only under this browser's localStorage key, tel: and sms: links open the phone and messages apps on Android and iOS, and the crisis card shows the call and message buttons when one is saved. "clear everything" in settings removes it.
- Helplines (181, 1098, Tele-MANAS 1800-891-4416) were checked against Government of India sources on 22 Nov 2026. Re-check before each public release.
