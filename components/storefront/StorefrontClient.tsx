"use client";

import React, { useMemo, useState } from "react";
import {
  ShoppingBag,
  Phone,
  CheckCircle2,
  Truck,
  X,
  Package,
  Search,
  Share2,
  MessageCircle,
  Check,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { useI18n } from "@/lib/i18n/context";
import { formatDzd, getProductImageUrl } from "@/lib/commercial/helpers";
import { ALGERIA_WILAYAS } from "@/lib/commercial/wilayas";

interface PublicVariant {
  id: string;
  sku: string;
  attributes: Record<string, string>;
  price_override_dzd: number | null;
}

interface PublicImage {
  id: string;
  storage_path: string;
  is_primary: boolean;
  sort_order: number;
}

interface PublicProduct {
  id: string;
  category_id: string | null;
  name_ar: string;
  name_fr: string | null;
  description_ar: string | null;
  description_fr?: string | null;
  regular_price_dzd: number;
  promo_price_dzd: number | null;
  product_images?: PublicImage[];
  product_variants?: PublicVariant[];
}

interface PublicDeliveryZone {
  wilaya_code: string;
  home_delivery_enabled?: boolean;
  home_delivery_price_dzd: number;
  office_pickup_enabled?: boolean;
  office_pickup_price_dzd: number;
  free_delivery_min_order_dzd: number | null;
}

interface PublicCategory {
  id: string;
  name_ar: string;
  name_fr: string | null;
}

interface StorefrontClientProps {
  store: {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    contact_phone: string | null;
  };
  categories: PublicCategory[];
  products: PublicProduct[];
  deliveryZones?: PublicDeliveryZone[];
}

function buildAlgerianWhatsAppUrl(phone: string | null, message: string): string | null {
  if (!phone) return null;
  const digits = phone.replace(/[^0-9+]/g, "");
  let normalized = digits.replace(/^\+/, "");
  if (normalized.startsWith("0") && normalized.length === 10) {
    normalized = `213${normalized.slice(1)}`;
  }
  if (normalized.length < 9) return null;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function StorefrontClient({
  store,
  categories,
  products,
  deliveryZones = [],
}: StorefrontClientProps) {
  const { locale } = useI18n();
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [copiedLink, setCopiedLink] = useState(false);
  const [checkoutProduct, setCheckoutProduct] = useState<PublicProduct | null>(
    null
  );
  const [activeImageUrl, setActiveImageUrl] = useState<string | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState<string>("");
  const [selectedVariantId, setSelectedVariantId] = useState<string>("");
  const [quantity, setQuantity] = useState(1);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [wilayaCode, setWilayaCode] = useState("16");
  const [communeName, setCommuneName] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [deliveryType, setDeliveryType] = useState<
    "home_delivery" | "office_pickup"
  >("home_delivery");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<{
    orderNumber: string;
    totalDzd: number;
  } | null>(null);

  const visibleProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCategory && p.category_id !== selectedCategory) return false;
      if (!q) return true;
      return (
        p.name_ar.toLowerCase().includes(q) ||
        (p.name_fr ?? "").toLowerCase().includes(q) ||
        (p.description_ar ?? "").toLowerCase().includes(q) ||
        (p.description_fr ?? "").toLowerCase().includes(q)
      );
    });
  }, [products, selectedCategory, searchQuery]);

  const activeZone = useMemo(
    () => deliveryZones.find((z) => z.wilaya_code === wilayaCode),
    [deliveryZones, wilayaCode]
  );
  const homeEnabled = activeZone?.home_delivery_enabled ?? true;
  const officeEnabled = activeZone?.office_pickup_enabled ?? true;

  const unitPrice = useMemo(() => {
    if (!checkoutProduct) return 0;
    const variant = (checkoutProduct.product_variants ?? []).find(
      (v) => v.id === selectedVariantId
    );
    if (variant && variant.price_override_dzd !== null) {
      return Number(variant.price_override_dzd);
    }
    return Number(
      checkoutProduct.promo_price_dzd ?? checkoutProduct.regular_price_dzd
    );
  }, [checkoutProduct, selectedVariantId]);

  const subtotal = unitPrice * quantity;

  const deliveryFee = useMemo(() => {
    const zone = deliveryZones.find((z) => z.wilaya_code === wilayaCode);
    if (!zone) return 0;
    if (
      zone.free_delivery_min_order_dzd !== null &&
      subtotal >= Number(zone.free_delivery_min_order_dzd)
    ) {
      return 0;
    }
    return deliveryType === "office_pickup"
      ? Number(zone.office_pickup_price_dzd ?? 0)
      : Number(zone.home_delivery_price_dzd ?? 0);
  }, [deliveryZones, wilayaCode, deliveryType, subtotal]);

  const grandTotal = subtotal + deliveryFee;

  function getPrimaryImage(product: PublicProduct): string | null {
    const imgs = product.product_images ?? [];
    if (imgs.length === 0) return null;
    const primary = imgs.find((i) => i.is_primary) ?? imgs[0];
    return getProductImageUrl(primary.storage_path);
  }

  function openCheckout(product: PublicProduct) {
    setCheckoutProduct(product);
    setActiveImageUrl(getPrimaryImage(product));
    setIdempotencyKey(
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
    );
    setSelectedVariantId(product.product_variants?.[0]?.id ?? "");
    setQuantity(1);
    setError(null);
    setConfirmedOrder(null);
  }

  function handleWilayaChange(nextCode: string) {
    setWilayaCode(nextCode);
    const zone = deliveryZones.find((z) => z.wilaya_code === nextCode);
    if (zone) {
      if (deliveryType === "home_delivery" && zone.home_delivery_enabled === false && zone.office_pickup_enabled !== false) {
        setDeliveryType("office_pickup");
      } else if (deliveryType === "office_pickup" && zone.office_pickup_enabled === false && zone.home_delivery_enabled !== false) {
        setDeliveryType("home_delivery");
      }
    }
  }

  async function handleOrderSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!checkoutProduct) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/storefront/${store.slug}/order`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
        },
        body: JSON.stringify({
          productId: checkoutProduct.id,
          variantId: selectedVariantId || null,
          quantity,
          customerName,
          customerPhone,
          wilayaCode,
          communeName,
          deliveryAddress,
          deliveryType,
          idempotencyKey: idempotencyKey || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Order failed");
      setConfirmedOrder({
        orderNumber: data.order.orderNumber,
        totalDzd: data.order.totalDzd,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleShareStore() {
    if (typeof window === "undefined") return;
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: store.name, url });
        return;
      } catch {
        // User cancelled or share unavailable; fall back to copy
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Ignore clipboard errors on restricted contexts
    }
  }

  const headerWhatsAppUrl = buildAlgerianWhatsAppUrl(
    store.contact_phone,
    locale === "ar"
      ? `مرحباً، أريد الاستفسار عن منتجات متجر ${store.name}`
      : `Bonjour, je souhaite des informations sur les produits de ${store.name}`
  );

  return (
    <div className="min-h-screen bg-canvas">
      <header className="sticky top-0 z-20 border-b border-border bg-surface/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white">
              <ShoppingBag className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold text-ink">{store.name}</h1>
              {store.contact_phone && (
                <p className="inline-flex items-center gap-1 text-xs text-ink-muted">
                  <Phone className="h-3 w-3" />
                  {store.contact_phone}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="brand" className="hidden sm:inline-flex">
              <Truck className="h-3 w-3" />
              {locale === "ar" ? "الدفع عند الاستلام" : "COD 58 Wilayas"}
            </Badge>
            {headerWhatsAppUrl && (
              <a
                href={headerWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
                aria-label="WhatsApp"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">WhatsApp</span>
              </a>
            )}
            <button
              type="button"
              onClick={handleShareStore}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 text-xs font-medium text-ink-muted hover:text-ink"
              aria-label="Share store"
            >
              {copiedLink ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Share2 className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">
                {copiedLink
                  ? locale === "ar"
                    ? "تم النسخ"
                    : "Copié"
                  : locale === "ar"
                    ? "مشاركة"
                    : "Partager"}
              </span>
            </button>
            <LanguageSwitcher />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">
        {store.description && (
          <p className="mb-6 text-sm text-ink-muted">{store.description}</p>
        )}

        {products.length > 0 && (
          <div className="relative mb-5">
            <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                locale === "ar"
                  ? "ابحث عن منتج..."
                  : locale === "fr"
                    ? "Rechercher un produit..."
                    : "Search products..."
              }
              className="h-10 w-full rounded-xl border border-border-strong bg-surface pe-4 ps-10 text-sm text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none"
            />
          </div>
        )}

        {categories.length > 0 && (
          <div className="mb-6 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory("")}
              className={`rounded-full border px-4 py-1.5 text-xs font-medium transition-colors ${
                selectedCategory === ""
                  ? "border-brand bg-brand text-white"
                  : "border-border bg-surface text-ink-muted hover:text-ink"
              }`}
            >
              {locale === "ar" ? "الكل" : locale === "fr" ? "Tout" : "All"}
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCategory(c.id)}
                className={`rounded-full border px-4 py-1.5 text-xs font-medium transition-colors ${
                  selectedCategory === c.id
                    ? "border-brand bg-brand text-white"
                    : "border-border bg-surface text-ink-muted hover:text-ink"
                }`}
              >
                {locale === "fr" && c.name_fr ? c.name_fr : c.name_ar}
              </button>
            ))}
          </div>
        )}

        {visibleProducts.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center py-14 text-center">
              <Package className="h-8 w-8 text-ink-subtle" />
              <p className="mt-3 text-sm text-ink-muted">
                {locale === "ar"
                  ? "لا توجد منتجات متاحة حالياً في هذا المتجر."
                  : "No products available yet in this store."}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleProducts.map((p) => {
              const effectivePrice = p.promo_price_dzd ?? p.regular_price_dzd;
              const imgUrl = getPrimaryImage(p);
              return (
                <Card key={p.id} className="flex flex-col justify-between overflow-hidden">
                  {imgUrl && (
                    <div className="aspect-[4/3] w-full overflow-hidden bg-surface-subtle">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={imgUrl}
                        alt={p.name_ar}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                      />
                    </div>
                  )}
                  <CardContent className="flex flex-1 flex-col justify-between gap-4 p-5">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="text-base font-bold text-ink">
                          {locale === "fr" && p.name_fr ? p.name_fr : p.name_ar}
                        </h2>
                        {p.promo_price_dzd !== null && (
                          <Badge variant="amber">Promo</Badge>
                        )}
                      </div>
                      {(locale === "fr" && p.description_fr
                        ? p.description_fr
                        : p.description_ar) && (
                        <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-ink-muted">
                          {locale === "fr" && p.description_fr
                            ? p.description_fr
                            : p.description_ar}
                        </p>
                      )}
                    </div>

                    <div className="flex items-end justify-between border-t border-border pt-4">
                      <div>
                        <p className="text-lg font-bold text-brand">
                          {formatDzd(effectivePrice)}
                        </p>
                        {p.promo_price_dzd !== null && (
                          <p className="text-xs text-ink-subtle line-through">
                            {formatDzd(p.regular_price_dzd)}
                          </p>
                        )}
                      </div>
                      <Button size="sm" onClick={() => openCheckout(p)}>
                        {locale === "ar"
                          ? "اطلب الآن"
                          : locale === "fr"
                            ? "Commander"
                            : "Order Now"}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </main>

      {/* COD Checkout Modal */}
      {checkoutProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-surface p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-ink">
                {locale === "fr" && checkoutProduct.name_fr
                  ? checkoutProduct.name_fr
                  : checkoutProduct.name_ar}
              </h3>
              <button
                type="button"
                onClick={() => setCheckoutProduct(null)}
                className="rounded-lg p-1 text-ink-muted hover:bg-surface-subtle"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {!confirmedOrder &&
              checkoutProduct.product_images &&
              checkoutProduct.product_images.length > 0 && (
                <div className="mb-4">
                  {activeImageUrl && (
                    <div className="aspect-[16/10] w-full overflow-hidden rounded-xl bg-surface-subtle">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={activeImageUrl}
                        alt={checkoutProduct.name_ar}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}
                  {checkoutProduct.product_images.length > 1 && (
                    <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
                      {checkoutProduct.product_images.map((img) => {
                        const url = getProductImageUrl(img.storage_path);
                        return (
                          <button
                            key={img.id}
                            type="button"
                            onClick={() => setActiveImageUrl(url)}
                            className={`h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 ${
                              activeImageUrl === url
                                ? "border-brand"
                                : "border-transparent opacity-75 hover:opacity-100"
                            }`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={url}
                              alt=""
                              className="h-full w-full object-cover"
                            />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

            {confirmedOrder ? (
              <div className="flex flex-col items-center gap-3 py-6 text-center">
                <div className="rounded-full bg-brand-soft p-3 text-brand">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <h4 className="text-lg font-bold text-ink">
                  {locale === "ar"
                    ? "تم استلام طلبك بنجاح!"
                    : "Order received successfully!"}
                </h4>
                <p className="text-sm text-ink-muted">
                  {locale === "ar" ? "رقم الطلب:" : "Order #:"}{" "}
                  <code className="font-mono font-bold text-ink">
                    {confirmedOrder.orderNumber}
                  </code>
                </p>
                <p className="text-base font-bold text-brand">
                  {formatDzd(confirmedOrder.totalDzd)}
                </p>
                <Button
                  className="mt-2"
                  onClick={() => setCheckoutProduct(null)}
                >
                  {locale === "ar" ? "متابعة التسوق" : "Continue Shopping"}
                </Button>
              </div>
            ) : (
              <form onSubmit={handleOrderSubmit} className="flex flex-col gap-3.5">
                {error && (
                  <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                    {error}
                  </div>
                )}

                {checkoutProduct.product_variants &&
                  checkoutProduct.product_variants.length > 0 && (
                    <div className="flex flex-col gap-1.5">
                      <label className="text-sm font-medium text-ink">
                        {locale === "ar" ? "اختر الخيار / المتغير" : "Variant"}
                      </label>
                      <select
                        value={selectedVariantId}
                        onChange={(e) => setSelectedVariantId(e.target.value)}
                        className="h-10 rounded-xl border border-border-strong bg-surface px-3 text-sm text-ink"
                      >
                        {checkoutProduct.product_variants.map((v) => (
                          <option key={v.id} value={v.id}>
                            {Object.values(v.attributes ?? {}).join(" / ") || v.sku}
                            {v.price_override_dzd !== null
                              ? ` — ${formatDzd(v.price_override_dzd)}`
                              : ""}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label={locale === "ar" ? "الكمية" : "Qty"}
                    type="number"
                    min={1}
                    max={100}
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                  />
                  <div className="flex flex-col justify-center rounded-xl bg-brand-soft px-3.5 py-2 text-xs">
                    <div className="flex justify-between text-ink-muted">
                      <span>{locale === "ar" ? "المنتج" : "Subtotal"}</span>
                      <span>{formatDzd(subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-ink-muted">
                      <span>{locale === "ar" ? "التوصيل" : "Delivery"}</span>
                      <span>
                        {deliveryFee === 0
                          ? locale === "ar"
                            ? "مجاني"
                            : "Free"
                          : formatDzd(deliveryFee)}
                      </span>
                    </div>
                    <div className="mt-1 flex justify-between border-t border-emerald-200 pt-1 text-sm font-bold text-brand">
                      <span>{locale === "ar" ? "المجموع" : "Total"}</span>
                      <span>{formatDzd(grandTotal)}</span>
                    </div>
                  </div>
                </div>

                <Input
                  label={locale === "ar" ? "الاسم الكامل" : "Full Name"}
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                />

                <Input
                  label={locale === "ar" ? "رقم الهاتف (الجزائر)" : "Phone (Algeria)"}
                  type="tel"
                  required
                  placeholder="0770123456"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                />

                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-medium text-ink">
                      {locale === "ar" ? "الولاية" : "Wilaya"}
                    </label>
                    <select
                      value={wilayaCode}
                      onChange={(e) => handleWilayaChange(e.target.value)}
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
                    label={locale === "ar" ? "البلدية" : "Commune"}
                    required
                    value={communeName}
                    onChange={(e) => setCommuneName(e.target.value)}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-ink">
                    {locale === "ar" ? "نوع التوصيل" : "Delivery Type"}
                  </label>
                  <select
                    value={deliveryType}
                    onChange={(e) =>
                      setDeliveryType(
                        e.target.value as "home_delivery" | "office_pickup"
                      )
                    }
                    className="h-10 rounded-xl border border-border-strong bg-surface px-3 text-sm text-ink"
                  >
                    <option value="home_delivery" disabled={!homeEnabled}>
                      {locale === "ar" ? "توصيل إلى المنزل" : "Home Delivery"}
                      {!homeEnabled
                        ? locale === "ar"
                          ? " (غير متوفر)"
                          : " (Unavailable)"
                        : ""}
                    </option>
                    <option value="office_pickup" disabled={!officeEnabled}>
                      {locale === "ar"
                        ? "استلام من المكتب (Stop Desk)"
                        : "Office Pickup (Stop Desk)"}
                      {!officeEnabled
                        ? locale === "ar"
                          ? " (غير متوفر)"
                          : " (Unavailable)"
                        : ""}
                    </option>
                  </select>
                </div>

                <Input
                  label={locale === "ar" ? "العنوان الكامل" : "Delivery Address"}
                  required
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                />

                <Button type="submit" isLoading={submitting} className="mt-2 w-full">
                  {locale === "ar"
                    ? "تأكيد الطلب — الدفع عند الاستلام"
                    : "Confirm COD Order"}
                </Button>

                {store.contact_phone && checkoutProduct && (
                  <a
                    href={
                      buildAlgerianWhatsAppUrl(
                        store.contact_phone,
                        locale === "ar"
                          ? `مرحباً، أريد طلب المنتج: ${checkoutProduct.name_ar} (${formatDzd(grandTotal)}) — الكمية: ${quantity}`
                          : `Bonjour, je souhaite commander : ${checkoutProduct.name_fr || checkoutProduct.name_ar} (${formatDzd(grandTotal)}) — Qté: ${quantity}`
                      ) ?? "#"
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 text-sm font-medium text-emerald-700 transition-colors hover:bg-emerald-100"
                  >
                    <MessageCircle className="h-4 w-4" />
                    {locale === "ar"
                      ? "أو اطلب مباشرة عبر واتساب"
                      : locale === "fr"
                        ? "Ou commander via WhatsApp"
                        : "Or order via WhatsApp"}
                  </a>
                )}
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
