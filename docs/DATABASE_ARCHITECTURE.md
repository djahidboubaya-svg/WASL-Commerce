# Database Architecture — WASL Commerce

## Design Principles

- **Strict Multi-Tenant Ownership**: Every commercial table carries `merchant_id UUID NOT NULL REFERENCES public.merchants(id)`.
- **Defense-in-Depth**: Application-level RBAC is backed by PostgreSQL Row Level Security (RLS) on every table.
- **Financial & Stock Integrity**:
  - `inventory` enforces `CHECK (quantity_on_hand >= 0)` and `CHECK (quantity_reserved <= quantity_on_hand)` to prevent overselling.
  - Every stock change is logged in `inventory_movements`.
  - `orders` includes `UNIQUE (merchant_id, idempotency_key)` to prevent duplicate order creation.
  - `order_items` snapshots `unit_price_dzd` and `unit_cost_dzd` at purchase time so historical revenue, gross margin, and cost analytics remain accurate even if product prices change later.

## Entity Domains (34 Core Tables)

1. **Identity & Tenancy**: `users`, `organizations`, `merchants`, `merchant_members`.
2. **Subscriptions**: `subscription_plans` (seeded with Starter, Business, Enterprise), `subscriptions`.
3. **Structure**: `stores`, `store_settings`, `branches`, `warehouses`.
4. **Catalog**: `product_categories`, `products`, `product_images`, `product_variants`.
5. **Inventory**: `inventory`, `inventory_movements`, `stock_reservations`.
6. **CRM**: `customers`, `customer_addresses`.
7. **Delivery Config**: `delivery_methods`, `delivery_zones`.
8. **Orders**: `orders`, `order_items`, `order_status_history`.
9. **Marketing**: `promotions`, `promotion_usage`.
10. **Purchasing**: `suppliers`, `purchase_orders`, `purchase_order_items`.
11. **Logistics Adapter**: `delivery_integrations`, `shipments`, `shipment_events`, `integration_events`.
12. **Audit**: `activity_logs`.

## Data Retention & Deletion Policy

- **Merchant Deletion**: Cascading foreign keys remove tenant operational data when a merchant is permanently purged by a Super Admin after a retention hold.
- **Order Financial Records**: `orders` reference `stores` with `ON DELETE RESTRICT` so historical orders cannot be accidentally orphaned by deleting an active store.
- **Customer PII**: Stored exclusively within the owning merchant's tenant scope, protected by RLS, and never shared across merchants.
