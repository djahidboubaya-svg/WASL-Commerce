import React from "react";
import { redirect } from "next/navigation";
import { requirePlatformAdmin } from "@/lib/auth/admin";
import { AuthorizationError } from "@/lib/auth/tenant";
import { AdminPanelView } from "@/components/admin/AdminPanelView";

export default async function AdminPage() {
  let admin;
  try {
    admin = await requirePlatformAdmin();
  } catch (err) {
    if (err instanceof AuthorizationError) {
      redirect(err.statusCode === 401 ? "/login" : "/dashboard");
    }
    throw err;
  }

  return <AdminPanelView adminEmail={admin.email} />;
}
