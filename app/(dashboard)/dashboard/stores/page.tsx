"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Store, Plus, Trash2, Pencil, Phone, Mail, CheckCircle2, ExternalLink } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { useI18n } from "@/lib/i18n/context";

interface StoreItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  contact_phone: string | null;
  contact_email: string | null;
  status: "draft" | "active" | "paused" | "archived";
  created_at: string;
  store_settings?:
    | { default_locale: "ar" | "fr" | "en"; cod_enabled: boolean }[]
    | { default_locale: "ar" | "fr" | "en"; cod_enabled: boolean }
    | null;
}

function getSettings(store: StoreItem) {
  if (!store.store_settings) return { default_locale: "ar" as const, cod_enabled: true };
  return Array.isArray(store.store_settings)
    ? store.store_settings[0] ?? { default_locale: "ar" as const, cod_enabled: true }
    : store.store_settings;
}

export default function StoresPage() {
  const { locale } = useI18n();
  const [stores, setStores] = useState<StoreItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [status, setStatus] = useState<"draft" | "active" | "paused" | "archived">("active");
  const [codEnabled, setCodEnabled] = useState(true);

  const t = {
    ar: {
      title: "إدارة المتاجر",
      subtitle: "أنشئ وأدر متاجرك المستقلة وإعدادات الدفع عند الاستلام.",
      add: "إنشاء متجر جديد",
      edit: "تعديل المتجر",
      save: "حفظ المتجر",
      cancel: "إلغاء",
      name: "اسم المتجر",
      desc: "وصف مختصر",
      phone: "هاتف التواصل",
      email: "البريد الإلكتروني",
      status: "الحالة",
      cod: "تفعيل الدفع عند الاستلام (COD)",
      empty: "لا يوجد أي متجر بعد. أنشئ متجرك الأول لتبدأ إضافة المنتجات.",
      deleteConfirm: "هل أنت متأكد من حذف هذا المتجر؟ سيؤدي ذلك لحذف منتجاته.",
      statuses: {
        active: "نشط",
        draft: "مسودة",
        paused: "متوقف مؤقتاً",
        archived: "مؤرشف",
      },
    },
    fr: {
      title: "Gestion des boutiques",
      subtitle: "Créez et pilotez vos boutiques indépendantes et options COD.",
      add: "Créer une boutique",
      edit: "Modifier la boutique",
      save: "Enregistrer",
      cancel: "Annuler",
      name: "Nom de la boutique",
      desc: "Description",
      phone: "Téléphone",
      email: "E-mail",
      status: "Statut",
      cod: "Paiement à la livraison (COD) activé",
      empty: "Aucune boutique pour le moment. Créez votre première boutique.",
      deleteConfirm: "Supprimer cette boutique et ses produits ?",
      statuses: {
        active: "Active",
        draft: "Brouillon",
        paused: "En pause",
        archived: "Archivée",
      },
    },
    en: {
      title: "Store Management",
      subtitle: "Create and manage your independent storefronts and COD settings.",
      add: "Create Store",
      edit: "Edit Store",
      save: "Save Store",
      cancel: "Cancel",
      name: "Store Name",
      desc: "Description",
      phone: "Contact Phone",
      email: "Contact Email",
      status: "Status",
      cod: "Cash on Delivery (COD) enabled",
      empty: "No stores yet. Create your first store to start adding products.",
      deleteConfirm: "Are you sure you want to delete this store and its products?",
      statuses: {
        active: "Active",
        draft: "Draft",
        paused: "Paused",
        archived: "Archived",
      },
    },
  }[locale];

  const loadStores = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/stores");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to load stores");
      setStores(data.stores ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStores();
  }, [loadStores]);

  function resetForm() {
    setEditingId(null);
    setName("");
    setDescription("");
    setContactPhone("");
    setContactEmail("");
    setStatus("active");
    setCodEnabled(true);
    setShowForm(false);
  }

  function startEdit(store: StoreItem) {
    const settings = getSettings(store);
    setEditingId(store.id);
    setName(store.name);
    setDescription(store.description ?? "");
    setContactPhone(store.contact_phone ?? "");
    setContactEmail(store.contact_email ?? "");
    setStatus(store.status);
    setCodEnabled(settings.cod_enabled);
    setShowForm(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const url = editingId ? `/api/stores/${editingId}` : "/api/stores";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description,
          contactPhone,
          contactEmail,
          status,
          codEnabled,
          defaultLocale: locale,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to save store");
      resetForm();
      await loadStores();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm(t.deleteConfirm)) return;
    setError(null);
    const res = await fetch(`/api/stores/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Failed to delete");
      return;
    }
    await loadStores();
  }

  const statusVariant = (s: StoreItem["status"]) => {
    if (s === "active") return "brand" as const;
    if (s === "paused") return "amber" as const;
    if (s === "archived") return "danger" as const;
    return "neutral" as const;
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">{t.title}</h1>
          <p className="mt-1 text-sm text-ink-muted">{t.subtitle}</p>
        </div>
        <Button
          onClick={() => {
            if (showForm && !editingId) {
              resetForm();
            } else {
              resetForm();
              setShowForm(true);
            }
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
                label={t.name}
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="WASL Main Store"
              />

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-ink">{t.status}</label>
                <select
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value as StoreItem["status"])
                  }
                  className="h-10 rounded-xl border border-border-strong bg-surface px-3.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
                >
                  <option value="active">{t.statuses.active}</option>
                  <option value="draft">{t.statuses.draft}</option>
                  <option value="paused">{t.statuses.paused}</option>
                  <option value="archived">{t.statuses.archived}</option>
                </select>
              </div>

              <Input
                label={t.phone}
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="0770123456"
              />

              <Input
                label={t.email}
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="store@company.dz"
              />

              <div className="sm:col-span-2">
                <Input
                  label={t.desc}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <label className="flex items-center gap-2 text-sm text-ink sm:col-span-2">
                <input
                  type="checkbox"
                  checked={codEnabled}
                  onChange={(e) => setCodEnabled(e.target.checked)}
                  className="h-4 w-4 rounded border-border-strong accent-brand"
                />
                <span>{t.cod}</span>
              </label>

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
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-40 animate-pulse rounded-2xl border border-border bg-surface"
            />
          ))}
        </div>
      ) : stores.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <div className="rounded-2xl bg-brand-soft p-3 text-brand">
              <Store className="h-6 w-6" />
            </div>
            <p className="mt-3 text-sm text-ink-muted">{t.empty}</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {stores.map((store) => {
            const settings = getSettings(store);
            return (
              <Card key={store.id}>
                <CardContent className="flex flex-col gap-4 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-ink">
                          {store.name}
                        </h3>
                        <Badge variant={statusVariant(store.status)}>
                          {t.statuses[store.status]}
                        </Badge>
                      </div>
                      <p className="mt-1 font-mono text-xs text-ink-subtle">
                        /{store.slug}
                      </p>
                    </div>

                    <div className="flex items-center gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => startEdit(store)}
                        aria-label="Edit store"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDelete(store.id)}
                        className="text-ink-muted hover:text-accent-crimson"
                        aria-label="Delete store"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {store.description && (
                    <p className="text-sm text-ink-muted">{store.description}</p>
                  )}

                  <div className="flex flex-wrap items-center gap-3 text-xs text-ink-muted">
                    {store.contact_phone && (
                      <span className="inline-flex items-center gap-1">
                        <Phone className="h-3.5 w-3.5" />
                        {store.contact_phone}
                      </span>
                    )}
                    {store.contact_email && (
                      <span className="inline-flex items-center gap-1">
                        <Mail className="h-3.5 w-3.5" />
                        {store.contact_email}
                      </span>
                    )}
                    {settings.cod_enabled && (
                      <Badge variant="sky">
                        <CheckCircle2 className="h-3 w-3" />
                        COD
                      </Badge>
                    )}
                    {store.status === "active" && (
                      <a
                        href={`/s/${store.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-brand hover:underline"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        {locale === "ar" ? "فتح المتجر العام" : "Open Storefront"}
                      </a>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
