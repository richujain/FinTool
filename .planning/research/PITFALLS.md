# Project Research — Pitfalls

## Common Mistakes
- **Local Storage Quota Limit**: Unlikely to hit the 5MB limit with text-only transactions, but worth noting if they add thousands of transactions.
- **Date Handling**: JavaScript dates can be tricky with timezones when filtering by month/year.
- **Performance with Animations**: Overusing animations on a large list of transactions can cause jank.

## Prevention
- Store dates as ISO strings (YYYY-MM-DD) and do simple string matching or use a lightweight library like `date-fns` for robust filtering.
- Use virtualization (e.g., `react-window`) if the transaction list gets extremely long, though likely not needed for MVP.
- Ensure Framer Motion is used for layout transitions and layout IDs to keep animations smooth without re-rendering unnecessarily.
