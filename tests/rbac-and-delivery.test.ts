import { describe, it, expect } from "vitest";
import { hasPermission } from "@/lib/auth/rbac";
import {
  canTransitionOrderStatus,
  getAllowedNextOrderStatuses,
} from "@/lib/commercial/orders";
import { formatDzd, slugify } from "@/lib/commercial/helpers";
import { ALGERIA_WILAYAS } from "@/lib/commercial/wilayas";
import { MockDeliveryProvider } from "@/integrations/delivery/providers/mock/MockDeliveryProvider";

describe("RBAC Permission Matrix", () => {
  it("grants business_owner full merchant management permissions", () => {
    expect(hasPermission("business_owner", "merchant:manage")).toBe(true);
    expect(hasPermission("business_owner", "members:manage")).toBe(true);
    expect(hasPermission("business_owner", "inventory:write")).toBe(true);
  });

  it("restricts readonly_analyst from write actions", () => {
    expect(hasPermission("readonly_analyst", "analytics:read")).toBe(true);
    expect(hasPermission("readonly_analyst", "products:write")).toBe(false);
    expect(hasPermission("readonly_analyst", "orders:write")).toBe(false);
  });

  it("supports owner-granted custom permissions", () => {
    expect(hasPermission("warehouse_employee", "orders:read")).toBe(false);
    expect(
      hasPermission("warehouse_employee", "orders:read", ["orders:read"])
    ).toBe(true);
  });
});

describe("COD Order Lifecycle State Machine", () => {
  it("allows valid progression from new to confirmed and shipped", () => {
    expect(canTransitionOrderStatus("new", "pending_confirmation")).toBe(true);
    expect(canTransitionOrderStatus("new", "confirmed")).toBe(true);
    expect(canTransitionOrderStatus("confirmed", "preparing")).toBe(true);
    expect(canTransitionOrderStatus("ready_for_shipping", "shipped")).toBe(true);
    expect(canTransitionOrderStatus("shipped", "delivered")).toBe(true);
    expect(canTransitionOrderStatus("delivered", "returned")).toBe(true);
  });

  it("blocks invalid regressions or transitions out of terminal states", () => {
    expect(canTransitionOrderStatus("delivered", "new")).toBe(false);
    expect(canTransitionOrderStatus("cancelled", "confirmed")).toBe(false);
    expect(canTransitionOrderStatus("returned", "shipped")).toBe(false);
    expect(getAllowedNextOrderStatuses("cancelled")).toEqual([]);
    expect(getAllowedNextOrderStatuses("returned")).toEqual([]);
  });
});

describe("Commercial Helpers & 58 Algerian Wilayas", () => {
  it("contains all 58 unique Algerian wilayas from 01 to 58", () => {
    expect(ALGERIA_WILAYAS).toHaveLength(58);
    const codes = new Set(ALGERIA_WILAYAS.map((w) => w.code));
    expect(codes.size).toBe(58);
    expect(codes.has("01")).toBe(true);
    expect(codes.has("16")).toBe(true);
    expect(codes.has("58")).toBe(true);
  });

  it("formats DZD currency safely", () => {
    expect(formatDzd(null)).toBe("—");
    expect(formatDzd(4500)).toContain("DZD");
  });

  it("generates URL-safe slugs with fallback for Arabic-only names", () => {
    const slug = slugify("متجر الأناقة", "store");
    expect(slug).toMatch(/^store-[a-z0-9]+$/);
  });
});

describe("MockDeliveryProvider Contract", () => {
  it("creates a local mock shipment without external network calls", async () => {
    const provider = new MockDeliveryProvider();
    const res = await provider.createShipment({
      merchantId: "00000000-0000-0000-0000-000000000001",
      orderId: "00000000-0000-0000-0000-000000000002",
      orderNumber: "WC-2026-0001",
      recipientName: "Karim Benali",
      recipientPhone: "0550123456",
      wilayaCode: "16",
      communeName: "Hydra",
      address: "Rue Example",
      deliveryType: "home_delivery",
      codAmountDzd: 4500,
      declaredValueDzd: 4500,
    });

    expect(res.providerKey).toBe("mock");
    expect(res.trackingCode).toContain("WC-MOCK-16-");
    expect(res.status).toBe("created");
  });
});
