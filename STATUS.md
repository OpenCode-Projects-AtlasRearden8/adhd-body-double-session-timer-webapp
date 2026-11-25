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
- Today's focus summary, recent sessions, sound preference, and clear-history
  control.
- Responsive layout, visible focus states, native dialogs, and reduced-motion
  support.
- Web app manifest, SVG icon, and service worker for offline use after the first
  visit.
- No accounts, backend, analytics, external fonts, CDN assets, third-party
  dependencies, or off-origin requests.

## Verification

- `npm run check` passes: JavaScript syntax is valid and all 26 tests pass.
- `npm run build` succeeds and creates a self-contained `dist/` directory.
- Browser QA completed in Chrome 156 at 1440px, 390px, and 320px widths.
- Verified warm-up controls, blank-task validation, task entry, duration choice,
  focus timer, pause/resume, end-early dialog, keep-going, full completion,
  partial logging, history clearing, and sound preference persistence.
- Verified the Web Audio context is created after a real user gesture and plays
  three short oscillators without warning or error.
- Verified the cached app reloads offline after the service worker is active.
- Verified no horizontal overflow at the narrowest tested width.
- Verified session status is conveyed by both text and symbol, including for
  screen readers at narrow widths.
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
- The app does not schedule notifications or background alarms. The timer
  reconciles elapsed time when the tab resumes, so a completion chime may be
  delayed if the browser suspends the tab.
- Audio depends on browser autoplay policy. If audio is unavailable, the
  completion flow and session log still work.
- The service worker caches the app after the first successful visit. A newly
  activated cache may require a reload before the latest assets are shown.
- The app has not been deployed, published, or pushed to a remote repository.
- Soft Sprint is a focus aid, not medical advice or treatment.
