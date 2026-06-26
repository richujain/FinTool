---
status: testing
phase: 02-core-finance-engine
source: []
started: 2026-06-26T11:45:00+05:30
updated: 2026-06-26T11:45:00+05:30
---

## Current Test

number: 1
name: Manage Categories
expected: |
  1. Click "Manage Categories" on the Dashboard.
  2. The side panel opens and shows the default categories (Food, Rent, Salary, etc.).
  3. Enter a new Category name (e.g. "Travel"), select "Expense", and click Add.
  4. The new category appears in the list immediately.
awaiting: user response

## Tests

### 1. Manage Categories
expected: |
  1. Click "Manage Categories" on the Dashboard.
  2. The side panel opens and shows the default categories (Food, Rent, Salary, etc.).
  3. Enter a new Category name (e.g. "Travel"), select "Expense", and click Add.
  4. The new category appears in the list immediately.
result: pending

### 2. Manage Accounts
expected: |
  1. Click "Manage Accounts" on the Dashboard.
  2. Enter an Account Name (e.g. "Checking"), type "Checking", and Starting Balance of $1000.
  3. Click "Add Account". It appears in the list.
  4. Click the "Edit" pencil icon next to the balance, change it to $1100, and click the green checkmark.
  5. The balance updates to $1100.
result: pending

### 3. Add Transaction
expected: |
  1. Click "New Transaction".
  2. Choose "Expense", Amount $50.00.
  3. Select the "Checking" account and "Food" category.
  4. Click "Save Transaction".
  5. The side panel closes, and the transaction appears in the "Recent Transactions" list on the Dashboard.
result: pending

## Summary

total: 3
passed: 0
issues: 0
pending: 3
skipped: 0

## Gaps

