---
last_mapped_date: 2026-06-26
---

# Code Conventions

## Code Style
- **Components**: Arrow functions or standard `function Component()` syntax are both used, but standard `export default function` is preferred for root exports.
- **Hooks**: Custom hooks must start with `use` (e.g., `useAppContext`).
- **Styling**: Tailwind CSS is used exclusively for styling. Class names are often composed using a `cn()` utility (`clsx` + `tailwind-merge`) to allow conditional class overrides without conflicts.

## UI Patterns
- **Primitive Wrapping**: HTML elements are wrapped in `React.forwardRef` when exported as UI primitives (e.g., `Input`, `Label`) to ensure refs pass correctly to DOM nodes, enabling accessibility and composition.
- **Icons**: `lucide-react` is the single source of truth for iconography. Avoid using raw SVGs or emojis when a Lucide icon is applicable.
- **Animations**: Prefer `framer-motion` `AnimatePresence` for components that mount/unmount (e.g., dropdowns, list items, sheets).

## Error Handling
- **Form Validation**: Currently relies on native browser alerts (e.g., `alert("Please fill in all fields")`). This is a known technical debt item that should be replaced with a proper Toast/Notification system.
- **Safe Rendering**: Conditional rendering is used to prevent null pointer exceptions (e.g., `transactions.length === 0` rendering a fallback).
