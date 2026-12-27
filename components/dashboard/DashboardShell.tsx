"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Store,
  FolderTree,
  Package,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  Warehouse,
  ShoppingBag,
  Users,
  BarChart3,
  ShieldAlert,
  Truck,
} from "lucide-react";
import { WaslLogo } from "@/components/brand/WaslLogo";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { useI18n } from "@/lib/i18n/context";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

interface DashboardShellProps {
  merchantName: string;
  email: string;
  role: string;
  isSuperAdmin?: boolean;
  children: React.ReactNode;
}

export function DashboardShell({
  merchantName,
  email,
  role,
  isSuperAdmin = false,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { dict, locale } = useI18n();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const activeNav = [
    {
      href: "/dashboard",
      label: dict.nav.businessCenter,
      icon: LayoutDashboard,
      exact: true,
    },
    {
      href: "/dashboard/stores",
      label: dict.nav.stores,
      icon: Store,
      exact: false,
    },
    {
      href: "/dashboard/categories",
      label:
        locale === "ar"
          ? "الفئات"
          : locale === "fr"
            ? "Catégories"
            : "Categories",
      icon: FolderTree,
      exact: false,
    },
    {
      href: "/dashboard/products",
      label: dict.nav.products,
      icon: Package,
      exact: false,
    },
    {
      href: "/dashboard/orders",
      label: dict.nav.orders,
      icon: ShoppingBag,
      exact: false,
    },
    {
      href: "/dashboard/inventory",
      label: dict.nav.inventory,
      icon: Warehouse,
      exact: false,
    },
    {
      href: "/dashboard/delivery",
      label: dict.nav.logistics,
      icon: Truck,
      exact: false,
    },
  ];

  const upcomingNav = [
    { label: dict.nav.customers, icon: Users },
    { label: dict.nav.analytics, icon: BarChart3 },
  ];

  async function handleLogout() {
    setLoggingOut(true);
    try {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signOut();
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  function isActive(href: string, exact: boolean) {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex h-16 items-center justify-between border-b border-border px-5">
          <Link href="/dashboard" onClick={() => setMobileOpen(false)}>
            <WaslLogo size="sm" />
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-subtle lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-b border-border px-5 py-4">
          <p className="truncate text-sm font-bold text-ink">{merchantName}</p>
          <p className="mt-0.5 truncate text-xs text-ink-muted">{email}</p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <Badge variant="brand">
              <ShieldCheck className="h-3 w-3" />
              {locale === "ar"
                ? "حساب محمي"
                : locale === "fr"
                  ? "Espace isolé"
                  : "Protected"}
            </Badge>
            <Badge variant="neutral">{role}</Badge>
          </div>
        </div>

        <nav className="flex flex-col gap-1 p-3">
          {activeNav.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-brand-soft text-brand"
                    : "text-ink-muted hover:bg-surface-subtle hover:text-ink"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}

          {isSuperAdmin && (
            <Link
              href="/admin"
              onClick={() => setMobileOpen(false)}
              className="mt-3 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-semibold text-red-700 transition-colors hover:bg-red-100"
            >
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>
                {locale === "ar"
                  ? "لوحة مدير المنصة"
                  : "Platform Super Admin"}
              </span>
            </Link>
          )}

          <div className="mt-4 px-3.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
            {locale === "ar"
              ? "الوحدات القادمة"
              : locale === "fr"
                ? "Modules à venir"
                : "Upcoming Modules"}
          </div>

          {upcomingNav.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="flex items-center justify-between rounded-xl px-3.5 py-2 text-sm text-ink-subtle opacity-70"
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                <span className="rounded-md bg-surface-subtle px-1.5 py-0.5 text-[10px] font-semibold">
                  {locale === "ar"
                    ? "قريباً"
                    : locale === "fr"
                      ? "Bientôt"
                      : "Soon"}
                </span>
              </div>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-border p-3">
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start text-ink-muted hover:text-accent-crimson"
          onClick={handleLogout}
          isLoading={loggingOut}
        >
          <LogOut className="h-4 w-4" />
          <span>{dict.nav.logout}</span>
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-e border-border bg-surface lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">
          {sidebarContent}
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-surface shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-surface/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-xl border border-border p-2 text-ink-muted hover:bg-surface-subtle lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Badge variant="brand" className="hidden sm:inline-flex">
              {locale === "ar"
                ? "مساحة التاجر — الدفع عند الاستلام (58 ولاية)"
                : locale === "fr"
                  ? "Espace Marchand — COD 58 Wilayas"
                  : "Merchant Workspace — 58-Wilaya COD"}
            </Badge>
          </div>

          <div className="flex items-center gap-3">
            <LanguageSwitcher />
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
          {children}
        </main>
      </div>
    </div>
  );
}
