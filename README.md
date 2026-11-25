# Soft Sprint

Soft Sprint is a gentle, local-first focus timer for low-energy days, designed
with low-energy and ADHD-friendly pacing in mind. It gives the moment a small,
kind structure: one quiet warm-up, one named task, one visual ring, and a soft
chime at the end.

No account. No cloud. No streak. Just a softer on-ramp.

Built by **Asdale Dynamics, LLC**.

## At a glance

- A one-minute breathing warm-up with pause, resume, and skip.
- A single-task check-in with an optional tiny first step.
- 5, 10, 15, and 25 minute sprint choices, with 10 minutes as the default.
- A large SVG progress ring, real-time countdown, and pause/resume support.
- A soft Web Audio chime generated locally at completion.
- A session log for complete and partial sprints, stored in `localStorage`.
- A quiet daily summary and recent-session sidebar.
- A responsive, keyboard-friendly interface with reduced-motion support.
- A web app manifest and service worker for offline use after the first visit.
- No third-party dependencies, external fonts, CDNs, analytics, or off-origin
  requests.

## Quick start

Requirements: Node.js 20 or newer for the included local server and tests. The
web app itself is plain HTML, CSS, and JavaScript, and has nothing to install.

Run the source version:

```bash
npm start
```

Open `http://127.0.0.1:4173`.

Run the production build:

```bash
npm run build
npm run preview
```

Open `http://127.0.0.1:4173` after the preview server starts.

Run the checks:

```bash
npm run check
```

`npm run check` syntax-checks the JavaScript and runs the full test suite with
Node's built-in test runner.

## How a session works

1. **Settle in.** Start the one-minute warm-up, or skip straight to check-in.
   The breathing circle is only a pace, not a rule.
2. **Name one thing.** Enter a single task and, if useful, the smallest first
   step. Choose 5, 10, 15, or 25 minutes.
3. **Focus softly.** Pause or resume at any time. The ring and countdown are
   driven by real timestamps, not accumulated interval counts, so a throttled
   background tab does not lose track of time.
4. **Finish.** A soft chime plays when the full sprint completes. The session
   is saved locally. Ending early is allowed and saves a partial session.

The timer reconciles elapsed time when a hidden tab becomes visible again. If
the browser suspends the tab, the completion screen and chime may arrive when
the tab wakes rather than at the exact second.

## Privacy and local data

Soft Sprint has no backend, account system, telemetry, or analytics. Tasks,
first steps, focus times, and the sound preference never leave the browser.

| Storage key | Contents |
| --- | --- |
| `soft-sprint.sessions.v1` | Up to 40 recent complete and partial sessions |
| `soft-sprint.sound.v1` | The local chime preference |

Each session can include the task, optional first step, planned minutes,
focused seconds, completion state, and completion time. The session log can be
cleared from the Sessions dialog.

Because the data lives in one browser profile:

- Clearing site data removes the local history.
- A different browser or device starts with an empty log.
- Closing or reloading the tab during a sprint discards that in-progress sprint.
- If `localStorage` is unavailable or full, the sprint still completes, but the
  app tells you that the session could not be saved.

The app uses no cookies and makes no off-origin requests. The service worker
only handles same-origin app files.

## Accessibility

- Each step has a meaningful heading and visible keyboard focus styles.
- The breathing animation is disabled when `prefers-reduced-motion` is set.
- The layout uses large touch targets and works at narrow mobile widths.
- Dialogs use native `<dialog>` semantics where supported.
- Session status uses both a symbol and text, so it does not rely on color.
- The header log button announces how many sessions are saved.
- The timer can be paused and the chime can be turned off.
- The interface avoids time pressure language and offers an early exit without
  judgment.

## Browser support

Soft Sprint targets current evergreen browsers with support for ES modules,
CSS grid, `localStorage`, and the Web Audio API. The app includes a fallback for
browsers without native `<dialog>` support. Audio availability and autoplay
rules vary by browser, so the chime is activated by a user gesture and can be
disabled at any time.

## Project structure

```text
.
├── index.html              # App shell and all screens
├── styles.css              # Responsive visual system
├── src/
│   ├── app.js              # Screen flow, UI state, wiring
│   ├── timer.js            # Clock-injectable countdown state machine
│   ├── sessions.js         # localStorage schema, validation, summaries
│   └── chime.js            # Web Audio soft chime
├── test/
│   ├── timer.test.js       # Timer transitions, clamping, formatting
│   ├── sessions.test.js    # Storage validation, caps, summaries
│   └── static.test.js      # Local-only and contract checks
├── scripts/
│   ├── build.mjs           # Copies the static app into dist/
│   └── serve.mjs           # Dependency-free local static server
├── assets/icon.svg
├── manifest.webmanifest
├── sw.js
├── LICENSE
├── README.md
└── STATUS.md
```

## Build and deploy

`npm run build` creates a self-contained `dist/` directory. Upload that directory
to any static host. All app paths are relative, so it also works from a
subdirectory. There is no server-side code and no build-time dependency.

The service worker caches the app shell after the first successful visit.
Online visits refresh cached files in the background, while offline visits fall
back to the local cache. Service workers require HTTPS in production; localhost
is allowed for development.

## Testing and verification

The suite uses only Node's built-in test runner and covers:

- Timer initial state, start, tick, pause, resume, completion, and restart
  rejection.
- Background-gap catch-up, clamping, and invalid durations.
- Display formatting and rounding.
- Session normalization, storage failures, corruption handling, the 40-session
  cap, clearing, and same-day summaries.
- Static contract checks for element IDs, local-only assets, no external
  dependencies, the service worker shell, and the required license credit.

See [STATUS.md](./STATUS.md) for the latest test count, browser checks, build
result, and known gaps.

Soft Sprint is a focus aid, not medical advice or treatment.

## License

MIT. See [LICENSE](./LICENSE).

Copyright (c) 2026 Asdale Dynamics, LLC.

Made with care by **Asdale Dynamics, LLC**.
