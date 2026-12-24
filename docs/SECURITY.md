# Security & Multi-Tenant Isolation — WASL Commerce

## Threat Model & Controls

1. **Cross-Tenant Data Leakage (IDOR)**
   - **Control 1 (Database)**: PostgreSQL RLS is enabled on all 34 tables (`supabase/policies/0001_rls_policies.sql`). Policies verify `public.is_member_of_merchant(merchant_id)` using `auth.uid()`.
   - **Control 2 (Server)**: `requireTenantContext()` in `lib/auth/tenant.ts` always derives `merchantId` and `role` from the server-verified Supabase session and `merchant_members` table.
2. **Privilege Escalation**
   - 8 granular merchant roles (`business_owner` down to `readonly_analyst`) defined in `lib/auth/rbac.ts`.
   - Destructive deletes at the DB level require `business_owner` or `store_manager` role (or `super_admin`).
3. **Secret Exposure**
   - `SUPABASE_SERVICE_ROLE_KEY` is used exclusively inside server-only modules (`lib/supabase/server.ts`) and never prefixed with `NEXT_PUBLIC_`.
4. **HTTP & Input Hardening**
   - Strict security headers (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`) configured in `next.config.ts`.
   - All API request payloads are validated with `zod`.
5. **Auditability**
   - Critical security and commercial actions are recorded in `activity_logs`.
