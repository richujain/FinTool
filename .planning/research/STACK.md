# Project Research — Stack

## Overview
This research covers the tech stack for a local-storage-based personal finance tracker in React, focusing on delivering high-end animations and interactive UI.

## Recommendations

### Libraries & Frameworks
- **React (v19+)**: The core UI framework (already validated).
- **Framer Motion**: Essential for premium, physics-based, and mouse-driven animations that the user requested.
- **Recharts** or **Chart.js**: For the visual breakdowns in the dashboard. Recharts is highly compatible with React and easy to animate.
- **Lucide React**: For premium, clean iconography.
- **uuid**: To generate unique IDs for transactions since there's no backend database.
- **date-fns**: For reliable date parsing and time-filtering (e.g. current month).

## Rationale
- **Framer Motion** is the industry standard in React for the premium animations (spring physics, layout transitions, drag interactions).
- **Local Storage** requires no additional libraries but we may want a custom hook (e.g., `useLocalStorage`) to sync state.

## What NOT to use
- **Redux/Zustand**: Overkill for a local-storage app with a single savings account and manual entry. Context API or simple state is sufficient.
- **Firebase/Supabase**: Backend is explicitly out of scope.
