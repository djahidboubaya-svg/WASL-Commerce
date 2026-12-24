"use client";

import React, { useCallback, useEffect, useState } from "react";
import { FolderTree, Plus, Pencil, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { useI18n } from "@/lib/i18n/context";

interface CategoryItem {
  id: string;
  store_id: string | null;
  name_ar: string;
  name_fr: string | null;
  slug: string;
  sort_order: number;
  stores?: { name: string } | { name: string }[] | null;
}

interface StoreOption {
  id: string;
  name: string;
}

export default function CategoriesPage() {
  const { locale } = useI18n();
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [stores, setStores] = useState<StoreOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [nameAr, setNameAr] = useState("");
  const [nameFr, setNameFr] = useState("");
  const [storeId, setStoreId] = useState("");
  const [sortOrder, setSortOrder] = useState("0");

  const t = {
    ar: {
      title: "فئات المنتجات",
      subtitle: "نظّم كتالوج منتجاتك بفئات ثنائية اللغة (عربي / فرنسي).",
      add: "إضافة فئة",
      edit: "تعديل الفئة",
      save: "حفظ",
      cancel: "إلغاء",
      nameAr: "الاسم بالعربية",
      nameFr: "الاسم بالفرنسية (اختياري)",
      store: "المتجر (اختياري — جميع المتاجر)",
      allStores: "جميع المتاجر",
      sortOrder: "الترتيب",
      empty: "لا توجد فئات بعد. أضف أول فئة لتنظيم منتجاتك.",
      deleteConfirm: "هل تريد حذف هذه الفئة؟",
    },
    fr: {
      title: "Catégories de produits",
      subtitle: "Organisez votre catalogue avec des catégories bilingues AR / FR.",
      add: "Ajouter une catégorie",
      edit: "Modifier la catégorie",
      save: "Enregistrer",
      cancel: "Annuler",
      nameAr: "Nom (Arabe)",
      nameFr: "Nom (Français, optionnel)",
      store: "Boutique (optionnel — toutes)",
      allStores: "Toutes les boutiques",
      sortOrder: "Ordre",
      empty: "Aucune catégorie pour le moment.",
      deleteConfirm: "Supprimer cette catégorie ?",
    },
    en: {
      title: "Product Categories",
      subtitle: "Organize your product catalog with bilingual AR / FR categories.",
      add: "Add Category",
      edit: "Edit Category",
      save: "Save",
      cancel: "Cancel",
      nameAr: "Arabic Name",
      nameFr: "French Name (optional)",
      store: "Store (optional — all stores)",
      allStores: "All stores",
      sortOrder: "Sort Order",
      empty: "No categories yet. Add your first category.",
      deleteConfirm: "Delete this category?",
    },
  }[locale];

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [catRes, storeRes] = await Promise.all([
        fetch("/api/categories"),
        fetch("/api/stores"),
      ]);
      const catData = await catRes.json();
      const storeData = await storeRes.json();
      if (!catRes.ok) throw new Error(catData.error ?? "Failed to load categories");
      setCategories(catData.categories ?? []);
      setStores(storeData.stores ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function resetForm() {
    setEditingId(null);
    setNameAr("");
    setNameFr("");
    setStoreId("");
    setSortOrder("0");
    setShowForm(false);
  }

  function startEdit(cat: CategoryItem) {
    setEditingId(cat.id);
    setNameAr(cat.name_ar);
    setNameFr(cat.name_fr ?? "");
    setStoreId(cat.store_id ?? "");
    setSortOrder(String(cat.sort_order));
    setShowForm(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const url = editingId ? `/api/categories/${editingId}` : "/api/categories";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nameAr,
          nameFr,
          storeId: storeId || null,
          sortOrder: Number(sortOrder) || 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to save category");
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
    const res = await fetch(`/api/categories/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Failed to delete");
      return;
    }
    await loadData();
  }

  function getStoreName(cat: CategoryItem) {
    if (!cat.stores) return t.allStores;
    const rel = Array.isArray(cat.stores) ? cat.stores[0] : cat.stores;
    return rel?.name ?? t.allStores;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">{t.title}</h1>
          <p className="mt-1 text-sm text-ink-muted">{t.subtitle}</p>
        </div>
        <Button
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
        >
          <Plus className="h-4 w-4" />
          {t.add}
        </Button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>{editingId ? t.edit : t.add}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
              <Input
                label={t.nameAr}
                required
                value={nameAr}
                onChange={(e) => setNameAr(e.target.value)}
                placeholder="ملابس رجالية"
              />
              <Input
                label={t.nameFr}
                value={nameFr}
                onChange={(e) => setNameFr(e.target.value)}
                placeholder="Vêtements Homme"
              />
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-ink">{t.store}</label>
                <select
                  value={storeId}
                  onChange={(e) => setStoreId(e.target.value)}
                  className="h-10 rounded-xl border border-border-strong bg-surface px-3.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
                >
                  <option value="">{t.allStores}</option>
                  {stores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <Input
                label={t.sortOrder}
                type="number"
                min={0}
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
              />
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

      {loading ? (
        <div className="h-40 animate-pulse rounded-2xl border border-border bg-surface" />
      ) : categories.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <div className="rounded-2xl bg-sky-50 p-3 text-sky-700">
              <FolderTree className="h-6 w-6" />
            </div>
            <p className="mt-3 text-sm text-ink-muted">{t.empty}</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="divide-y divide-border">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-ink">{cat.name_ar}</span>
                      {cat.name_fr && (
                        <span className="text-sm text-ink-muted">
                          • {cat.name_fr}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-xs text-ink-subtle">
                      <Badge variant="neutral">{getStoreName(cat)}</Badge>
                      <span className="font-mono">/{cat.slug}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => startEdit(cat)}
                      aria-label="Edit category"
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDelete(cat.id)}
                      className="text-ink-muted hover:text-accent-crimson"
                      aria-label="Delete category"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
