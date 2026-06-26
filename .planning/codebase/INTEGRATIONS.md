---
last_mapped_date: 2026-06-26
---

# External Integrations

## Core APIs
- Currently, this application runs entirely locally in the browser with no external backend server calls.

## Data Persistence
- **Local Storage API**: The application saves state (`transactions`, `categories`) synchronously to `window.localStorage` inside `src/utils/storage.js`.

## Analytics & Telemetry
- **Web Vitals**: Included out-of-the-box by CRA (`src/reportWebVitals.js`), but currently unconfigured for external reporting.

## Third-Party Libraries (Non-API)
- `framer-motion`: For animation physics.
- `lucide-react`: For dynamic SVG icon rendering.
- `clsx` & `tailwind-merge` (via `src/lib/utils.js`): For dynamic class composition.
