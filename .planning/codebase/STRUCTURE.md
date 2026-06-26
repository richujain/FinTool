---
last_mapped_date: 2026-06-26
---

# Codebase Structure

## Directory Layout

```
src/
├── components/          # React components
│   ├── features/        # Domain-specific functional blocks
│   │   ├── AddTransactionPanel.js
│   │   └── TransactionList.js
│   ├── layout/          # Page layout structures
│   │   ├── AppLayout.js
│   │   ├── BottomNav.js
│   │   └── Sidebar.js
│   └── ui/              # Reusable generic UI primitives
│       ├── button.js
│       ├── input.js
│       ├── label.js
│       ├── select.js
│       └── sheet.js
├── constants/           # Static constants (e.g., categories)
├── context/             # React Context providers (AppContext)
├── lib/                 # Utility libraries (e.g., Tailwind class merging)
├── utils/               # Helper functions (e.g., storage API wrappers)
├── App.js               # Root application component
└── index.js             # Webpack entry point
```

## Key Files & Locations
- **`src/App.js`**: The main routing and composition hub. Contains the `AppProvider` and renders the Dashboard layout.
- **`src/context/AppContext.js`**: The state engine for the application, initializing and persisting local storage.
- **`src/components/ui/sheet.js`**: A critical layout component providing the native-like slide-out animation for forms.

## Naming Conventions
- **PascalCase**: Used for all React Components (e.g., `TransactionList.js`). Note that some UI primitives use `lowercase.js` which is slightly non-standard but functional.
- **camelCase**: Used for all utility functions, constants, and hooks (e.g., `useAppContext`, `addTransaction`).
