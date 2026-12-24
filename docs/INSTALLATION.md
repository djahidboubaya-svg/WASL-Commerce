# Installation Guide (Windows)

## Prerequisites

- **Node.js**: v20.x or v22.x LTS
- **npm**: v10.x+
- **Git**: Latest stable for Windows
- **Supabase Account**: A **brand-new, dedicated** Supabase project for WASL Commerce (never reuse another project's database or keys).

## Step-by-Step Setup (Windows PowerShell)

1. Navigate to the independent project folder:
   ```powershell
   cd C:\Users\bouba\OneDrive\Desktop\WASL-Commerce
   ```

2. Initialize an independent Git repository:
   ```powershell
   git init
   git branch -M main
   ```

3. Install dependencies:
   ```powershell
   npm install
   ```

4. Create your local environment file:
   ```powershell
   Copy-Item .env.example .env.local
   ```
   Fill in your dedicated WASL Commerce Supabase URL, Anon Key, Service Role Key, and PostgreSQL connection strings.

5. Apply the database schema and RLS policies in your Supabase SQL Editor (in order):
   - `supabase/migrations/0001_initial_schema.sql`
   - `supabase/policies/0001_rls_policies.sql`

6. Generate Prisma Client:
   ```powershell
   npm run db:generate
   ```

7. Verify TypeScript, unit tests, and production build:
   ```powershell
   npm run typecheck
   npm run test
   npm run build
   ```

8. Start the development server:
   ```powershell
   npm run dev
   ```
   Open `http://localhost:3000` and verify `/api/health`.
