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
import {
  createSupabaseBrowserClient,
  isSupabaseConfigured,
} from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const { dict, locale } = useI18n();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const configured = isSupabaseConfigured();

  const t = {
    ar: {
      title: "تعيين كلمة مرور جديدة",
      subtitle: "اختر كلمة مرور قوية من 8 أحرف على الأقل لحسابك.",
      newPass: "كلمة المرور الجديدة",
      confirmPass: "تأكيد كلمة المرور",
      mismatch: "كلمتا المرور غير متطابقتين.",
      submit: "حفظ كلمة المرور",
      done: "تم تحديث كلمة المرور بنجاح! يمكنك الدخول الآن.",
      goLogin: "الذهاب لتسجيل الدخول",
    },
    fr: {
      title: "Nouveau mot de passe",
      subtitle: "Choisissez un mot de passe robuste d'au moins 8 caractères.",
      newPass: "Nouveau mot de passe",
      confirmPass: "Confirmer le mot de passe",
      mismatch: "Les mots de passe ne correspondent pas.",
      submit: "Enregistrer",
      done: "Mot de passe mis à jour avec succès !",
      goLogin: "Se connecter",
    },
    en: {
      title: "Set a new password",
      subtitle: "Choose a strong password of at least 8 characters.",
      newPass: "New Password",
      confirmPass: "Confirm Password",
      mismatch: "Passwords do not match.",
      submit: "Save Password",
      done: "Password updated successfully! You can sign in now.",
      goLogin: "Go to Sign In",
    },
  }[locale];

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (!configured) {
      setError(dict.auth.supabaseNotConfigured);
      return;
    }

    if (password !== confirmPassword) {
      setError(t.mismatch);
      return;
    }

    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });
      if (updateError) {
        setError(updateError.message);
        return;
      }
      setSuccess(true);
      setTimeout(() => {
        router.push("/dashboard");
        router.refresh();
      }, 1200);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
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
          <CardTitle>{t.title}</CardTitle>
          <p className="text-sm text-ink-muted">{t.subtitle}</p>
        </CardHeader>

        <CardContent>
          {error && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700"
            >
              {error}
            </div>
          )}

          {success ? (
            <div
              role="status"
              className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-medium text-emerald-800"
            >
              {t.done}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <Input
                label={t.newPass}
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />

              <Input
                label={t.confirmPass}
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
              />

              <Button type="submit" isLoading={loading} className="w-full">
                {t.submit}
              </Button>
            </form>
          )}

          <p className="mt-6 text-center text-xs text-ink-muted">
            <Link
              href="/login"
              className="font-semibold text-brand hover:underline"
            >
              {t.goLogin}
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
