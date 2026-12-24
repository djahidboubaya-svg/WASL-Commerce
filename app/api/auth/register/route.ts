import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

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

function slugifyBusiness(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${base || "merchant"}-${suffix}`;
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
    const admin = createSupabaseAdminClient();

    // 1. Create Supabase Auth user
    const { data: authData, error: authError } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });

    if (authError || !authData.user) {
      return NextResponse.json(
        { error: authError?.message ?? "Unable to create user account" },
        { status: 400 }
      );
    }

    const userId = authData.user.id;

    // 2. Provision User profile, Organization, Merchant, and Business Owner membership
    const { error: userInsertError } = await admin.from("users").insert({
      id: userId,
      email,
      full_name: fullName,
      phone: phone || null,
      preferred_locale: locale,
      platform_role: "user",
    });

    if (userInsertError) {
      await admin.auth.admin.deleteUser(userId);
      return NextResponse.json(
        { error: "Failed to provision user profile" },
        { status: 500 }
      );
    }

    const { data: org, error: orgError } = await admin
      .from("organizations")
      .insert({ legal_name: businessName, country_code: "DZ" })
      .select("id")
      .single();

    if (orgError || !org) {
      await admin.auth.admin.deleteUser(userId);
      return NextResponse.json(
        { error: "Failed to provision organization" },
        { status: 500 }
      );
    }

    const { data: merchant, error: merchantError } = await admin
      .from("merchants")
      .insert({
        organization_id: org.id,
        business_name: businessName,
        slug: slugifyBusiness(businessName),
        contact_email: email,
        contact_phone: phone || null,
        status: "active",
      })
      .select("id, slug, business_name")
      .single();

    if (merchantError || !merchant) {
      await admin.auth.admin.deleteUser(userId);
      return NextResponse.json(
        { error: "Failed to provision merchant tenant" },
        { status: 500 }
      );
    }

    const { error: memberError } = await admin.from("merchant_members").insert({
      merchant_id: merchant.id,
      user_id: userId,
      role: "business_owner",
      is_active: true,
    });

    if (memberError) {
      await admin.auth.admin.deleteUser(userId);
      return NextResponse.json(
        { error: "Failed to assign business owner role" },
        { status: 500 }
      );
    }

    await admin.from("activity_logs").insert({
      merchant_id: merchant.id,
      actor_user_id: userId,
      action: "merchant.registered",
      resource_type: "merchant",
      resource_id: merchant.id,
      metadata: { locale },
    });

    return NextResponse.json(
      {
        message: "Merchant workspace created successfully",
        merchantId: merchant.id,
        merchantSlug: merchant.slug,
      },
      { status: 201 }
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unexpected server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
