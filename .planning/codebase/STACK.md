# Technology Stack

**Analysis Date:** 2026-07-11

## Languages

**Primary:**
- JavaScript (ES6+, JSX) - `src/` (Create React App project, no TypeScript; `components.json` explicitly sets `"tsx": false`)

**Secondary:**
- Firestore Security Rules language - `firestore.rules`
- CSS (Tailwind utility classes) - `src/index.css`, `tailwind.config.js`

## Runtime

**Environment:**
- Node.js v24.18.0 (locally observed; no `.nvmrc` or `engines` field committed to pin a version)
- Browser (SPA runtime via Create React App / `react-scripts`)

**Package Manager:**
- npm
- Lockfile: present (`package-lock.json`)

## Frameworks

**Core:**
- React 19.2.7 - UI library, `src/` (function components + hooks)
- React Router DOM 6.30.4 - client-side routing
- react-scripts (Create React App) 5.0.1 - build/dev tooling, no ejected config

**Testing:**
- @testing-library/react 16.3.2, @testing-library/jest-dom 6.9.1, @testing-library/user-event 13.5.1, @testing-library/dom 10.4.1 - used via `react-scripts test` (Jest runner bundled in react-scripts)

**Build/Dev:**
- react-scripts (Webpack + Babel, wrapped by CRA) - `npm start` / `npm run build`
- PostCSS 8.4.39 + Autoprefixer 10.4.19 - `postcss.config.js`
- Tailwind CSS 3.4.4 + tailwindcss-animate - `tailwind.config.js`

## Key Dependencies

**Critical:**
- `firebase` ^12.15.0 - Auth, Firestore, Storage client SDK, initialized in `src/lib/firebase.js`
- `react-router-dom` ^6.30.4 - app routing/navigation
- `framer-motion` ^12.0.0 - animations
- `recharts` ^2.12.7 - charts/data visualization (dashboard)
- `date-fns` ^4.4.0 - date manipulation (billing cycles, budgets)

**Infrastructure:**
- `@radix-ui/react-dialog`, `@radix-ui/react-label`, `@radix-ui/react-select`, `@radix-ui/react-slot` - unstyled accessible primitives underlying shadcn/ui components (`src/components/ui`)
- `class-variance-authority`, `clsx`, `tailwind-merge` - class name composition utilities for the shadcn/ui component system
- `lucide-react` ^0.400.0 - icon set
- `web-vitals` ^2.1.4 - performance metrics reporting

## Configuration

**Environment:**
- No `.env` files present in repo (none found via `.env*` glob); `.gitignore` reserves `.env.local`, `.env.development.local`, `.env.test.local`, `.env.production.local` for future use
- Firebase client config is **hardcoded directly** in `src/lib/firebase.js` (apiKey, authDomain, projectId, storageBucket, messagingSenderId, appId, measurementId) rather than sourced from environment variables — this is common for Firebase web apps since these values are not secret, but note it is not environment-configurable per deployment target

**Build:**
- `package.json` scripts: `start` (dev server), `build` (production bundle), `test` (Jest via react-scripts), `eject` (not used)
- `tailwind.config.js` - Tailwind theme/plugin config (dark mode via class, shadcn/ui CSS variables)
- `postcss.config.js` - PostCSS plugin pipeline (tailwindcss, autoprefixer)
- `components.json` - shadcn/ui codegen config (style: new-york, base color: slate, aliases: `@/components`, `@/lib/utils`, `@/components/ui`)
- ESLint config inlined in `package.json` (`extends: ["react-app", "react-app/jest"]`) - no standalone `.eslintrc`
- `browserslist` targets defined in `package.json` (production vs development browser support)

## Platform Requirements

**Development:**
- Node.js + npm
- Firebase CLI (for local emulation/deploys) implied by `firebase.json`, `.firebaserc`, `firestore.rules`, `firestore.indexes.json`, `storage.rules`

**Production:**
- Firebase Hosting/Firestore/Storage project `personal-finance-tool-3f441` (see `.firebaserc`)
- Firestore database region `nam5` (`firebase.json`)
- Static SPA build (`npm run build` output in `/build`, gitignored) deployed to Firebase Hosting (inferred from `firebase.json` presence; no explicit `hosting` block currently configured, only `firestore`)

---

*Stack analysis: 2026-07-11*
