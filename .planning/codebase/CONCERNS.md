---
last_mapped_date: 2026-06-26
---

# Codebase Concerns

## Technical Debt & Fragile Areas
1. **Form Validation**: Native `alert()` is being used in `src/components/features/AddTransactionPanel.js`. This breaks the premium UI feel and should be replaced with a custom Toast notification component.
2. **ESLint Warnings**: The build currently emits warnings regarding unused variables (e.g., `setCategories` in `AppContext.js`, `selectedCategory` in `AddTransactionPanel.js`) and accessibility issues (`jsx-a11y/heading-has-content` in `src/components/ui/sheet.js`). These need to be cleaned up to ensure a zero-warning build pipeline.
3. **Component Reusability**: The UI primitives (like `Select`) have tightly coupled layouts for the "Add Transaction" specifically, which might cause friction if reused in heavily different contexts.

## Security & Privacy
- **Local Storage Limitations**: Data is saved in plain text via `localStorage`. This is fine for MVP, but a production finance tracker may need encryption at rest or server-side synchronization with authentication.

## Performance
- **Client-Side Rendering**: The app currently uses pure CSR. If the transaction list grows to thousands of items, `TransactionList.js` will suffer from lag because there is no virtualization (e.g., `react-window`) implemented yet. Animations on large lists may also drop frames.
