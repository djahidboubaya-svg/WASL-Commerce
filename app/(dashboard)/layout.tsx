import React from "react";
import { redirect } from "next/navigation";
import { isCurrentUserPlatformAdmin } from "@/lib/auth/admin";
import { AuthorizationError, requireTenantContext } from "@/lib/auth/tenant";
import { DashboardShell } from "@/components/dashboard/DashboardShell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let tenant;
  try {
    tenant = await requireTenantContext();
  } catch (err) {
    if (err instanceof AuthorizationError) {
      redirect("/login");
    }
    throw err;
  }

  const isSuperAdmin = await isCurrentUserPlatformAdmin();

  return (
    <DashboardShell
      merchantName={tenant.merchantName}
      email={tenant.email}
      role={tenant.role}
      isSuperAdmin={isSuperAdmin}
    >
      {children}
    </DashboardShell>
  );
}
