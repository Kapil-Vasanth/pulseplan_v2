# PulsePlan Finance

Personal finance forecasting app built with React, Tailwind CSS, shadcn-style UI components, Recharts, and Supabase.

## Features

- Supabase Auth email/password sign-in and sign-up
- Per-user Postgres transaction storage with row-level security
- Forecast windows from 12 months up to 10 years
- Dashboard metrics, forecast chart, scenario simulation, and alerts
- Add, edit, delete, and seed transactions
- In-app forecast assistant, CSV export, and light/dark theme

## Project structure

- `src/` React app, forecasting utilities, Supabase client, and reusable UI components
- `supabase/schema.sql` database schema plus RLS policies

## Run locally

1. Install dependencies:

```bash
npm install
```

2. Create a Supabase project.

3. In the Supabase SQL editor, run:

```sql
-- paste supabase/schema.sql
```

4. Copy `.env.example` to `.env.local` and fill in:

```bash
VITE_SUPABASE_URL=your-project-url
VITE_SUPABASE_ANON_KEY=your-anon-key
```

5. Start the frontend:

```bash
npm run dev
```

6. Sign up in the app and click `Load sample data` after logging in.

## Notes

- Forecast computation stays on the frontend so scenario edits update instantly.
- Stored transactions stay raw in Postgres; simulation changes are temporary and never overwrite the database until you edit real transactions from the table.
- If email confirmation is enabled in Supabase Auth, confirm the account before signing in.
