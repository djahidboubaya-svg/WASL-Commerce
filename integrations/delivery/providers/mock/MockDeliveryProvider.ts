import type {
  DeliveryProvider,
  NormalizedShipmentStatus,
  ShipmentRequest,
  ShipmentResponse,
  TrackingEvent,
  WebhookEventPayload,
} from "@/integrations/delivery/types";

/**
 * Local MockDeliveryProvider used during Phases 1–6.
 * Never makes external network calls and never connects to WASL Delivery.
 */
export class MockDeliveryProvider implements DeliveryProvider {
  readonly providerKey = "mock";
  readonly displayName = "Mock Delivery Provider (Sandbox)";

  async createShipment(request: ShipmentRequest): Promise<ShipmentResponse> {
    const suffix = Math.random().toString(36).substring(2, 8).toUpperCase();
    const externalShipmentId = `MOCK-SHP-${suffix}`;
    const trackingCode = `WC-MOCK-${request.wilayaCode}-${suffix}`;

    return {
      providerKey: this.providerKey,
      externalShipmentId,
      trackingCode,
      status: "created",
      estimatedFeeDzd: request.deliveryType === "home_delivery" ? 600 : 400,
      createdAt: new Date().toISOString(),
    };
  }

  async getTracking(trackingCode: string): Promise<TrackingEvent[]> {
    return [
      {
        status: "created",
        location: "Merchant Warehouse (Mock)",
        description: `Mock shipment ${trackingCode} registered locally.`,
        occurredAt: new Date().toISOString(),
      },
    ];
  }

  async cancelShipment(_externalShipmentId: string): Promise<{ cancelled: boolean }> {
    return { cancelled: true };
  }

  async normalizeWebhook(rawBody: unknown): Promise<WebhookEventPayload> {
    const payload = (rawBody ?? {}) as Record<string, string>;
    const status = (payload.status as NormalizedShipmentStatus) || "in_transit";

    return {
      providerKey: this.providerKey,
      externalShipmentId: payload.externalShipmentId ?? "MOCK-UNKNOWN",
      trackingCode: payload.trackingCode ?? "WC-MOCK-UNKNOWN",
      providerRawStatus: status,
      normalizedStatus: status,
      occurredAt: new Date().toISOString(),
    };
  }
}
