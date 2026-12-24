import React from "react";
import { redirect } from "next/navigation";
import { ShieldCheck, Layers, Lock } from "lucide-react";
import { requireTenantContext, AuthorizationError } from "@/lib/auth/tenant";
import { WaslLogo } from "@/components/brand/WaslLogo";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

export default async function DashboardPage() {
  let tenant;
  try {
    tenant = await requireTenantContext();
  } catch (err) {
    if (err instanceof AuthorizationError) {
      redirect("/login");
    }
    throw err;
  }

  return (
    <div className="min-h-screen bg-canvas">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <WaslLogo size="sm" />
          <div className="flex items-center gap-3">
            <Badge variant="brand">
              <ShieldCheck className="h-3.5 w-3.5" />
              RLS Isolated
            </Badge>
            <span className="text-xs font-medium text-ink-muted">
              {tenant.email}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-ink">{tenant.merchantName}</h1>
            <p className="text-sm text-ink-muted">
              Tenant ID: <code className="font-mono text-xs">{tenant.merchantId}</code> • Role:{" "}
              <code className="font-mono text-xs">{tenant.role}</code>
            </p>
          </div>
          <Badge variant="sky">Phase 1 — Foundation Verified</Badge>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lock className="h-4 w-4 text-brand" />
                Tenant Isolation & RBAC Active
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-ink-muted leading-relaxed">
              Your session is verified server-side against PostgreSQL{" "}
              <code className="font-mono text-xs">merchant_members</code> and enforced
              by Row Level Security policies. No cross-tenant queries are permitted.
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-brand" />
                Next Phase: Commercial Core (Phase 2)
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-ink-muted leading-relaxed">
              Upon Phase 1 approval, Phase 2 activates Business Center widgets,
              Store Management, Product Catalog, Categories, and Variants.
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
