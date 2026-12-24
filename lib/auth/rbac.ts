/**
 * WASL Commerce — Role-Based Access Control (RBAC) Matrix
 * All authorization checks must be enforced server-side and reinforced by PostgreSQL RLS.
 */

export type MerchantRole =
  | "business_owner"
  | "store_manager"
  | "sales_manager"
  | "inventory_manager"
  | "warehouse_employee"
  | "order_processor"
  | "marketing_manager"
  | "readonly_analyst";

export type Permission =
  | "merchant:manage"
  | "members:manage"
  | "stores:read"
  | "stores:write"
  | "products:read"
  | "products:write"
  | "inventory:read"
  | "inventory:write"
  | "orders:read"
  | "orders:write"
  | "customers:read"
  | "customers:write"
  | "suppliers:read"
  | "suppliers:write"
  | "marketing:read"
  | "marketing:write"
  | "analytics:read"
  | "logistics:read"
  | "logistics:write";

const ALL_PERMISSIONS: Permission[] = [
  "merchant:manage",
  "members:manage",
  "stores:read",
  "stores:write",
  "products:read",
  "products:write",
  "inventory:read",
  "inventory:write",
  "orders:read",
  "orders:write",
  "customers:read",
  "customers:write",
  "suppliers:read",
  "suppliers:write",
  "marketing:read",
  "marketing:write",
  "analytics:read",
  "logistics:read",
  "logistics:write",
];

export const ROLE_PERMISSIONS: Record<MerchantRole, readonly Permission[]> = {
  business_owner: ALL_PERMISSIONS,
  store_manager: [
    "stores:read",
    "stores:write",
    "products:read",
    "products:write",
    "inventory:read",
    "orders:read",
    "orders:write",
    "customers:read",
    "customers:write",
    "marketing:read",
    "marketing:write",
    "analytics:read",
    "logistics:read",
    "logistics:write",
  ],
  sales_manager: [
    "stores:read",
    "products:read",
    "orders:read",
    "orders:write",
    "customers:read",
    "customers:write",
    "analytics:read",
  ],
  inventory_manager: [
    "products:read",
    "inventory:read",
    "inventory:write",
    "suppliers:read",
    "suppliers:write",
    "analytics:read",
  ],
  warehouse_employee: ["products:read", "inventory:read", "inventory:write"],
  order_processor: ["orders:read", "orders:write", "customers:read", "logistics:read"],
  marketing_manager: [
    "stores:read",
    "products:read",
    "marketing:read",
    "marketing:write",
    "customers:read",
    "analytics:read",
  ],
  readonly_analyst: [
    "stores:read",
    "products:read",
    "inventory:read",
    "orders:read",
    "customers:read",
    "analytics:read",
  ],
};

export function hasPermission(
  role: MerchantRole,
  permission: Permission,
  customPermissions: Permission[] = []
): boolean {
  if (ROLE_PERMISSIONS[role].includes(permission)) {
    return true;
  }
  return customPermissions.includes(permission);
}
