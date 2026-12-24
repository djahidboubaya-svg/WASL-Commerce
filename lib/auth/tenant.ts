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
      "merchant_id, role, custom_permissions, assigned_store_ids, assigned_branch_ids, merchants(business_name, status)"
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

  const merchantRelation = membership.merchants as
    | { business_name?: string; status?: string }
    | { business_name?: string; status?: string }[]
    | null;
  const merchantRecord = Array.isArray(merchantRelation)
    ? merchantRelation[0]
    : merchantRelation;

  if (merchantRecord?.status === "suspended") {
    throw new AuthorizationError(
      "This merchant workspace has been suspended. Please contact platform support.",
      403
    );
  }

  if (
    options?.requiredPermission &&
    !hasPermission(role, options.requiredPermission, customPermissions)
  ) {
    throw new AuthorizationError(
      `Missing required permission: ${options.requiredPermission}`,
      403
    );
  }

  const merchantName = merchantRecord?.business_name ?? "Merchant Workspace";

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

/**
 * Verifies that a store belongs to the authenticated merchant tenant.
 * Prevents cross-tenant store_id injection across products, categories, and delivery zones.
 */
export async function assertStoreBelongsToMerchant(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  storeId: string,
  merchantId: string
): Promise<void> {
  const { data: store, error } = await supabase
    .from("stores")
    .select("id")
    .eq("id", storeId)
    .eq("merchant_id", merchantId)
    .maybeSingle();

  if (error || !store) {
    throw new AuthorizationError(
      "Store not found or does not belong to this merchant workspace.",
      403
    );
  }
}
