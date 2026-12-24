import React from "react";
import { redirect } from "next/navigation";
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

  return (
    <DashboardShell
      merchantName={tenant.merchantName}
      email={tenant.email}
      role={tenant.role}
    >
      {children}
    </DashboardShell>
  );
}
