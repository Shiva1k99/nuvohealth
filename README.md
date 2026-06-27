# Nuvo Health Intelligence

**Your health, predicted.**

A wearable-health app that turns continuous band data, bloodwork, and daily routine into
plain-language insight and forward-looking forecasts. Built for fitness-curious urban
professionals; designed to compete with WHOOP, Oura, Apple Watch, and Ultrahuman.

---

## View it

- **Live site:** your GitHub Pages URL (see *Deploy* below).
- **Local:** just open `index.html` in any browser. Works on phone and laptop, no setup.

## What's in here

| File | What it is |
|------|------------|
| `index.html` | **The production app.** Self-contained, fast, zero dependencies. This is what the live site serves. |
| `app-dev.html` | The same app, but loads the source modules live — use this while developing. |
| `design-board.html` | All ~20 screens laid out on one pannable canvas, for design review. |
| `nuvo-*.jsx` | UI source modules (screens, components). |
| `data.js`, `helpers.js`, `engine-bridge.js` | Sample data + glue. |
| `engine.js` | The glass-box analytics engine — all 14 modules in one flat file (plain JS, no build step, no folder). |
| `brand/` | Logo, banner, and favicon assets. |

## The engine

Every score in the app is **computed and inspectable** — not faked. `engine.js` concatenates
14 independent modules (in load order), each modelling one physiological signal:

- `hrv.js` · `recovery.js` — heart-rate variability, readiness ("Prime")
- `sleep.js` — sleep staging + apnea signals
- `activity.js` · `cardio.js` — steps, active energy, VO₂max
- `strain.js` — daily training load ("Push")
- `respiratory.js` — breathing rate, SpO₂
- `sun.js` — passive Sun → Vitamin D synthesis model
- `gut.js` — fiber/diversity-driven Gut index
- `vbt.js` — velocity-based training, estimated 1RM
- `forecast.js` — biomarker projection from routine + supplements
- `recommendations.js` — the daily insight + nudge layer

## Develop

1. Edit the source modules (`nuvo-*.jsx`, `engine.js`, `data.js`).
2. Open `app-dev.html` to see changes immediately (JSX compiles in the browser via Babel — no build tooling).
3. To ship, re-bundle into a single self-contained `index.html` and replace the production file.

## Deploy (GitHub Pages)

1. Repo → **Settings** → **Pages**.
2. Source: **Deploy from a branch** → Branch **main**, folder **/(root)** → **Save**.
3. Wait about a minute, refresh. Your live URL appears at the top.

## Subscription tiers

- **Base (Free)** — vitality score, steps, sleep duration.
- **Pro** — full band metrics, biomarker forecasts, goal-based training.
- **Pro Max** — Velocity-Based Training, Fuel AI (photo + voice food log), Gut intelligence.

## Stack & principles

- React 18 + in-browser Babel — open and run, no build step.
- Plain-JS, modular, unit-validated engine — every number is traceable.
- No backend, no secrets, no tracking. All data is local sample data in `data.js`.

---

© Nuvo Health Intelligence. Prototype — **not a medical device.**
