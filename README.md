# ZenFinance

ZenFinance is a modern personal finance manager built with Next.js, TypeScript, Supabase, and a custom glass/linear UI. It combines server-backed finance data with client-local planning and habit features, giving you a single workspace for transactions, budgets, salary planning, subscriptions, loans, and spending insights.

# Live website - https://zen-finance-flax.vercel.app

The project is designed around three goals:

- clarity: fast access to balances, recent activity, trends, and category-level spend
- automation: smart categorization, recurring transaction support, salary allocation, reminders
- usability: responsive layout, polished transitions, light/dark theme support, worldwide currency display

## What The App Includes

ZenFinance currently ships with these core product areas:

- Dashboard
  Shows total net worth, monthly income, monthly spending, a net-worth sparkline, and a 30-day spending chart.

- Transactions
  Full transaction feed with search, category filter, type filter, grouped-by-date rendering, and delete actions.

- Expenses
  A dedicated expense-only view with its own summary cards and quick add flow.

- Budgets
  Monthly category budgets with usage tracking and color-coded progress states.

- Insights
  Donut and bar charts for spending distribution and income-vs-expense trends.

- Salary + Zen
  Salary-day deposit flow, 50/30/20-style allocation controls, recap modes, Zen streak logic, and a mock Zen Pro audit unlock.

- Planning Tabs
  Separate screens for loans, trips, gadgets, subscriptions, challenges, and profile/reset controls.

## Tech Stack

### Frontend

- Next.js 16.1.6
- React 19
- TypeScript
- Tailwind CSS 4
- Framer Motion
- Recharts
- Lucide React icons
- Radix UI primitives
- `class-variance-authority`, `clsx`, `tailwind-merge`

### Data Fetching And State

- TanStack Query for query caching, mutations, invalidation, and polling
- Local React state for form/dialog UI
- Browser `localStorage` for user-specific planner and preference data

### Backend And Auth

- Next.js App Router route handlers under `src/app/api`
- Supabase Auth for session and sign-in flows
- Supabase Postgres as the primary database
- `@supabase/ssr` for browser/server auth clients
- `@supabase/supabase-js` for admin and server access

### Database

- PostgreSQL via Supabase
- SQL schema stored in [`supabase/schema.sql`](/Users/tusharsingh/Downloads/ZenFinance/zenfinance-app/supabase/schema.sql)

### Tooling

- ESLint 9
- Next.js build pipeline
- npm scripts for dev, build, start, and lint

## Architecture Overview

ZenFinance is split into two major persistence layers:

### 1. Server-backed finance data

These records are fetched through authenticated API routes and stored in Supabase:

- transactions
- budgets

Server-side read/write logic lives in:

- [`src/lib/server/data-service.ts`](/Users/tusharsingh/Downloads/ZenFinance/zenfinance-app/src/lib/server/data-service.ts)
- [`src/app/api/transactions/route.ts`](/Users/tusharsingh/Downloads/ZenFinance/zenfinance-app/src/app/api/transactions/route.ts)
- [`src/app/api/transactions/[id]/route.ts`](/Users/tusharsingh/Downloads/ZenFinance/zenfinance-app/src/app/api/transactions/[id]/route.ts)
- [`src/app/api/budgets/route.ts`](/Users/tusharsingh/Downloads/ZenFinance/zenfinance-app/src/app/api/budgets/route.ts)
- [`src/app/api/budgets/[id]/route.ts`](/Users/tusharsingh/Downloads/ZenFinance/zenfinance-app/src/app/api/budgets/[id]/route.ts)
- [`src/app/api/dashboard/route.ts`](/Users/tusharsingh/Downloads/ZenFinance/zenfinance-app/src/app/api/dashboard/route.ts)
- [`src/app/api/reset/route.ts`](/Users/tusharsingh/Downloads/ZenFinance/zenfinance-app/src/app/api/reset/route.ts)

### 2. Browser-local planner and habit data

These features are stored per signed-in user in `localStorage`:

- salary engine settings
- subscription tracker state
- loans
- trip and gadget planner values
- Zen streak state
- audit/paywall unlock state
- profile avatar
- selected currency

The local state layer is managed by:

- [`src/lib/hooks/use-zen-state.ts`](/Users/tusharsingh/Downloads/ZenFinance/zenfinance-app/src/lib/hooks/use-zen-state.ts)
- [`src/lib/hooks/use-currency.ts`](/Users/tusharsingh/Downloads/ZenFinance/zenfinance-app/src/lib/hooks/use-currency.ts)
- [`src/lib/local-auth.ts`](/Users/tusharsingh/Downloads/ZenFinance/zenfinance-app/src/lib/local-auth.ts)

This split is intentional. Core financial records live in the database, while planner modules and habit systems remain lightweight and user-local.

## Application Flow

At runtime, the app works like this:

1. The root layout mounts the React Query provider.
2. The authenticated app layout wraps pages in the shared shell.
3. Supabase session state is read in the shell and mirrored into local user scope.
4. TanStack Query hooks call the route handlers.
5. Route handlers resolve the current Supabase user and perform scoped reads/writes.
6. Charts and cards derive dashboard and insight data from the transaction dataset.

