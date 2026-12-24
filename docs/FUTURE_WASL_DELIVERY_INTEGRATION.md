# Future WASL Delivery Integration — Proposed Adapter Contract

## Independence Guarantee

WASL Commerce **never** depends on WASL Delivery for core operations:
- Stores, catalog, inventory, customers, orders, and local delivery pricing work 100% offline from any external logistics API.
- During Phases 1–6, `DELIVERY_PROVIDER_MODE="mock"` routes shipment operations to `MockDeliveryProvider`.
- No endpoints, credentials, or source code from the existing WASL Delivery project are assumed or imported.

## Adapter Architecture (`integrations/delivery/`)

```
Commercial Core (Orders)
        │
        ▼
  DeliveryProvider Interface (types.ts)
        ├── MockDeliveryProvider (Active in Phases 1–6)
        └── WaslDeliveryAdapter (Future Phase — Plug-in only)
```

## Proposed Contract Operations

1. `createShipment(ShipmentRequest) -> ShipmentResponse`: Submits a confirmed commercial order and receives an external shipment ID + tracking code.
2. `getTracking(trackingCode) -> TrackingEvent[]`: Retrieves normalized tracking milestones.
3. `cancelShipment(externalShipmentId)`: Requests shipment cancellation prior to pickup.
4. `normalizeWebhook(rawBody, signature) -> WebhookEventPayload`: Verifies HMAC signature and maps external carrier statuses to WASL Commerce's `NormalizedShipmentStatus` enum, logging every payload in `integration_events` and `shipment_events`.

## Reconciliation Rules

- Updating a `shipment` status logs a `shipment_events` row and proposes a commercial `order` status transition (`shipped`, `delivered`, `returned`) without overwriting financial totals or inventory history improperly.
- If the delivery integration is disabled or unreachable, merchants continue managing orders and manual shipping references seamlessly.
