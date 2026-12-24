"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Package,
  Plus,
  Pencil,
  Trash2,
  Layers,
  Star,
  Search,
  ChevronDown,
  ChevronUp,
  ImagePlus,
  X,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { useI18n } from "@/lib/i18n/context";
import { formatDzd, getProductImageUrl } from "@/lib/commercial/helpers";
import { compressImageForUpload } from "@/lib/media/compressImage";

interface VariantItem {
  id: string;
  sku: string;
  barcode: string | null;
  attributes: Record<string, string>;
  price_override_dzd: number | null;
  is_available: boolean;
}

interface ProductImageItem {
  id: string;
  storage_path: string;
  is_primary: boolean;
  sort_order: number;
}

interface ProductItem {
  id: string;
  store_id: string;
  category_id: string | null;
  name_ar: string;
  name_fr: string | null;
  slug: string;
  description_ar: string | null;
  description_fr: string | null;
  sku: string | null;
  barcode: string | null;
  regular_price_dzd: number;
  promo_price_dzd: number | null;
  cost_price_dzd: number | null;
  is_available: boolean;
  is_featured: boolean;
  stores?: { name: string } | { name: string }[] | null;
  product_categories?:
    | { name_ar: string; name_fr: string | null }
    | { name_ar: string; name_fr: string | null }[]
    | null;
  product_images?: ProductImageItem[];
  product_variants?: VariantItem[];
}

interface StoreOption {
  id: string;
  name: string;
}

interface CategoryOption {
  id: string;
  name_ar: string;
  name_fr: string | null;
}

