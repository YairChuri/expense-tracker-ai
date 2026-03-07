# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # Start dev server at http://localhost:3000
npm run build    # Production build (also validates TypeScript + lint)
npm run lint     # ESLint
npx tsc --noEmit # Type-check only
```

## Architecture

**Next.js 14 App Router** with `src/` directory structure. All pages are Client Components (`'use client'`) because the app uses `localStorage` for persistence — there is no backend or API layer.

### Data flow

```
localStorage  ←→  src/lib/storage.ts  ←→  src/hooks/useExpenses.ts  →  pages/components
```

- `src/lib/storage.ts` — raw CRUD against `localStorage` (key: `expense_tracker_data`)
- `src/hooks/useExpenses.ts` — the single source of truth for components; holds `expenses` state, exposes CRUD functions that write to storage then re-read to sync state, and handles client-side filtering
- Pages call the hook and pass data/callbacks down to components

### Key types (`src/lib/types.ts`)

- `Expense` — `{ id, date (YYYY-MM-DD), amount, category, description, createdAt, updatedAt }`
- `Category` — union of `'Food' | 'Transportation' | 'Entertainment' | 'Shopping' | 'Bills' | 'Other'`
- `ExpenseFilters` — `{ search, category, dateFrom, dateTo }` — used in `useExpenses` to derive `filteredExpenses`

### Pages

| Route | File | Purpose |
|-------|------|---------|
| `/` | `app/page.tsx` | Dashboard — summary cards, charts, recent 5 expenses |
| `/expenses` | `app/expenses/page.tsx` | Full list with filter bar and CSV export |
| `/add` | `app/add/page.tsx` | Add expense form |
| `/edit/[id]` | `app/edit/[id]/page.tsx` | Edit expense form (loads from storage by id) |

### Components

- `ExpenseForm` — shared form for add/edit; handles validation, category picker, success animation, and redirects
- `ExpenseItem` — single row with hover-reveal edit/delete actions
- `SummaryCards` — 4 stat cards (total, monthly, daily avg, top category) computed from `expenses`
- `SpendingChart` — Recharts `PieChart` (by category) + `BarChart` (6-month trend); uses `getCategoryChartData` / `getMonthlyTrendData` from `src/lib/utils.ts`
- `FilterBar` — search input + category select + date range inputs; all state lives in the parent via `useExpenses`
- `DeleteModal` — confirmation dialog rendered at page level, triggered by `onDelete(id)` callback

### Utilities (`src/lib/utils.ts`)

Pure functions for formatting, aggregation, and export. `exportToCSV` builds a Blob and triggers a download client-side.

## Styling

Tailwind CSS with an indigo/gray palette. No custom `tailwind.config` extensions — all design uses default Tailwind classes. Recharts components are wrapped in `ResponsiveContainer` for responsive sizing.
