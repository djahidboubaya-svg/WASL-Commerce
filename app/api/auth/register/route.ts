import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
} from "@/lib/supabase/server";

const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  businessName: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  phone: z
    .string()
    .trim()
    .regex(/^(\+213|0)(5|6|7)[0-9]{8}$/, "Invalid Algerian mobile number")
    .optional()
    .or(z.literal("")),
  password: z.string().min(8).max(128),
  locale: z.enum(["ar", "fr", "en"]).default("ar"),
});

function hasConfiguredServiceRoleKey(): boolean {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  return Boolean(key && key !== "YOUR_SUPABASE_SERVICE_ROLE_KEY");
}

function resolveAppOrigin(request: Request): string {
  const forwardedHost = request.headers
    .get("x-forwarded-host")
    ?.split(",")[0]
    ?.trim();
  const forwardedProto =
    request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || "https";

  if (
    forwardedHost &&
    !forwardedHost.startsWith("localhost") &&
    !forwardedHost.startsWith("127.0.0.1")
  ) {
    return `${forwardedProto}://${forwardedHost}`;
  }

  const envUrl = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, "");
  if (envUrl && !envUrl.includes("localhost")) {
    return envUrl;
  }

  const requestOrigin = new URL(request.url).origin;
  if (!requestOrigin.includes("localhost")) {
    return requestOrigin;
  }

  return envUrl || requestOrigin;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { fullName, businessName, email, phone, password, locale } = parsed.data;
    const userMetadata = {
      full_name: fullName,
      business_name: businessName,
      phone: phone || null,
      locale,
    };

    // Atomic tenant provisioning (public.users, organizations, merchants,
    // merchant_members, activity_logs) is handled by the PostgreSQL trigger
    // `on_auth_user_created_provision_merchant` on `auth.users`.
    if (hasConfiguredServiceRoleKey()) {
      const admin = createSupabaseAdminClient();
      const { data: authData, error: authError } =
        await admin.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
          user_metadata: userMetadata,
        });

      if (authError || !authData.user) {
        return NextResponse.json(
          { error: authError?.message ?? "Unable to create user account" },
          { status: 400 }
        );
      }

      return NextResponse.json(
        {
          message: "Merchant workspace created successfully",
          signedIn: false,
          requiresEmailConfirmation: false,
        },
        { status: 201 }
      );
    }

    const supabase = await createSupabaseServerClient();
    const emailRedirectTo = `${resolveAppOrigin(request)}/auth/callback?next=/dashboard`;
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: userMetadata,
        emailRedirectTo,
      },
    });

    if (authError || !authData.user) {
      return NextResponse.json(
        { error: authError?.message ?? "Unable to create user account" },
        { status: 400 }
      );
    }

    // Supabase returns an empty identities array when signing up with an already-registered email.
    if (authData.user.identities && authData.user.identities.length === 0) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const signedIn = Boolean(authData.session);

    return NextResponse.json(
      {
        message: "Merchant workspace created successfully",
        signedIn,
        requiresEmailConfirmation: !signedIn,
      },
      { status: 201 }
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unexpected server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
