"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ShoppingBag, Phone, MapPin, Truck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { useI18n } from "@/lib/i18n/context";
import { formatDzd } from "@/lib/commercial/helpers";
import { getWilayaLabel } from "@/lib/commercial/wilayas";

type OrderStatus =
  | "new"
  | "pending_confirmation"
  | "confirmed"
  | "preparing"
  | "ready_for_shipping"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "returned";

interface OrderItemRow {
  id: string;
  product_name_snapshot: string;
  sku_snapshot: string | null;
  quantity: number;
  unit_price_dzd: number;
  line_total_dzd: number;
}

interface OrderRow {
  id: string;
  order_number: string;
  status: OrderStatus;
  delivery_type: "home_delivery" | "office_pickup";
  customer_name: string;
  customer_phone: string;
  wilaya_code: string;
  commune_name: string;
  delivery_address: string;
  total_dzd: number;
  created_at: string;
  stores?: { name: string } | { name: string }[] | null;
  order_items?: OrderItemRow[];
}

const ALL_STATUSES: OrderStatus[] = [
  "new",
  "pending_confirmation",
  "confirmed",
  "preparing",
  "ready_for_shipping",
  "shipped",
  "delivered",
  "cancelled",
  "returned",
];

export default function OrdersPage() {
  const { locale } = useI18n();
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const statusLabels: Record<OrderStatus, string> =
    locale === "ar"
      ? {
          new: "جديد",
          pending_confirmation: "قيد التأكيد",
          confirmed: "مؤكّد",
          preparing: "قيد التحضير",
          ready_for_shipping: "جاهز للشحن",
          shipped: "مشحون",
          delivered: "تم التسليم",
          cancelled: "ملغى",
          returned: "مرتجع",
        }
      : locale === "fr"
        ? {
            new: "Nouvelle",
            pending_confirmation: "À confirmer",
            confirmed: "Confirmée",
            preparing: "Préparation",
            ready_for_shipping: "Prête à expédier",
            shipped: "Expédiée",
            delivered: "Livrée",
            cancelled: "Annulée",
            returned: "Retournée",
          }
        : {
            new: "New",
            pending_confirmation: "Pending Confirmation",
            confirmed: "Confirmed",
            preparing: "Preparing",
            ready_for_shipping: "Ready to Ship",
            shipped: "Shipped",
            delivered: "Delivered",
            cancelled: "Cancelled",
            returned: "Returned",
          };

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const url = filterStatus
        ? `/api/orders?status=${encodeURIComponent(filterStatus)}`
        : "/api/orders";
      const res = await fetch(url);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to load orders");
      setOrders(data.orders ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setLoading(false);
    }
  }, [filterStatus]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  async function handleStatusChange(orderId: string, nextStatus: OrderStatus) {
    setUpdatingId(orderId);
    setError(null);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to update status");
      await loadOrders();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setUpdatingId(null);
    }
  }

  function statusVariant(s: OrderStatus) {
    if (s === "delivered" || s === "confirmed") return "brand" as const;
    if (s === "cancelled" || s === "returned") return "danger" as const;
    if (s === "new" || s === "pending_confirmation") return "amber" as const;
    return "sky" as const;
  }

  function getStoreName(o: OrderRow) {
    if (!o.stores) return "";
    const rel = Array.isArray(o.stores) ? o.stores[0] : o.stores;
    return rel?.name ?? "";
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">
            {locale === "ar"
              ? "المبيعات والطلبات"
              : locale === "fr"
                ? "Ventes & Commandes"
                : "Sales & Orders"}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {locale === "ar"
              ? "تابع طلبات الزبائن الواردة من متاجرك وحدث حالتها خطوة بخطوة."
              : "Track incoming COD orders across 58 wilayas and update statuses."}
          </p>
        </div>

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="h-10 rounded-xl border border-border-strong bg-surface px-3.5 text-sm text-ink"
        >
          <option value="">
            {locale === "ar" ? "جميع الحالات" : "All statuses"}
          </option>
          {ALL_STATUSES.map((s) => (
            <option key={s} value={s}>
              {statusLabels[s]}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-44 animate-pulse rounded-2xl border border-border bg-surface" />
      ) : orders.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center py-12 text-center">
            <div className="rounded-2xl bg-brand-soft p-3 text-brand">
              <ShoppingBag className="h-6 w-6" />
            </div>
            <p className="mt-3 text-sm text-ink-muted">
              {locale === "ar"
                ? "لا توجد طلبات بعد. شارك رابط متجرك (/s/your-store) مع زبائنك لاستقبال أول طلب!"
                : "No orders yet. Share your public storefront link (/s/your-store) to receive COD orders!"}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-col gap-4">
          {orders.map((order) => (
            <Card key={order.id}>
              <CardContent className="flex flex-col gap-4 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-ink">
                        {order.order_number}
                      </span>
                      <Badge variant={statusVariant(order.status)}>
                        {statusLabels[order.status]}
                      </Badge>
                      {getStoreName(order) && (
                        <Badge variant="neutral">{getStoreName(order)}</Badge>
                      )}
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-ink-muted">
                      <span className="font-semibold text-ink">
                        {order.customer_name}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Phone className="h-3.5 w-3.5" />
                        {order.customer_phone}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {getWilayaLabel(order.wilaya_code, locale)} —{" "}
                        {order.commune_name}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Truck className="h-3.5 w-3.5" />
                        {order.delivery_type === "office_pickup"
                          ? "Stop Desk"
                          : "Home"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-ink-subtle">
                      {order.delivery_address}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-base font-bold text-brand">
                      {formatDzd(order.total_dzd)}
                    </span>
                    <select
                      value={order.status}
                      disabled={updatingId === order.id}
                      onChange={(e) =>
                        handleStatusChange(
                          order.id,
                          e.target.value as OrderStatus
                        )
                      }
                      className="h-9 rounded-lg border border-border-strong bg-surface px-2.5 text-xs font-medium text-ink"
                    >
                      {ALL_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {statusLabels[s]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {order.order_items && order.order_items.length > 0 && (
                  <div className="rounded-xl bg-surface-subtle/60 px-3.5 py-2.5 text-xs">
                    {order.order_items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between py-1"
                      >
                        <span>
                          {item.product_name_snapshot} ×{" "}
                          <strong>{item.quantity}</strong>
                          {item.sku_snapshot && (
                            <span className="ms-2 font-mono text-ink-subtle">
                              ({item.sku_snapshot})
                            </span>
                          )}
                        </span>
                        <span className="font-semibold text-ink">
                          {formatDzd(item.line_total_dzd)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
