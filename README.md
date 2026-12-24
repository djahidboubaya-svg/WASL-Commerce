# WASL Commerce

**تجارتك. شبكتك. نموك.**

WASL Commerce is an original, standalone Algerian digital commerce and commercial management ecosystem built for merchants, retailers, wholesalers, distributors, and multi-warehouse businesses across Algeria's 58 wilayas.

## Core Principles

- **100% Independent Product**: Operates completely standalone with its own Git repository, Supabase project, PostgreSQL database, environment variables, and deployment. Does not depend on WASL Delivery.
- **Original Identity & Architecture**: Built from scratch with an original brand identity, RTL-first Arabic interface, full French localization, and modular TypeScript architecture.
- **Multi-Tenant Security**: Enforced at both the application server layer (`requireTenantContext`) and PostgreSQL Row Level Security (RLS).
- **Future Logistics Integration**: Prepared via an isolated `DeliveryProvider` adapter interface and `MockDeliveryProvider` so WASL Delivery can be connected in a future phase without modifying the commercial core.

## Current Status: Phase 1 — Foundation

Phase 1 delivers:
- Next.js 15 (App Router) + TypeScript + Tailwind CSS foundation.
- Original WASL Commerce design system (3 tokenized themes, default: Atlas Obsidian & Emerald) and SVG brand mark.
- Native Arabic (RTL), French (LTR), and English (LTR) localization layer.
- Normalized multi-tenant PostgreSQL schema (`supabase/migrations/0001_initial_schema.sql`), RLS policies (`supabase/policies/0001_rls_policies.sql`), and Prisma schema (`prisma/schema.prisma`).
- Supabase SSR authentication, server-side RBAC matrix (8 merchant roles), and tenant isolation middleware.
- `DeliveryProvider` contract and `MockDeliveryProvider` sandbox implementation.

## Quick Start (Windows PowerShell)

See [docs/INSTALLATION.md](docs/INSTALLATION.md) for full setup instructions.

```powershell
git init
npm install
Copy-Item .env.example .env.local
npm run typecheck
npm run test
npm run dev
```

## Documentation Index

- [Installation Guide](docs/INSTALLATION.md)
- [Technical Architecture](docs/ARCHITECTURE.md)
- [Database Architecture](docs/DATABASE_ARCHITECTURE.md)
- [Security & Multi-Tenant Isolation](docs/SECURITY.md)
- [Originality & Design Decisions](docs/ORIGINALITY_AND_DESIGN_DECISIONS.md)
- [Future WASL Delivery Integration](docs/FUTURE_WASL_DELIVERY_INTEGRATION.md)
- [Third-Party Licenses](docs/THIRD_PARTY_LICENSES.md)
