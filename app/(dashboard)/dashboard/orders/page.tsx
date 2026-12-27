"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ShoppingBag, Phone, MapPin, Truck, Download, Printer, RefreshCw } from "lucide-react";
import { Card, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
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
    let note: string | undefined;
    if (nextStatus === "cancelled" && typeof window !== "undefined") {
      const promptText =
        locale === "ar"
          ? "سبب الإلغاء (اختياري — مثال: الزبون لم يرد، رقم خاطئ، طلب مكرر):"
          : locale === "fr"
            ? "Motif d'annulation (optionnel — ex. injoignable, doublon) :"
            : "Cancellation reason (optional — e.g. unreachable, duplicate):";
      const entered = window.prompt(promptText);
      if (entered === null) return;
      if (entered.trim()) note = entered.trim();
    }

    setUpdatingId(orderId);
    setError(null);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus, note }),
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

  function exportOrdersCsv() {
    if (orders.length === 0) return;
    const headers = [
      "Order Number",
      "Status",
      "Store",
      "Customer",
      "Phone",
      "Wilaya",
      "Commune",
      "Address",
      "Delivery Type",
      "Total DZD",
      "Created At",
    ];
    const escapeCsv = (val: string | number) =>
      `"${String(val).replace(/"/g, '""')}"`;
    const rows = orders.map((o) =>
      [
        o.order_number,
        o.status,
        getStoreName(o),
        o.customer_name,
        o.customer_phone,
        getWilayaLabel(o.wilaya_code, locale),
        o.commune_name,
        o.delivery_address,
        o.delivery_type,
        o.total_dzd,
        o.created_at,
      ]
        .map(escapeCsv)
        .join(",")
    );
    const csv = "\uFEFF" + [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `wasl-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function printShippingSlip(order: OrderRow) {
    if (typeof window === "undefined") return;
    const win = window.open("", "_blank", "width=720,height=840");
    if (!win) return;
    const storeName = getStoreName(order) || "WASL Commerce";
    const itemsHtml = (order.order_items ?? [])
      .map(
        (i) =>
          `<tr><td style="padding:6px;border-bottom:1px solid #e5e7eb">${i.product_name_snapshot}</td><td style="padding:6px;border-bottom:1px solid #e5e7eb;text-align:center">${i.quantity}</td><td style="padding:6px;border-bottom:1px solid #e5e7eb;text-align:right">${formatDzd(i.line_total_dzd)}</td></tr>`
      )
      .join("");
    win.document.write(`<!doctype html>
<html dir="${locale === "ar" ? "rtl" : "ltr"}">
<head><meta charset="utf-8"><title>${order.order_number}</title></head>
<body style="font-family:system-ui,sans-serif;padding:24px;color:#0f172a">
  <div style="border:2px solid #0f172a;border-radius:12px;padding:20px;max-width:600px;margin:auto">
    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #cbd5e1;padding-bottom:12px">
      <div>
        <h2 style="margin:0;font-size:18px">${storeName}</h2>
        <div style="font-size:12px;color:#475569">WASL Commerce • COD Shipping Slip</div>
      </div>
      <div style="font-family:monospace;font-size:16px;font-weight:700">${order.order_number}</div>
    </div>
    <div style="margin-top:14px;font-size:13px;line-height:1.7">
      <div><strong>${locale === "ar" ? "الزبون:" : "Client:"}</strong> ${order.customer_name}</div>
      <div><strong>${locale === "ar" ? "الهاتف:" : "Tél:"}</strong> ${order.customer_phone}</div>
      <div><strong>${locale === "ar" ? "الولاية / البلدية:" : "Wilaya / Commune:"}</strong> ${getWilayaLabel(order.wilaya_code, locale)} — ${order.commune_name}</div>
      <div><strong>${locale === "ar" ? "العنوان:" : "Adresse:"}</strong> ${order.delivery_address}</div>
      <div><strong>${locale === "ar" ? "نوع التوصيل:" : "Livraison:"}</strong> ${order.delivery_type === "office_pickup" ? "Stop Desk" : "Domicile"}</div>
    </div>
    <table style="width:100%;border-collapse:collapse;margin-top:16px;font-size:13px">
      <thead><tr style="background:#f8fafc"><th style="padding:6px;text-align:start">${locale === "ar" ? "المنتج" : "Produit"}</th><th style="padding:6px">${locale === "ar" ? "الكمية" : "Qté"}</th><th style="padding:6px;text-align:right">${locale === "ar" ? "المبلغ" : "Total"}</th></tr></thead>
      <tbody>${itemsHtml}</tbody>
    </table>
    <div style="margin-top:16px;padding-top:12px;border-top:2px solid #0f172a;display:flex;justify-content:space-between;font-size:16px;font-weight:700">
      <span>${locale === "ar" ? "المبلغ المطلوب عند الاستلام (COD):" : "Total COD à encaisser :"}</span>
      <span>${formatDzd(order.total_dzd)}</span>
    </div>
  </div>
  <script>window.onload = function(){ window.print(); };</script>
</body></html>`);
    win.document.close();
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

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label={locale === "ar" ? "تصفية حسب الحالة" : "Filter by status"}
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="h-10 rounded-xl border border-border-strong bg-surface px-3.5 text-sm text-ink"
          >
            <option value="">
              {locale === "ar"
                ? "جميع الحالات"
                : locale === "fr"
                  ? "Tous les statuts"
                  : "All statuses"}
            </option>
            {ALL_STATUSES.map((s) => (
              <option key={s} value={s}>
                {statusLabels[s]}
              </option>
            ))}
          </select>

          <Button
            size="sm"
            variant="outline"
            onClick={exportOrdersCsv}
            disabled={orders.length === 0}
          >
            <Download className="h-4 w-4" />
            {locale === "ar" ? "تصدير CSV" : "Export CSV"}
          </Button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          <span>{error}</span>
          <Button size="sm" variant="outline" onClick={loadOrders}>
            <RefreshCw className="h-3.5 w-3.5" />
            {locale === "ar"
              ? "إعادة المحاولة"
              : locale === "fr"
                ? "Réessayer"
                : "Retry"}
          </Button>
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

                  <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                    <span className="text-base font-bold text-brand">
                      {formatDzd(order.total_dzd)}
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => printShippingSlip(order)}
                      aria-label={
                        locale === "ar"
                          ? "طباعة ملصق الشحن"
                          : "Print shipping slip"
                      }
                    >
                      <Printer className="h-3.5 w-3.5" />
                      {locale === "ar" ? "طباعة" : "Print"}
                    </Button>
                    <select
                      aria-label={
                        locale === "ar" ? "تغيير حالة الطلب" : "Change order status"
                      }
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
