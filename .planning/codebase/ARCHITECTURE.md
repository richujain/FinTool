---
last_mapped_date: 2026-06-26
---

# Architecture

## System Pattern
This is a Single Page Application (SPA) utilizing React with unidirectional data flow. 

## Architectural Layers
1. **Entry Point**: `src/index.js` boots the React application into `public/index.html`.
2. **Layout Shell**: `src/components/layout/AppLayout.js` handles the main application scaffold (Sidebar, Bottom Navigation, Main Content Window) ensuring responsive design across desktop and mobile devices.
3. **Feature Components**: Encapsulated logical blocks (e.g., `src/components/features/TransactionList.js` and `AddTransactionPanel.js`) that render domain-specific data and provide user interactions.
4. **UI Primitives**: Small, reusable, un-styled or heavily styled atoms (e.g., `src/components/ui/button.js`, `input.js`, `select.js`, `sheet.js`). These implement specific behaviors (like Framer Motion popovers) while remaining generic.
5. **State Layer**: The `AppContext` (`src/context/AppContext.js`) acts as the single source of truth for all domain entities (`transactions`, `categories`).

## Data Flow
- **Reads**: Feature components consume data via the `useAppContext` hook. 
- **Writes**: Features trigger update functions (e.g., `addTransaction`, `deleteTransaction`) exposed by the `useAppContext`. The context then updates internal state and synchronizes with `localStorage`.

## Design Philosophy
- **Component Colocation**: Features and UI primitives are decoupled. 
- **Premium Apple-like UI**: Heavy emphasis on glassmorphism, native-like interactions (slide-out sheets), and micro-animations via Framer Motion.
