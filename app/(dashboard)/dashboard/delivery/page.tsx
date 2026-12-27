"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Truck, Check, Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { useI18n } from "@/lib/i18n/context";
import { ALGERIA_WILAYAS } from "@/lib/commercial/wilayas";
import { formatDzd } from "@/lib/commercial/helpers";

interface StoreOption {
  id: string;
  name: string;
}

interface DeliveryZoneRow {
  id: string;
  store_id: string;
  wilaya_code: string;
  home_delivery_price_dzd: number;
  office_pickup_price_dzd: number;
  free_delivery_min_order_dzd: number | null;
  is_active: boolean;
}

export default function DeliveryZonesPage() {
  const { locale } = useI18n();
  const [stores, setStores] = useState<StoreOption[]>([]);
  const [storeId, setStoreId] = useState("");
  const [zones, setZones] = useState<DeliveryZoneRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Bulk default form
  const [bulkHome, setBulkHome] = useState("600");
  const [bulkOffice, setBulkOffice] = useState("400");
  const [bulkFreeMin, setBulkFreeMin] = useState("");
  const [savingBulk, setSavingBulk] = useState(false);

  // Single wilaya edit
  const [wilayaCode, setWilayaCode] = useState("16");
  const [singleHome, setSingleHome] = useState("400");
  const [singleOffice, setSingleOffice] = useState("250");
  const [singleFreeMin, setSingleFreeMin] = useState("");
  const [savingSingle, setSavingSingle] = useState(false);

  const loadStoresAndZones = useCallback(async (targetStoreId?: string) => {
    setLoading(true);
    setError(null);
    try {
      const storeRes = await fetch("/api/stores");
      const storeData = await storeRes.json();
      const storeList: StoreOption[] = storeData.stores ?? [];
      setStores(storeList);

      const activeStoreId = targetStoreId || storeList[0]?.id || "";
      setStoreId(activeStoreId);

      if (activeStoreId) {
        const zoneRes = await fetch(
          `/api/delivery-zones?storeId=${encodeURIComponent(activeStoreId)}`
        );
        const zoneData = await zoneRes.json();
        if (!zoneRes.ok) throw new Error(zoneData.error ?? "Failed to load zones");
        setZones(zoneData.zones ?? []);
      } else {
        setZones([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStoresAndZones();
  }, [loadStoresAndZones]);

  const zoneMap = useMemo(() => {
    const map = new Map<string, DeliveryZoneRow>();
    for (const z of zones) map.set(z.wilaya_code, z);
    return map;
  }, [zones]);

  async function handleBulkApply(e: React.FormEvent) {
    e.preventDefault();
    if (!storeId) return;
    setSavingBulk(true);
    setError(null);
    setSavedNotice(null);
    try {
      const res = await fetch("/api/delivery-zones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "bulk_all_58",
          storeId,
          homeDeliveryPriceDzd: Number(bulkHome),
          officePickupPriceDzd: Number(bulkOffice),
          freeDeliveryMinOrderDzd: bulkFreeMin === "" ? null : Number(bulkFreeMin),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to apply bulk prices");
      setSavedNotice(
        locale === "ar"
          ? "تم تطبيق أسعار التوصيل على جميع الـ 58 ولاية بنجاح!"
          : "Applied delivery pricing to all 58 wilayas!"
      );
      await loadStoresAndZones(storeId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setSavingBulk(false);
    }
  }

  async function handleSingleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!storeId) return;
    setSavingSingle(true);
    setError(null);
    setSavedNotice(null);
    try {
      const res = await fetch("/api/delivery-zones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "single",
          storeId,
          wilayaCode,
          homeDeliveryPriceDzd: Number(singleHome),
          officePickupPriceDzd: Number(singleOffice),
          freeDeliveryMinOrderDzd:
            singleFreeMin === "" ? null : Number(singleFreeMin),
          isActive: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to save wilaya price");
      setSavedNotice(
        locale === "ar"
          ? `تم تحديث سعر التوصيل للولاية ${wilayaCode} بنجاح!`
          : `Saved pricing for wilaya ${wilayaCode}!`
      );
      await loadStoresAndZones(storeId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setSavingSingle(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">
            {locale === "ar"
              ? "أسعار التوصيل (58 ولاية)"
              : locale === "fr"
                ? "Tarifs de livraison (58 Wilayas)"
                : "58-Wilaya Delivery Pricing"}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {locale === "ar"
              ? "حدد سعر التوصيل إلى المنزل وللمكتب (Stop Desk) وحد التوصيل المجاني لكل ولاية."
              : "Configure home delivery, Stop Desk fees, and free-shipping thresholds per wilaya."}
          </p>
        </div>

        {stores.length > 0 && (
          <select
            value={storeId}
            onChange={(e) => loadStoresAndZones(e.target.value)}
            className="h-10 rounded-xl border border-border-strong bg-surface px-3.5 text-sm text-ink"
          >
            {stores.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {savedNotice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-emerald-800">
          {savedNotice}
        </div>
      )}

      {!loading && stores.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <p className="text-sm text-ink-muted">
              {locale === "ar"
                ? "أنشئ متجراً أولاً لضبط أسعار التوصيل الخاصة به."
                : "Create a store first to configure its delivery zones."}
            </p>
            <Link href="/dashboard/stores">
              <Button size="sm">
                {locale === "ar" ? "الذهاب إلى المتاجر" : "Go to Stores"}
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Bulk All 58 Wilayas */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-brand" />
                  {locale === "ar"
                    ? "تطبيق سريع على الـ 58 ولاية"
                    : "Quick Setup: All 58 Wilayas"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleBulkApply} className="grid gap-3 sm:grid-cols-3">
                  <Input
                    label={locale === "ar" ? "للمنزل (دج)" : "Home (DZD)"}
                    type="number"
                    min={0}
                    required
                    value={bulkHome}
                    onChange={(e) => setBulkHome(e.target.value)}
                  />
                  <Input
                    label={locale === "ar" ? "للمكتب (دج)" : "Stop Desk (DZD)"}
                    type="number"
                    min={0}
                    required
                    value={bulkOffice}
                    onChange={(e) => setBulkOffice(e.target.value)}
                  />
                  <Input
                    label={locale === "ar" ? "مجاني فوق (دج)" : "Free over (DZD)"}
                    type="number"
                    min={0}
                    placeholder="10000"
                    value={bulkFreeMin}
                    onChange={(e) => setBulkFreeMin(e.target.value)}
                  />
                  <div className="sm:col-span-3">
                    <Button type="submit" size="sm" isLoading={savingBulk}>
                      <Check className="h-4 w-4" />
                      {locale === "ar"
                        ? "تطبيق على جميع الـ 58 ولاية"
                        : "Apply to all 58 Wilayas"}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            {/* Customize Single Wilaya */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Truck className="h-4 w-4 text-brand" />
                  {locale === "ar" ? "تخصيص ولاية محددة" : "Customize Single Wilaya"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSingleSave} className="grid gap-3 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5 sm:col-span-2">
                    <label className="text-sm font-medium text-ink">
                      {locale === "ar" ? "الولاية" : "Wilaya"}
                    </label>
                    <select
                      value={wilayaCode}
                      onChange={(e) => {
                        const code = e.target.value;
                        setWilayaCode(code);
                        const existing = zoneMap.get(code);
                        if (existing) {
                          setSingleHome(String(existing.home_delivery_price_dzd));
                          setSingleOffice(String(existing.office_pickup_price_dzd));
                          setSingleFreeMin(
                            existing.free_delivery_min_order_dzd !== null
                              ? String(existing.free_delivery_min_order_dzd)
                              : ""
                          );
                        }
                      }}
                      className="h-10 rounded-xl border border-border-strong bg-surface px-3 text-sm text-ink"
                    >
                      {ALGERIA_WILAYAS.map((w) => (
                        <option key={w.code} value={w.code}>
                          {w.code} - {locale === "ar" ? w.nameAr : w.nameFr}
                        </option>
                      ))}
                    </select>
                  </div>
                  <Input
                    label={locale === "ar" ? "للمنزل (دج)" : "Home (DZD)"}
                    type="number"
                    min={0}
                    required
                    value={singleHome}
                    onChange={(e) => setSingleHome(e.target.value)}
                  />
                  <Input
                    label={locale === "ar" ? "للمكتب (دج)" : "Stop Desk (DZD)"}
                    type="number"
                    min={0}
                    required
                    value={singleOffice}
                    onChange={(e) => setSingleOffice(e.target.value)}
                  />
                  <div className="sm:col-span-2">
                    <Input
                      label={locale === "ar" ? "توصيل مجاني فوق (دج — اختياري)" : "Free delivery over (DZD)"}
                      type="number"
                      min={0}
                      value={singleFreeMin}
                      onChange={(e) => setSingleFreeMin(e.target.value)}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Button type="submit" size="sm" isLoading={savingSingle}>
                      {locale === "ar" ? "حفظ سعر الولاية" : "Save Wilaya Price"}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* 58 Wilayas Grid */}
          <Card>
            <CardHeader>
              <CardTitle>
                {locale === "ar"
                  ? `الولايات المضبوطة (${zones.length} / 58)`
                  : `Configured Wilayas (${zones.length} / 58)`}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {[1, 2, 3, 4, 5, 6].map((i) => (
                    <div
                      key={i}
                      className="h-10 animate-pulse rounded-xl bg-surface-subtle"
                    />
                  ))}
                </div>
              ) : (
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {ALGERIA_WILAYAS.map((w) => {
                    const z = zoneMap.get(w.code);
                    return (
                      <div
                        key={w.code}
                        className="flex items-center justify-between rounded-xl border border-border bg-surface-subtle/40 px-3.5 py-2.5 text-xs"
                      >
                        <span className="font-medium text-ink">
                          {w.code} - {locale === "ar" ? w.nameAr : w.nameFr}
                        </span>
                        {z ? (
                          <div className="flex items-center gap-1.5">
                            <Badge variant="brand">
                              {formatDzd(z.home_delivery_price_dzd)}
                            </Badge>
                            <Badge variant="sky">
                              {formatDzd(z.office_pickup_price_dzd)}
                            </Badge>
                          </div>
                        ) : (
                          <Badge variant="neutral">0 DZD</Badge>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
