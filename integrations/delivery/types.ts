/**
 * WASL Commerce — Independent Delivery Adapter Contract
 *
 * Designed so WASL Commerce operates 100% independently today (using local delivery
 * configuration or MockDeliveryProvider) and can connect to WASL Delivery in a future
 * integration phase via a dedicated adapter without modifying the commercial core.
 */

export type NormalizedShipmentStatus =
  | "created"
  | "pickup_scheduled"
  | "in_transit"
  | "out_for_delivery"
  | "delivered"
  | "delivery_failed"
  | "return_in_transit"
  | "returned"
  | "cancelled";

export interface ShipmentRequest {
  merchantId: string;
  orderId: string;
  orderNumber: string;
  recipientName: string;
  recipientPhone: string;
  wilayaCode: string;
  communeName: string;
  address: string;
  deliveryType: "home_delivery" | "office_pickup";
  codAmountDzd: number;
  declaredValueDzd: number;
  weightKg?: number;
  notes?: string;
}

export interface ShipmentResponse {
  providerKey: string;
  externalShipmentId: string;
  trackingCode: string;
  status: NormalizedShipmentStatus;
  estimatedFeeDzd: number;
  labelUrl?: string;
  createdAt: string;
}

export interface TrackingEvent {
  status: NormalizedShipmentStatus;
  location: string;
  description: string;
  occurredAt: string;
}

export interface WebhookEventPayload {
  providerKey: string;
  externalShipmentId: string;
  trackingCode: string;
  providerRawStatus: string;
  normalizedStatus: NormalizedShipmentStatus;
  occurredAt: string;
  signature?: string;
}

export interface DeliveryProvider {
  readonly providerKey: string;
  readonly displayName: string;

  createShipment(request: ShipmentRequest): Promise<ShipmentResponse>;
  getTracking(trackingCode: string): Promise<TrackingEvent[]>;
  cancelShipment(externalShipmentId: string): Promise<{ cancelled: boolean }>;
  normalizeWebhook(rawBody: unknown, signature?: string): Promise<WebhookEventPayload>;
}
