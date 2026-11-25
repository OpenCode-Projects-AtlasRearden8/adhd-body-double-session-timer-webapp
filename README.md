# Soft Sprint

A gentle, local-first focus timer for low-energy days. Soft Sprint is built for
the moments when a normal productivity timer feels like too much: one quiet
warm-up, one named task, one visual ring, and a soft chime at the end.

No accounts. No cloud. No streaks. Just a kinder on-ramp.

Built by **Asdale Dynamics, LLC**.

## Why this exists

Low-energy days do not need a louder system. They need a smaller doorway.
Soft Sprint keeps the whole ritual in one calm screen: settle your breathing,
name a single task, choose a kind amount of time, and let a progress ring carry
the rest. Your session history stays in your browser so you can see what
happened without turning it into a scoreboard.

## What is included

- A one-minute guided warm-up with a breathing circle and pause/skip controls.
- A single-task check-in with an optional tiny first step.
- 5, 10, 15, and 25 minute sprint choices, with 10 minutes as the gentle default.
- A large SVG progress ring with a running countdown and pause/resume support.
- A soft, locally generated Web Audio chime at the end of a completed sprint.
- A local session log for completed and partial sprints, saved in
  `localStorage`.
- Today's focus total and recent sessions in a quiet sidebar.
- A sound preference that persists locally.
- Responsive layout, keyboard focus states, dialog semantics, and reduced-motion
  support.
- A web app manifest and a local service worker for offline use after the first
  visit.
- No third-party dependencies, external fonts, CDNs, analytics, or off-origin
  requests.

## Run it locally

Requirements: Node.js 20 or newer for the included development server and tests.
The web app itself is plain HTML, CSS, and JavaScript.

```bash
npm test
npm run build
npm run preview
```

Then open `http://127.0.0.1:4173`.

For live development against the source files:

```bash
npm run dev
```

There is nothing to install first because the project has no dependencies.

## How a session flows

1. **Settle in.** Start the one-minute warm-up, or skip straight to check-in.
2. **Name one thing.** Enter a single task and, if useful, the smallest first
   step. Choose 5, 10, 15, or 25 minutes.
3. **Focus softly.** Pause or resume at any time. The ring is driven by real
   timestamps, not accumulated interval counts, so a throttled background tab
   does not lose track of time.
4. **Finish.** A soft chime plays when time is complete. The session appears in
   your local log. Ending early is allowed and saves a partial session.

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
└── STATUS.md
```

## Data and privacy

Soft Sprint is local-first. Tasks, first steps, focus times, and the chime
preference are stored only in the browser's `localStorage`. There is no backend,
account, telemetry, or outbound request from the app. The session log keeps the
40 most recent entries and can be cleared from the Sessions dialog.

Because the data lives in one browser profile, clearing browser data or using a
different browser will make the local log appear empty. Closing the tab during a
sprint also prevents that in-progress sprint from being logged.

## Testing

```bash
npm test
```

The test suite uses only Node's built-in test runner and covers:

- Timer initial state, start, tick, pause, resume, completion, and restart
  rejection.
- Background-gap catch-up, clamping, and invalid durations.
- Display formatting and rounding.
- Session normalization, storage failures, corruption handling, the 40-session
  cap, clearing, and same-day summaries.
- Static contract checks for element IDs, local-only assets, no external
  dependencies, the service worker shell, and the required license credit.

Run `npm run check` to syntax-check the JavaScript and execute the tests.

## Build and deploy

`npm run build` creates a self-contained `dist/` directory. Upload that directory
to any static host. All paths are relative, so it also works from a subdirectory.
There is no server-side code and no build-time dependency.

The service worker caches the app shell after the first successful visit.
Because the app is local-first, it keeps working offline once cached.

## Accessibility notes

- All three steps have meaningful headings and visible focus styles.
- The breathing animation is disabled when `prefers-reduced-motion` is set.
- Dialogs use native `<dialog>` semantics where supported.
- The timer can be paused and the chime can be turned off.
- The interface avoids relying on color alone for session status.
- The layout works at narrow mobile widths and uses large touch targets.

Soft Sprint is a focus aid, not medical advice or treatment.

## License

MIT. See [LICENSE](./LICENSE).

Copyright (c) 2026 Asdale Dynamics, LLC.

Made with care by **Asdale Dynamics, LLC**.
