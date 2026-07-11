# Phase 2 UI Design Contract

## 1. Copywriting
- **Form Labels**: "Amount", "Date", "Category", "Description"
- **Placeholders**: "0.00" for amount, "e.g. Groceries" for description.
- **Buttons**: "Save Transaction", "Add Transaction"
- **Titles**: "Recent Transactions", "Add Transaction"
- **Validation**: "Please fill in all fields" (Toast/Inline error)

## 2. Visuals
- **Form Elements**: Rounded input fields (`rounded-md`), subtle borders (`border-slate-200`), clear focus rings (`ring-slate-950`).
- **Icons**: Lucide icons (`Trash2` for delete). Category specific emojis or icons encapsulated in a circular avatar (`w-12 h-12 rounded-full`).
- **Containers**: Transaction list items use card styling (`bg-card rounded-xl shadow-sm border border-border`).

## 3. Color
- **Theme Support**: Full support for light and dark modes using Tailwind `dark:` variants.
- **Semantic Colors**: 
  - Expense Amounts: Red (`text-red-500`, `dark:text-red-400`)
  - Income Amounts: Green (`text-green-500`, `dark:text-green-400`)
- **Text Colors**: Default text is `text-slate-900` in light mode, `text-slate-50` in dark mode.
- **Accents**: Category avatars use dynamic background colors specific to the category.

## 4. Typography
- **Headings**: `text-lg font-semibold` for section titles (e.g., "Recent Transactions").
- **List Items**: `font-medium` for transaction descriptions, `text-sm text-muted-foreground` for dates and categories.
- **Inputs**: Standard `text-sm` for inputs and labels.

## 5. Spacing
- **Layouts**: Standardized padding (`p-4`, `p-6`) for containers.
- **Form Layout**: Vertical spacing (`space-y-4` between blocks, `space-y-2` within input groups).
- **Flexbox Spacing**: `space-x-4` for horizontal item groups (e.g., inside transaction cards).

## 6. Experience Design
- **Slide-out Panel**: The "Add Transaction" form appears via a responsive side-sheet, rather than navigating to a new page or a standard modal.
- **Animations**: `framer-motion` manages the panel sliding in/out seamlessly (`spring` physics). List items animate on mount and exit, ensuring smooth layout shifts when adding or removing items.
- **Interactions**: Hover states on buttons (`hover:bg-slate-900/90`) and delete icons (`hover:text-red-500 hover:bg-red-50`).
