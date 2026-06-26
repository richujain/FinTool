---
last_mapped_date: 2026-06-26
---

# Technology Stack

## Core Technologies
- **Language**: JavaScript (ES6+)
- **Runtime**: Node.js
- **Framework**: React (`react`, `react-dom` ^19.2.7)
- **Build Tool**: Create React App (`react-scripts` 5.0.1)

## Styling & UI
- **CSS Framework**: Tailwind CSS (PostCSS)
- **Icons**: Lucide React (`lucide-react`)
- **Animation**: Framer Motion (`framer-motion`)
- **UI Architecture**: Custom implementation of Radix-inspired primitives (headless-like accessible design) with glassmorphism/iOS premium styling.

## State Management
- **Global State**: React Context API (`AppContext`)
- **Persistence**: Local Storage API (browser native) for offline data persistence

## Code Quality & Tooling
- **Linter**: ESLint (standard `react-app` config)
- **Testing**: React Testing Library & Jest (`@testing-library/react`)
- **Metrics**: Web Vitals

## Development Environment
- Hosted via `npm run start` locally
- Build targeting standard browsers via `browserslist`
