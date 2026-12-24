# Technical Architecture — WASL Commerce

## Layered Modular Design

WASL Commerce separates concerns into strict architectural layers so business logic never leaks into UI components and external integrations never couple to the commercial core:

1. **Presentation Layer (`app/`, `components/`)**:
   - Next.js 15 App Router with Server Components by default and Client Components only for interactive forms/state.
   - Arabic-first native RTL layout with French and English support (`locales/`, `lib/i18n/`).
2. **Domain & Application Services Layer (`modules/`, `services/`)**:
   - Isolated commercial modules: `business-center`, `stores`, `products`, `inventory`, `orders`, `customers`, `suppliers`, `marketing`, `analytics`, `logistics`, `subscriptions`.
   - Every mutation validates input with Zod and verifies tenant authorization before touching the database.
3. **Security & Identity Layer (`lib/auth/`, `lib/supabase/`, `middleware.ts`)**:
   - `@supabase/ssr` cookie-based sessions refreshed via Next.js middleware.
   - `requireTenantContext()` resolves verified `merchant_id` and `role` from PostgreSQL, ignoring any untrusted client-supplied tenant IDs.
4. **Data Persistence Layer (`supabase/`, `prisma/`)**:
   - Normalized PostgreSQL schema with strict foreign keys, check constraints, idempotency keys, and Row Level Security (RLS) on every tenant table.
5. **External Integration Boundary (`integrations/delivery/`)**:
   - `DeliveryProvider` TypeScript interface decoupled from Orders.
   - `MockDeliveryProvider` active during development (Phases 1–6).
   - Future WASL Delivery adapter plugs in without modifying core order or inventory workflows.

## Key Engineering Decisions

- **Commercial Orders vs. Logistics Shipments**: Orders (`orders`) track commercial lifecycle (`new` → `confirmed` → `preparing` → `delivered`/`cancelled`/`returned`), whereas `shipments` track carrier execution independently.
- **No Unverified Claims**: Card payments and ad-pixel integrations remain disabled until verified provider credentials and tests exist. Cash on Delivery (COD) is the primary checkout method.
- **Cost-Efficient Hosting**: Designed for Render Web Services + Supabase Free/Pro tiers with pagination, indexed queries, and Next.js AVIF/WebP image optimization.