Relevant bootstrap files:

- [`src/app/layout.tsx`](/Users/tusharsingh/Downloads/ZenFinance/zenfinance-app/src/app/layout.tsx)
- [`src/components/providers.tsx`](/Users/tusharsingh/Downloads/ZenFinance/zenfinance-app/src/components/providers.tsx)
- [`src/lib/query-client.ts`](/Users/tusharsingh/Downloads/ZenFinance/zenfinance-app/src/lib/query-client.ts)
- [`src/app/(app)/layout.tsx`](/Users/tusharsingh/Downloads/ZenFinance/zenfinance-app/src/app/(app)/layout.tsx)
- [`src/components/app-shell.tsx`](/Users/tusharsingh/Downloads/ZenFinance/zenfinance-app/src/components/app-shell.tsx)

## Current Pages

Authenticated app routes:

- `/`
  Main dashboard

- `/transactions`
  Full mixed transaction feed

- `/expenses`
  Expense-only transaction workspace

- `/budgets`
  Budget management and limit tracking

- `/insights`
  Category distribution and income/expense trend charts

- `/zen-lab`
  Salary engine and Zen habit workspace

- `/loans`
  Loan tracker

- `/subscriptions`
  Subscription tracker

- `/trips`
  Trip planner

- `/gadgets`
  Gadget planner

- `/challenges`
  Challenge and retention-oriented feature area

- `/profile`
  Account display and reset controls

Public route:

- `/login`
  Email/password, OTP-based signup/reset flow, and Google sign-in entry point

## API Surface

ZenFinance currently exposes a small REST-style API through Next.js route handlers.

### Transactions

- `GET /api/transactions`
  Returns the current user’s transactions. Supports `search`, `category`, and `type` query params.

- `POST /api/transactions`
  Creates a transaction.

- `PATCH /api/transactions/:id`
  Updates a transaction.

- `DELETE /api/transactions/:id`
  Deletes a transaction.

### Budgets

- `GET /api/budgets`
  Returns the current user’s budgets with usage stats.

- `POST /api/budgets`
  Creates a budget.

- `PATCH /api/budgets/:id`
  Updates a budget.

- `DELETE /api/budgets/:id`
  Deletes a budget.

### Dashboard

- `GET /api/dashboard`
  Returns aggregate metrics derived from transactions.

### Reset

- `DELETE /api/reset`
  Clears the current user’s server-backed finance data.

## Database Schema

The Supabase schema is defined in [`supabase/schema.sql`](/Users/tusharsingh/Downloads/ZenFinance/zenfinance-app/supabase/schema.sql).

### Tables

- `profiles`
  Basic user profile metadata: `id`, `email`, `full_name`, `avatar_url`, timestamps

- `transactions`
  Finance entries with amount, category, date, type, description, notes, recurring fields, and `user_id`

- `budgets`
  Monthly category budgets scoped by `user_id`

### Indexes

- transaction lookup by `(user_id, date desc)`
- transaction lookup by `(user_id, category)`
- budget lookup by `user_id`

## Currency Model

The app supports:

- USD
- INR
- EUR
- GBP
- JPY
- AUD
- CAD
- SGD
- AED

Important detail:

- transaction and budget amounts are normalized into a canonical USD-based value before being stored server-side
- display values are converted back into the currently selected currency
- salary/planner modules in `useZenState` are modeled in INR and converted for display where needed

Currency utilities live in:

- [`src/lib/currency.ts`](/Users/tusharsingh/Downloads/ZenFinance/zenfinance-app/src/lib/currency.ts)
- [`src/lib/hooks/use-currency.ts`](/Users/tusharsingh/Downloads/ZenFinance/zenfinance-app/src/lib/hooks/use-currency.ts)

## Auth Model

ZenFinance uses Supabase Auth.

Current login flows include:

- email + password sign-in
- OTP-based account creation
- OTP-based password reset
- Google OAuth sign-in

Auth client helpers:

- [`src/lib/supabase/client.ts`](/Users/tusharsingh/Downloads/ZenFinance/zenfinance-app/src/lib/supabase/client.ts)
- [`src/lib/supabase/server.ts`](/Users/tusharsingh/Downloads/ZenFinance/zenfinance-app/src/lib/supabase/server.ts)
- [`src/lib/supabase/admin.ts`](/Users/tusharsingh/Downloads/ZenFinance/zenfinance-app/src/lib/supabase/admin.ts)
- [`src/lib/server/request-user.ts`](/Users/tusharsingh/Downloads/ZenFinance/zenfinance-app/src/lib/server/request-user.ts)

Environment sanitization and placeholder detection are handled in:

- [`src/lib/supabase/config.ts`](/Users/tusharsingh/Downloads/ZenFinance/zenfinance-app/src/lib/supabase/config.ts)

## Smart Product Features

The project includes several business-logic features beyond basic CRUD:

