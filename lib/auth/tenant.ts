import { createSupabaseServerClient } from "@/lib/supabase/server";
import { hasPermission, type MerchantRole, type Permission } from "./rbac";

export interface TenantContext {
  userId: string;
  email: string;
  merchantId: string;
  merchantName: string;
  role: MerchantRole;
  customPermissions: Permission[];
  assignedStoreIds: string[];
  assignedBranchIds: string[];
}

export class AuthorizationError extends Error {
  constructor(
    message: string,
    public readonly statusCode: 401 | 403 = 403
  ) {
    super(message);
    this.name = "AuthorizationError";
  }
}

/**
 * Resolves the authenticated user's verified merchant tenant context from the server session.
 * NEVER trusts a client-supplied merchant_id without verifying active membership in PostgreSQL.
 */
export async function requireTenantContext(options?: {
  merchantId?: string;
  requiredPermission?: Permission;
}): Promise<TenantContext> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new AuthorizationError("Authentication required.", 401);
  }

  let query = supabase
    .from("merchant_members")
    .select(
      "merchant_id, role, custom_permissions, assigned_store_ids, assigned_branch_ids, merchants(business_name)"
    )
    .eq("user_id", user.id)
    .eq("is_active", true);

  if (options?.merchantId) {
    query = query.eq("merchant_id", options.merchantId);
  }

  const { data: memberships, error: membershipError } = await query.limit(1);

  if (membershipError || !memberships || memberships.length === 0) {
    throw new AuthorizationError(
      "No active merchant workspace membership found for this user.",
      403
    );
  }

  const membership = memberships[0];
  const role = membership.role as MerchantRole;
  const customPermissions = (membership.custom_permissions ?? []) as Permission[];

  if (
    options?.requiredPermission &&
    !hasPermission(role, options.requiredPermission, customPermissions)
  ) {
    throw new AuthorizationError(
      `Missing required permission: ${options.requiredPermission}`,
      403
    );
  }

  const merchantRelation = membership.merchants as
    | { business_name?: string }
    | { business_name?: string }[]
    | null;
  const merchantName = Array.isArray(merchantRelation)
    ? merchantRelation[0]?.business_name ?? "Merchant Workspace"
    : merchantRelation?.business_name ?? "Merchant Workspace";

  return {
    userId: user.id,
    email: user.email ?? "",
    merchantId: membership.merchant_id,
    merchantName,
    role,
    customPermissions,
    assignedStoreIds: membership.assigned_store_ids ?? [],
    assignedBranchIds: membership.assigned_branch_ids ?? [],
  };
}
