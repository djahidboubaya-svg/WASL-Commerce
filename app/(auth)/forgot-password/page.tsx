"use client";

import React, { useState } from "react";
import Link from "next/link";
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

export default function ForgotPasswordPage() {
  const { dict, locale } = useI18n();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const configured = isSupabaseConfigured();

  const t = {
    ar: {
      title: "استعادة كلمة المرور",
      subtitle:
        "أدخل بريدك الإلكتروني المسجل وسنرسل لك رابطاً آمناً لإعادة تعيين كلمة المرور.",
      submit: "إرسال رابط الاستعادة",
      sentMsg:
        "إذا كان هذا البريد مسجلاً لدينا، فقد تم إرسال رابط إعادة تعيين كلمة المرور. يرجى التحقق من بريدك الوارد أو مجلد الرسائل غير المرغوب فيها.",
      backLogin: "العودة لتسجيل الدخول",
    },
    fr: {
      title: "Mot de passe oublié",
      subtitle:
        "Saisissez votre adresse e-mail pour recevoir un lien sécurisé de réinitialisation.",
      submit: "Envoyer le lien",
      sentMsg:
        "Si cette adresse est associée à un compte, un lien de réinitialisation vient d'être envoyé. Vérifiez votre boîte de réception ou vos spams.",
      backLogin: "Retour à la connexion",
    },
    en: {
      title: "Reset your password",
      subtitle:
        "Enter your registered email address and we will send you a secure password reset link.",
      submit: "Send Reset Link",
      sentMsg:
        "If an account exists for this email, a password reset link has been sent. Please check your inbox and spam folder.",
      backLogin: "Back to Sign In",
    },
  }[locale];

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (!configured) {
      setError(dict.auth.supabaseNotConfigured);
      return;
    }

    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=/reset-password`;
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        { redirectTo }
      );
      if (resetError) {
        setError(resetError.message);
        return;
      }
      setSent(true);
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

          {sent ? (
            <div
              role="status"
              className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs leading-relaxed font-medium text-emerald-800"
            >
              {t.sentMsg}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <Input
                label={dict.auth.email}
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="merchant@example.dz"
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
              {t.backLogin}
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