- automatic transaction categorization
  Merchant strings are mapped into categories in [`src/lib/categorization.ts`](/Users/tusharsingh/Downloads/ZenFinance/zenfinance-app/src/lib/categorization.ts)

- recurring transaction support
  Transactions can be marked recurring with a monthly interval

- salary day deposit flow
  Salary can be injected as an income transaction from the Salary + Zen workspace

- allocation engine
  Salary is split into needs, wants, and savings using a slider-driven ratio model

- Zen streak and score
  Non-essential expense detection contributes to daily habit logic

- premium/paywall stub
  The Zen Audit unlock flow is present as a mock monetization path

- notifications and recommendations
  The app builds contextual reminder cards from spending, budgets, goals, subscriptions, and loans

## UI And Design System

The visual language is custom rather than framework-default.

Key design choices:

- glassmorphism / linear-inspired card surfaces
- rounded corners and high-contrast accents
- theme toggle with light mode default
- motion-driven page and component transitions
- responsive sidebar shell for desktop and mobile
- chart empty states and resilient rendering for fresh accounts

UI primitives live under:

- [`src/components/ui`](/Users/tusharsingh/Downloads/ZenFinance/zenfinance-app/src/components/ui)

Shared feature components live under:

- [`src/components`](/Users/tusharsingh/Downloads/ZenFinance/zenfinance-app/src/components)

Global styling lives in:

- [`src/app/globals.css`](/Users/tusharsingh/Downloads/ZenFinance/zenfinance-app/src/app/globals.css)

## Local Development

### Prerequisites

- Node.js 20 or newer recommended
- npm
- A Supabase project

### Install

```bash
npm install
```

### Configure Environment

Create `.env.local` in the project root.

You can start from:

```bash
cp .env.example .env.local
```

Required variables:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```

### Prepare The Database

Run the SQL in [`supabase/schema.sql`](/Users/tusharsingh/Downloads/ZenFinance/zenfinance-app/supabase/schema.sql) inside the Supabase SQL editor.

### Run The App

```bash
npm run dev
```

Open:

[http://localhost:3000](http://localhost:3000)

### Production Build

```bash
npm run build
npm start
```

### Run In VS Code

1. Open the folder `/Users/tusharsingh/Downloads/ZenFinance/zenfinance-app` in VS Code.
2. Open the integrated terminal.
3. Run `npm install`.
4. Run `npm run dev`.
5. Visit [http://localhost:3000](http://localhost:3000).

## Supabase Setup Notes

For the app to work end-to-end, configure these in your Supabase dashboard:

- email auth
- Google provider if you want Google sign-in
- OTP / email templates if you want signup and reset email delivery
- site URL and redirect URLs for local and deployed environments

This project expects:

- browser auth via `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- server writes via `SUPABASE_SERVICE_ROLE_KEY`

Keep the service role key server-only. Do not expose it to the browser.

## Project Structure

```text
zenfinance-app/
├── supabase/
│   └── schema.sql
├── src/
│   ├── app/
│   │   ├── (app)/
│   │   │   ├── budgets/
│   │   │   ├── challenges/
│   │   │   ├── expenses/
│   │   │   ├── gadgets/
│   │   │   ├── insights/
│   │   │   ├── loans/
│   │   │   ├── profile/
│   │   │   ├── subscriptions/
│   │   │   ├── transactions/
│   │   │   ├── trips/
│   │   │   ├── zen-lab/
│   │   │   ├── layout.tsx
│   │   │   └── page.tsx
│   │   ├── api/
│   │   ├── layout.tsx
│   │   ├── login/
│   │   └── globals.css
│   ├── components/
│   │   ├── charts/
│   │   └── ui/
│   └── lib/
│       ├── hooks/
│       ├── server/
│       └── supabase/
├── package.json
└── README.md
```

## npm Scripts

- `npm run dev`
  Starts the local development server

- `npm run build`
  Creates a production build

- `npm start`
  Runs the production build

- `npm run lint`
  Runs ESLint

## Important Implementation Notes

- authenticated server routes return `401` when there is no valid Supabase session
- chart components include empty-state fallbacks so fresh accounts do not render broken graphs
- auth and local planner state are scoped by the signed-in user email
- profile avatars are stored per user in local storage
- query caching is account-aware to avoid cross-user data leakage during account switches

## Current Limitations

- exchange rates are hardcoded, not live market rates
- loans, subscriptions, goals, salary engine, and Zen streaks are stored in browser local storage, not in Supabase
- the `profiles` table exists in schema, but profile management is still minimal in the app layer
- premium audit unlock is a mock flow and not connected to a real payment provider
- database security policies are not defined in `schema.sql`; if you deploy this publicly, add RLS policies appropriate to your data model

## Suggested Next Improvements

- move planner and Zen state into Supabase tables for cross-device persistence
- add row-level security policies and migration files
- replace fixed currency rates with a server-fetched FX service
- add tests for API routes, auth flows, and local state reducers
- introduce proper profile synchronization with the `profiles` table

## Verification

The project has been checked with:

```bash
npm run lint
npm run build
```

Both should pass when the environment is configured correctly.
