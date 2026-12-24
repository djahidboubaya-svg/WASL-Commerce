import { describe, it, expect } from "vitest";
import { hasPermission } from "@/lib/auth/rbac";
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
