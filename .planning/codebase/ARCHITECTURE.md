---
last_mapped_commit: none
---
# ARCHITECTURE.md

**Date:** 2026-06-25

## Pattern
- Standard Single Page Application (SPA) using React.

## Layers
- **UI Layer**: React components (`src/App.js`).

## Data Flow
- Standard React unidirectional data flow. Currently no state management library (like Redux or Zustand) is installed.

## Entry Points
- `public/index.html` - Base HTML template.
- `src/index.js` - Application entry point that renders the root React component (`App`).
