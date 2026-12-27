"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Warehouse, Plus, AlertTriangle, PackageCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { useI18n } from "@/lib/i18n/context";
import { ALGERIA_WILAYAS, getWilayaLabel } from "@/lib/commercial/wilayas";

interface WarehouseItem {
  id: string;
  name: string;
  code: string;
  wilaya_code: string | null;
  address: string | null;
}

interface ProductOption {
  id: string;
  name_ar: string;
  sku: string | null;
}

interface InventoryRow {
  id: string;
  warehouse_id: string;
  product_id: string;
  quantity_on_hand: number;
  quantity_reserved: number;
  low_stock_threshold: number;
  warehouses?: { name: string; code: string } | { name: string; code: string }[] | null;
  products?: { name_ar: string; sku: string | null } | { name_ar: string; sku: string | null }[] | null;
}

export default function InventoryPage() {
  const { locale } = useI18n();
  const [warehouses, setWarehouses] = useState<WarehouseItem[]>([]);
  const [inventory, setInventory] = useState<InventoryRow[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create Warehouse
  const [whName, setWhName] = useState("");
  const [whCode, setWhCode] = useState("");
  const [whWilaya, setWhWilaya] = useState("16");
  const [savingWh, setSavingWh] = useState(false);

  // Adjust Stock
  const [adjWhId, setAdjWhId] = useState("");
  const [adjProdId, setAdjProdId] = useState("");
  const [adjDelta, setAdjDelta] = useState("10");
  const [adjThreshold, setAdjThreshold] = useState("5");
  const [savingAdj, setSavingAdj] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/inventory");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to load inventory");
      setWarehouses(data.warehouses ?? []);
      setInventory(data.inventory ?? []);
      setProducts(data.products ?? []);
      if (data.warehouses?.[0]?.id) {
        setAdjWhId((prev) => prev || data.warehouses[0].id);
      }
      if (data.products?.[0]?.id) {
        setAdjProdId((prev) => prev || data.products[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleCreateWarehouse(e: React.FormEvent) {
    e.preventDefault();
    setSavingWh(true);
    setError(null);
    try {
      const res = await fetch("/api/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_warehouse",
          name: whName,
          code: whCode,
          wilayaCode: whWilaya,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to create warehouse");
      setWhName("");
      setWhCode("");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setSavingWh(false);
    }
  }

  async function handleAdjustStock(e: React.FormEvent) {
    e.preventDefault();
    setSavingAdj(true);
    setError(null);
    try {
      const res = await fetch("/api/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "adjust_stock",
          warehouseId: adjWhId,
          productId: adjProdId,
          quantityDelta: Number(adjDelta),
          lowStockThreshold: Number(adjThreshold),
          movementType: Number(adjDelta) > 0 ? "purchase_receipt" : "manual_adjustment",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to adjust stock");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setSavingAdj(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">
          {locale === "ar"
            ? "المخزون والمستودعات"
            : locale === "fr"
              ? "Stocks & Entrepôts"
              : "Inventory & Warehouses"}
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          {locale === "ar"
            ? "أنشئ مستودعاتك عبر الولايات وتابع كميات المخزون وتنبيهات النفاد."
            : "Manage multi-warehouse stock levels and low-stock alerts."}
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Create Warehouse */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Warehouse className="h-4 w-4 text-brand" />
              {locale === "ar" ? "إضافة مستودع" : "Add Warehouse"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateWarehouse} className="grid gap-3 sm:grid-cols-2">
              <Input
                label={locale === "ar" ? "اسم المستودع" : "Warehouse Name"}
                required
                placeholder="المستودع الرئيسي"
                value={whName}
                onChange={(e) => setWhName(e.target.value)}
              />
              <Input
                label={locale === "ar" ? "الرمز" : "Code"}
                required
                placeholder="WH-ALG-01"
                value={whCode}
                onChange={(e) => setWhCode(e.target.value)}
              />
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label className="text-sm font-medium text-ink">
                  {locale === "ar" ? "الولاية" : "Wilaya"}
                </label>
                <select
                  value={whWilaya}
                  onChange={(e) => setWhWilaya(e.target.value)}
                  className="h-10 rounded-xl border border-border-strong bg-surface px-3 text-sm text-ink"
                >
                  {ALGERIA_WILAYAS.map((w) => (
                    <option key={w.code} value={w.code}>
                      {w.code} - {locale === "ar" ? w.nameAr : w.nameFr}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <Button type="submit" size="sm" isLoading={savingWh}>
                  <Plus className="h-4 w-4" />
                  {locale === "ar" ? "حفظ المستودع" : "Save Warehouse"}
                </Button>
              </div>
            </form>

            {warehouses.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
                {warehouses.map((w) => (
                  <Badge key={w.id} variant="neutral">
                    {w.name} ({w.code})
                    {w.wilaya_code ? ` • ${getWilayaLabel(w.wilaya_code, locale)}` : ""}
                  </Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Adjust Stock */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PackageCheck className="h-4 w-4 text-brand" />
              {locale === "ar" ? "تحديث كمية المخزون" : "Adjust Stock"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {warehouses.length === 0 || products.length === 0 ? (
              <p className="text-sm text-ink-muted">
                {locale === "ar"
                  ? "أضف مستودعاً واحداً ومنتجاً واحداً على الأقل لتبدأ تتبع المخزون."
                  : "Add at least one warehouse and one product to track stock."}
              </p>
            ) : (
              <form onSubmit={handleAdjustStock} className="grid gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-ink">
                    {locale === "ar" ? "المستودع" : "Warehouse"}
                  </label>
                  <select
                    required
                    value={adjWhId}
                    onChange={(e) => setAdjWhId(e.target.value)}
                    className="h-10 rounded-xl border border-border-strong bg-surface px-3 text-sm text-ink"
                  >
                    {warehouses.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-ink">
                    {locale === "ar" ? "المنتج" : "Product"}
                  </label>
                  <select
                    required
                    value={adjProdId}
                    onChange={(e) => setAdjProdId(e.target.value)}
                    className="h-10 rounded-xl border border-border-strong bg-surface px-3 text-sm text-ink"
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name_ar}
                      </option>
                    ))}
                  </select>
                </div>

                <Input
                  label={locale === "ar" ? "التغيير (+/-)" : "Delta (+/-)"}
                  type="number"
                  required
                  value={adjDelta}
                  onChange={(e) => setAdjDelta(e.target.value)}
                />
                <Input
                  label={locale === "ar" ? "حد التنبيه" : "Low-stock alert"}
                  type="number"
                  min={0}
                  value={adjThreshold}
                  onChange={(e) => setAdjThreshold(e.target.value)}
                />

                <div className="sm:col-span-2">
                  <Button type="submit" size="sm" isLoading={savingAdj}>
                    {locale === "ar" ? "تحديث المخزون" : "Update Stock"}
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Inventory Table */}
      <Card>
        <CardHeader>
          <CardTitle>
            {locale === "ar" ? "أرصدة المخزون الحالية" : "Current Stock Levels"}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex flex-col gap-3 p-6">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-14 animate-pulse rounded-xl bg-surface-subtle"
                />
              ))}
            </div>
          ) : inventory.length === 0 ? (
            <div className="p-6 text-sm text-ink-muted">
              {locale === "ar"
                ? "لا توجد أرصدة مخزون مسجلة بعد."
                : "No inventory records yet."}
            </div>
          ) : (
            <div className="divide-y divide-border">
              {inventory.map((row) => {
                const wh = Array.isArray(row.warehouses)
                  ? row.warehouses[0]
                  : row.warehouses;
                const prod = Array.isArray(row.products)
                  ? row.products[0]
                  : row.products;
                const available = row.quantity_on_hand - row.quantity_reserved;
                const isLow = available <= row.low_stock_threshold;
                return (
                  <div
                    key={row.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-6 py-4"
                  >
                    <div>
                      <p className="font-semibold text-ink">
                        {prod?.name_ar ?? "Product"}
                      </p>
                      <p className="text-xs text-ink-muted">
                        {wh?.name ?? "Warehouse"}{" "}
                        {prod?.sku ? `• SKU: ${prod.sku}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-lg font-bold text-ink">
                        {available}
                      </span>
                      {isLow ? (
                        <Badge variant="danger">
                          <AlertTriangle className="h-3 w-3" />
                          {locale === "ar" ? "مخزون منخفض" : "Low stock"}
                        </Badge>
                      ) : (
                        <Badge variant="brand">OK</Badge>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
