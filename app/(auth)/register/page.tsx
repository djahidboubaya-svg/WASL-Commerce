"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { WaslLogo } from "@/components/brand/WaslLogo";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { useI18n } from "@/lib/i18n/context";
import { isSupabaseConfigured } from "@/lib/supabase/client";

export default function RegisterPage() {
  const { dict, locale } = useI18n();
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [confirmationSent, setConfirmationSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const configured = isSupabaseConfigured();

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (!configured) {
      setError(dict.auth.supabaseNotConfigured);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          businessName,
          email,
          phone,
          password,
          locale,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        setError(payload.error ?? "Registration failed");
        return;
      }

      if (payload.signedIn) {
        router.push("/dashboard");
        router.refresh();
        return;
      }

      if (payload.requiresEmailConfirmation) {
        setConfirmationSent(true);
        return;
      }

      router.push("/login?registered=1");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unexpected error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12">
      <div className="mb-8 flex w-full max-w-md items-center justify-between">
        <Link href="/">
          <WaslLogo size="sm" />
        </Link>
        <LanguageSwitcher />
      </div>

      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>{dict.auth.registerTitle}</CardTitle>
          <p className="text-sm text-ink-muted">{dict.auth.registerSubtitle}</p>
        </CardHeader>

        <CardContent>
          {!configured && (
            <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
              {dict.auth.supabaseNotConfigured}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700"
            >
              {error}
            </div>
          )}

          {confirmationSent && (
            <div
              role="status"
              className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs leading-relaxed font-medium text-emerald-800"
            >
              {locale === "ar"
                ? "تم إنشاء حسابك ومساحة عمل مؤسستك بنجاح! يرجى فتح بريدك الإلكتروني وتأكيد الحساب قبل تسجيل الدخول."
                : locale === "fr"
                  ? "Votre compte et votre espace commercial ont été créés avec succès ! Veuillez confirmer votre e-mail avant de vous connecter."
                  : "Your account and merchant workspace were created! Please check your email to confirm your account before signing in."}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <Input
              label={dict.auth.fullName}
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />

            <Input
              label={dict.auth.businessName}
              required
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
            />

            <Input
              label={dict.auth.email}
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@company.dz"
            />

            <Input
              label={dict.auth.phone}
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0550123456"
            />

            <Input
              label={dict.auth.password}
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />

            <Button type="submit" isLoading={loading} className="mt-2 w-full">
              {dict.auth.submitRegister}
            </Button>
          </form>

          <p className="mt-6 text-center text-xs text-ink-muted">
            {dict.auth.hasAccount}{" "}
            <Link href="/login" className="font-semibold text-brand hover:underline">
              {dict.nav.login}
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