export default function ProductsPage() {
  const { locale } = useI18n();
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [stores, setStores] = useState<StoreOption[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [filterStoreId, setFilterStoreId] = useState("");
  const [expandedProductId, setExpandedProductId] = useState<string | null>(null);

  // Product form
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [storeId, setStoreId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [nameAr, setNameAr] = useState("");
  const [nameFr, setNameFr] = useState("");
  const [descriptionAr, setDescriptionAr] = useState("");
  const [sku, setSku] = useState("");
  const [regularPriceDzd, setRegularPriceDzd] = useState("");
  const [promoPriceDzd, setPromoPriceDzd] = useState("");
  const [costPriceDzd, setCostPriceDzd] = useState("");
  const [isAvailable, setIsAvailable] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);

  // Variant form (inside expanded product)
  const [variantSku, setVariantSku] = useState("");
  const [variantSize, setVariantSize] = useState("");
  const [variantColor, setVariantColor] = useState("");
  const [variantPrice, setVariantPrice] = useState("");
  const [addingVariant, setAddingVariant] = useState(false);
  const [uploadingProductId, setUploadingProductId] = useState<string | null>(null);

  const t = {
    ar: {
      title: "كتالوج المنتجات والمتغيرات",
      subtitle: "أدر منتجاتك، أسعارها بالدينار الجزائري، هوامش الربح، والمتغيرات.",
      add: "إضافة منتج",
      edit: "تعديل المنتج",
      save: "حفظ المنتج",
      cancel: "إلغاء",
      needStore: "أنشئ متجراً أولاً لتتمكن من إضافة المنتجات.",
      goStores: "الذهاب إلى المتاجر",
      search: "ابحث بالاسم أو SKU...",
      allStores: "جميع المتاجر",
      noCategory: "بدون فئة",
      store: "المتجر",
      category: "الفئة",
      nameAr: "اسم المنتج (عربي)",
      nameFr: "اسم المنتج (فرنسي)",
      descAr: "الوصف",
      sku: "رمز SKU",
      price: "السعر (دج)",
      promo: "سعر التخفيض (دج)",
      cost: "سعر التكلفة (دج)",
      available: "متوفر للبيع",
      featured: "منتج مميز",
      variants: "المتغيرات",
      addVariant: "إضافة متغير",
      size: "المقاس",
      color: "اللون",
      priceOverride: "سعر خاص (اختياري)",
      empty: "لا توجد منتجات مطابقة بعد.",
      deleteConfirm: "هل أنت متأكد من حذف هذا المنتج؟",
    },
    fr: {
      title: "Catalogue produits & variantes",
      subtitle: "Gérez vos produits en DZD, marges et déclinaisons (taille, couleur...).",
      add: "Ajouter un produit",
      edit: "Modifier le produit",
      save: "Enregistrer",
      cancel: "Annuler",
      needStore: "Créez d'abord une boutique pour ajouter des produits.",
      goStores: "Aller aux boutiques",
      search: "Rechercher par nom ou SKU...",
      allStores: "Toutes les boutiques",
      noCategory: "Sans catégorie",
      store: "Boutique",
      category: "Catégorie",
      nameAr: "Nom (Arabe)",
      nameFr: "Nom (Français)",
      descAr: "Description",
      sku: "Code SKU",
      price: "Prix (DZD)",
      promo: "Prix promo (DZD)",
      cost: "Coût d'achat (DZD)",
      available: "Disponible",
      featured: "Mis en avant",
      variants: "Variantes",
      addVariant: "Ajouter variante",
      size: "Taille",
      color: "Couleur",
      priceOverride: "Prix spécifique (opt.)",
      empty: "Aucun produit trouvé.",
      deleteConfirm: "Supprimer ce produit ?",
    },
    en: {
      title: "Product Catalog & Variants",
      subtitle: "Manage DZD-priced products, margins, and SKU variants.",
      add: "Add Product",
      edit: "Edit Product",
      save: "Save Product",
      cancel: "Cancel",
      needStore: "Create a store first before adding products.",
      goStores: "Go to Stores",
      search: "Search by name or SKU...",
      allStores: "All stores",
      noCategory: "No category",
      store: "Store",
      category: "Category",
      nameAr: "Product Name (Arabic)",
      nameFr: "Product Name (French)",
      descAr: "Description",
      sku: "SKU",
      price: "Regular Price (DZD)",
      promo: "Promo Price (DZD)",
      cost: "Cost Price (DZD)",
      available: "Available",
      featured: "Featured",
      variants: "Variants",
      addVariant: "Add Variant",
      size: "Size",
      color: "Color",
      priceOverride: "Price Override (opt.)",
      empty: "No products found.",
      deleteConfirm: "Delete this product?",
    },
  }[locale];

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [prodRes, storeRes, catRes] = await Promise.all([
        fetch("/api/products"),
        fetch("/api/stores"),
        fetch("/api/categories"),
      ]);
      const [prodData, storeData, catData] = await Promise.all([
        prodRes.json(),
        storeRes.json(),
        catRes.json(),
      ]);
      if (!prodRes.ok) throw new Error(prodData.error ?? "Failed to load products");
      setProducts(prodData.products ?? []);
      setStores(storeData.stores ?? []);
      setCategories(catData.categories ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (filterStoreId && p.store_id !== filterStoreId) return false;
      if (!q) return true;
      return (
        p.name_ar.toLowerCase().includes(q) ||
        (p.name_fr ?? "").toLowerCase().includes(q) ||
        (p.sku ?? "").toLowerCase().includes(q)
      );
    });
  }, [products, search, filterStoreId]);

  function resetForm() {
    setEditingId(null);
    setStoreId(stores[0]?.id ?? "");
    setCategoryId("");
    setNameAr("");
    setNameFr("");
    setDescriptionAr("");
    setSku("");
    setRegularPriceDzd("");
    setPromoPriceDzd("");
    setCostPriceDzd("");
    setIsAvailable(true);
    setIsFeatured(false);
    setShowForm(false);
  }

  function startEdit(p: ProductItem) {
    setEditingId(p.id);
    setStoreId(p.store_id);
    setCategoryId(p.category_id ?? "");
    setNameAr(p.name_ar);
    setNameFr(p.name_fr ?? "");
    setDescriptionAr(p.description_ar ?? "");
    setSku(p.sku ?? "");
    setRegularPriceDzd(String(p.regular_price_dzd));
    setPromoPriceDzd(p.promo_price_dzd !== null ? String(p.promo_price_dzd) : "");
    setCostPriceDzd(p.cost_price_dzd !== null ? String(p.cost_price_dzd) : "");
    setIsAvailable(p.is_available);
    setIsFeatured(p.is_featured);
    setShowForm(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const url = editingId ? `/api/products/${editingId}` : "/api/products";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storeId: storeId || stores[0]?.id,
          categoryId: categoryId || null,
          nameAr,
          nameFr,
          descriptionAr,
          sku,
          regularPriceDzd: Number(regularPriceDzd),
          promoPriceDzd: promoPriceDzd === "" ? null : Number(promoPriceDzd),
          costPriceDzd: costPriceDzd === "" ? null : Number(costPriceDzd),
          isAvailable,
          isFeatured,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to save product");
      resetForm();
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm(t.deleteConfirm)) return;
    const res = await fetch(`/api/products/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Failed to delete");
      return;
    }
    await loadData();
  }

  async function handleAddVariant(e: React.FormEvent, productId: string) {
    e.preventDefault();
    setAddingVariant(true);
    setError(null);
    try {
      const attributes: Record<string, string> = {};
      if (variantSize.trim()) attributes.size = variantSize.trim();
      if (variantColor.trim()) attributes.color = variantColor.trim();

      const res = await fetch(`/api/products/${productId}/variants`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sku: variantSku,
          attributes,
          priceOverrideDzd: variantPrice === "" ? null : Number(variantPrice),
          isAvailable: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to add variant");
      setVariantSku("");
      setVariantSize("");
      setVariantColor("");
      setVariantPrice("");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setAddingVariant(false);
    }
  }

  async function handleDeleteVariant(productId: string, variantId: string) {
    const res = await fetch(`/api/products/${productId}/variants/${variantId}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Failed to delete variant");
      return;
    }
    await loadData();
  }

  async function handleImageUpload(
    productId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingProductId(productId);
    setError(null);
    try {
      const optimizedFile = await compressImageForUpload(file);
      const formData = new FormData();
      formData.append("file", optimizedFile);
      const res = await fetch(`/api/products/${productId}/images`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Upload failed");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload error");
    } finally {
      setUploadingProductId(null);
      e.target.value = "";
    }
  }

  async function handleImageDelete(productId: string, imageId: string) {
    const res = await fetch(
      `/api/products/${productId}/images?imageId=${encodeURIComponent(imageId)}`,
      { method: "DELETE" }
    );
    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Failed to delete image");
      return;
    }
    await loadData();
  }

  function getStoreName(p: ProductItem) {
    if (!p.stores) return "";
    const rel = Array.isArray(p.stores) ? p.stores[0] : p.stores;
    return rel?.name ?? "";
  }

  function getCategoryName(p: ProductItem) {
    if (!p.product_categories) return null;
    const rel = Array.isArray(p.product_categories)
      ? p.product_categories[0]
      : p.product_categories;
    return locale === "fr" && rel?.name_fr ? rel.name_fr : rel?.name_ar ?? null;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">{t.title}</h1>
          <p className="mt-1 text-sm text-ink-muted">{t.subtitle}</p>
        </div>
        {stores.length > 0 && (
          <Button
            onClick={() => {
              resetForm();
              setStoreId(stores[0]?.id ?? "");
              setShowForm(true);
            }}
          >
            <Plus className="h-4 w-4" />
            {t.add}
          </Button>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {!loading && stores.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            <p className="text-sm text-ink-muted">{t.needStore}</p>
            <Link href="/dashboard/stores">
              <Button size="sm">{t.goStores}</Button>
            </Link>
          </CardContent>
        </Card>
      )}

      {showForm && stores.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>{editingId ? t.edit : t.add}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-ink">{t.store}</label>
                <select
                  required
                  value={storeId}
                  onChange={(e) => setStoreId(e.target.value)}
                  className="h-10 rounded-xl border border-border-strong bg-surface px-3.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
                >
                  {stores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-ink">{t.category}</label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="h-10 rounded-xl border border-border-strong bg-surface px-3.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
                >
                  <option value="">{t.noCategory}</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name_ar}
                      {c.name_fr ? ` — ${c.name_fr}` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <Input
                label={t.nameAr}
                required
                value={nameAr}
                onChange={(e) => setNameAr(e.target.value)}
                placeholder="قميص قطني فاخر"
              />
              <Input
                label={t.nameFr}
                value={nameFr}
                onChange={(e) => setNameFr(e.target.value)}
                placeholder="Chemise en coton"
              />
              <Input
                label={t.sku}
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="PROD-001"
              />
              <Input
                label={t.price}
                type="number"
                min={0}
                step="0.01"
                required
                value={regularPriceDzd}
                onChange={(e) => setRegularPriceDzd(e.target.value)}
                placeholder="3500"
              />
              <Input
                label={t.promo}
                type="number"
                min={0}
                step="0.01"
                value={promoPriceDzd}
                onChange={(e) => setPromoPriceDzd(e.target.value)}
                placeholder="2900"
              />
              <Input
                label={t.cost}
                type="number"
                min={0}
                step="0.01"
                value={costPriceDzd}
                onChange={(e) => setCostPriceDzd(e.target.value)}
                placeholder="1800"
              />
              <div className="sm:col-span-2">
                <Input
                  label={t.descAr}
                  value={descriptionAr}
                  onChange={(e) => setDescriptionAr(e.target.value)}
                />
              </div>

              <div className="flex flex-wrap gap-6 sm:col-span-2">
                <label className="flex items-center gap-2 text-sm text-ink">
                  <input
                    type="checkbox"
                    checked={isAvailable}
                    onChange={(e) => setIsAvailable(e.target.checked)}
                    className="h-4 w-4 rounded accent-brand"
                  />
                  <span>{t.available}</span>
                </label>
                <label className="flex items-center gap-2 text-sm text-ink">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                    className="h-4 w-4 rounded accent-brand"
                  />
                  <span>{t.featured}</span>
                </label>
              </div>

              <div className="flex gap-2 sm:col-span-2">
                <Button type="submit" isLoading={saving}>
                  {t.save}
                </Button>
                <Button type="button" variant="outline" onClick={resetForm}>
                  {t.cancel}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {stores.length > 0 && (
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-3 start-3.5 h-4 w-4 text-ink-subtle" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.search}
              className="h-10 w-full rounded-xl border border-border-strong bg-surface ps-10 pe-3.5 text-sm text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
            />
          </div>
          <select
            value={filterStoreId}
            onChange={(e) => setFilterStoreId(e.target.value)}
            className="h-10 rounded-xl border border-border-strong bg-surface px-3.5 text-sm text-ink focus:border-brand focus:outline-none"
          >
            <option value="">{t.allStores}</option>
            {stores.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {loading ? (
        <div className="h-48 animate-pulse rounded-2xl border border-border bg-surface" />
      ) : stores.length > 0 && filteredProducts.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <div className="rounded-2xl bg-amber-50 p-3 text-amber-800">
              <Package className="h-6 w-6" />
            </div>
            <p className="mt-3 text-sm text-ink-muted">{t.empty}</p>
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-col gap-4">
          {filteredProducts.map((p) => {
            const variants = p.product_variants ?? [];
            const images = p.product_images ?? [];
            const expanded = expandedProductId === p.id;
            const effectivePrice = p.promo_price_dzd ?? p.regular_price_dzd;
            const margin =
              p.cost_price_dzd !== null && effectivePrice > 0
                ? Math.round(
                    ((effectivePrice - p.cost_price_dzd) / effectivePrice) * 100
                  )
                : null;

            return (
              <Card key={p.id}>
                <CardContent className="flex flex-col gap-4 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-ink">
                          {p.name_ar}
                        </h3>
                        {p.name_fr && (
                          <span className="text-sm text-ink-muted">
                            ({p.name_fr})
                          </span>
                        )}
                        <Badge variant={p.is_available ? "brand" : "danger"}>
                          {p.is_available ? t.available : "Off"}
                        </Badge>
                        {p.is_featured && (
                          <Badge variant="amber">
                            <Star className="h-3 w-3" />
                            {t.featured}
                          </Badge>
                        )}
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                        <Badge variant="neutral">{getStoreName(p)}</Badge>
                        {getCategoryName(p) && (
                          <Badge variant="sky">{getCategoryName(p)}</Badge>
                        )}
                        {p.sku && (
                          <span className="font-mono text-ink-subtle">
                            SKU: {p.sku}
                          </span>
                        )}
                      </div>

                      {/* Product Images Strip & Upload */}
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {images.map((img) => (
                          <div
                            key={img.id}
                            className="group relative h-14 w-14 overflow-hidden rounded-xl border border-border bg-surface-subtle"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={getProductImageUrl(img.storage_path)}
                              alt={p.name_ar}
                              className="h-full w-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() => handleImageDelete(p.id, img.id)}
                              className="absolute end-0.5 top-0.5 rounded-full bg-slate-900/70 p-0.5 text-white opacity-0 transition-opacity group-hover:opacity-100"
                              aria-label="Delete image"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                        <label className="inline-flex h-14 cursor-pointer items-center gap-1.5 rounded-xl border border-dashed border-border-strong px-3 text-xs font-medium text-ink-muted hover:border-brand hover:text-brand">
                          <ImagePlus className="h-4 w-4" />
                          <span>
                            {uploadingProductId === p.id
                              ? "..."
                              : locale === "ar"
                                ? "إضافة صورة"
                                : "Add photo"}
                          </span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/avif"
                            className="hidden"
                            disabled={uploadingProductId === p.id}
                            onChange={(e) => handleImageUpload(p.id, e)}
                          />
                        </label>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-end">
                        <p className="text-base font-bold text-ink">
                          {formatDzd(effectivePrice)}
                        </p>
                        {p.promo_price_dzd !== null && (
                          <p className="text-xs text-ink-subtle line-through">
                            {formatDzd(p.regular_price_dzd)}
                          </p>
                        )}
                        {margin !== null && (
                          <p className="text-[11px] font-medium text-brand">
                            Margin: {margin}%
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setExpandedProductId(expanded ? null : p.id)
                          }
                        >
                          <Layers className="h-3.5 w-3.5" />
                          <span>
                            {t.variants} ({variants.length})
                          </span>
                          {expanded ? (
                            <ChevronUp className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" />
                          )}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => startEdit(p)}
                          aria-label="Edit product"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleDelete(p.id)}
                          className="text-ink-muted hover:text-accent-crimson"
                          aria-label="Delete product"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  {expanded && (
                    <div className="rounded-xl border border-border bg-surface-subtle/60 p-4">
                      <h4 className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-muted">
                        {t.variants}
                      </h4>

                      {variants.length > 0 && (
                        <div className="mb-4 divide-y divide-border rounded-xl border border-border bg-surface">
                          {variants.map((v) => (
                            <div
                              key={v.id}
                              className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                            >
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono font-semibold text-ink">
                                  {v.sku}
                                </span>
                                {Object.entries(v.attributes ?? {}).map(
                                  ([k, val]) => (
                                    <Badge key={k} variant="neutral">
                                      {k}: {val}
                                    </Badge>
                                  )
                                )}
                              </div>
                              <div className="flex items-center gap-3">
                                <span className="font-medium text-ink">
                                  {v.price_override_dzd !== null
                                    ? formatDzd(v.price_override_dzd)
                                    : formatDzd(effectivePrice)}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteVariant(p.id, v.id)}
                                  className="text-ink-subtle hover:text-accent-crimson"
                                  aria-label="Delete variant"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      <form
                        onSubmit={(e) => handleAddVariant(e, p.id)}
                        className="grid gap-2 sm:grid-cols-5"
                      >
                        <Input
                          required
                          placeholder="SKU (ex: TSH-L-BLK)"
                          value={variantSku}
                          onChange={(e) => setVariantSku(e.target.value)}
                        />
                        <Input
                          placeholder={t.size}
                          value={variantSize}
                          onChange={(e) => setVariantSize(e.target.value)}
                        />
                        <Input
                          placeholder={t.color}
                          value={variantColor}
                          onChange={(e) => setVariantColor(e.target.value)}
                        />
                        <Input
                          type="number"
                          min={0}
                          step="0.01"
                          placeholder={t.priceOverride}
                          value={variantPrice}
                          onChange={(e) => setVariantPrice(e.target.value)}
                        />
                        <Button
                          type="submit"
                          size="md"
                          isLoading={addingVariant}
                        >
                          <Plus className="h-4 w-4" />
                          {t.addVariant}
                        </Button>
                      </form>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
