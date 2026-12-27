"use client";

import React, { useEffect, useState } from "react";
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

export default function LoginPage() {
  const { dict, locale } = useI18n();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [redirectTo, setRedirectTo] = useState("/dashboard");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const urlError = params.get("error_description") || params.get("error");
    if (urlError) {
      setError(urlError.replace(/\+/g, " "));
    }
    const nextPath = params.get("redirect");
    if (nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")) {
      setRedirectTo(nextPath);
    }
  }, []);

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
      const supabase = createSupabaseBrowserClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        setError(signInError.message);
        return;
      }

      router.push(redirectTo);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication error");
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
          <CardTitle>{dict.auth.loginTitle}</CardTitle>
          <p className="text-sm text-ink-muted">{dict.auth.loginSubtitle}</p>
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

            <Input
              label={dict.auth.password}
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />

            <div className="flex justify-end">
              <Link
                href="/forgot-password"
                className="text-xs font-medium text-brand hover:underline"
              >
                {locale === "ar"
                  ? "نسيت كلمة المرور؟"
                  : locale === "fr"
                    ? "Mot de passe oublié ?"
                    : "Forgot password?"}
              </Link>
            </div>

            <Button type="submit" isLoading={loading} className="mt-1 w-full">
              {dict.auth.submitLogin}
            </Button>
          </form>

          <p className="mt-6 text-center text-xs text-ink-muted">
            {dict.auth.noAccount}{" "}
            <Link href="/register" className="font-semibold text-brand hover:underline">
              {dict.nav.register}
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
