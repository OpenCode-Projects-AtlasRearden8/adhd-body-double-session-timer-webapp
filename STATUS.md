# Soft Sprint Status

Last verified: 2026-11-25

## Complete

Soft Sprint is a finished, dependency-free static web app for low-energy and
ADHD-friendly focus sessions.

- One-minute breathing warm-up with pause, resume, and skip.
- Single-task check-in with an optional first step and 5, 10, 15, or 25 minute
  sprint choices.
- Timestamp-based countdown with pause/resume, background-gap catch-up, and a
  large SVG progress ring.
- Soft Web Audio chime generated locally at completion.
- Local session log for complete and partial sprints, with a 40-entry cap.
- Honest failure messaging when the browser cannot save a session.
- Today's focus summary, recent sessions, sound preference, and clear-history
  control.
- Responsive layout, visible focus states, native dialogs, and reduced-motion
  support.
- Web app manifest, SVG icon, and service worker for offline use after the first
  successful visit.
- Service worker keeps only this app's old caches and refreshes cached assets in
  the background on later online visits.
- No accounts, backend, analytics, external fonts, CDN assets, third-party
  dependencies, or off-origin requests.

## Verification

- `npm run check` passes: JavaScript syntax is valid and all 29 tests pass.
- `npm run build` succeeds and creates a self-contained `dist/` directory.
- Browser QA completed in Chrome 156 at 1440px, 390px, and 320px widths.
- Verified warm-up skip, blank-task validation, task entry, duration choice,
  focus timer, pause/resume, end-early dialog, keep-going, full completion,
  partial logging, history clearing, and sound preference persistence.
- Verified the Web Audio context is primed by a real user gesture and creates
  three oscillators for the completion chime without warning or error.
- Verified a failed `localStorage` write shows an unsaved-session message and
  does not claim the session was stored.
- Verified the session log announces its saved count, exposes dialog
  descriptions, and does not rely on color for status.
- Verified all ARIA references resolve to existing elements.
- Verified the cached app reloads offline after the service worker is active.
- Verified no horizontal overflow at the narrowest tested width.
- No GitHub Actions workflow is included by design.

## Run

```bash
npm start
```

Open `http://127.0.0.1:4173`. This serves the source files.

To run the production output:

```bash
npm run build
npm run preview
```

Open `http://127.0.0.1:4173` after the preview server starts.

## Known gaps

- Session data and the sound preference stay in one browser profile. There is no
  account, cloud sync, export, or import.
- Reloading or closing the tab during a sprint discards that in-progress sprint.
- The app does not schedule notifications or background alarms. The timer
  reconciles elapsed time when the tab resumes, so a completion chime may be
  delayed if the browser suspends the tab.
- Audio depends on browser autoplay policy. If audio is unavailable, the
  completion flow and session log still work.
- The service worker caches the app after the first successful visit. A newly
  activated cache may require a reload before the latest assets are shown.
- Manual QA was performed in Chrome 156. Other evergreen browsers were not
  covered by an automated browser matrix.
- The app has not been deployed, published, or pushed to a remote repository.
- Soft Sprint is a focus aid, not medical advice or treatment.
