import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthorizationError, requireTenantContext } from "@/lib/auth/tenant";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/commercial/helpers";

const createStoreSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(1000).optional().or(z.literal("")),
  contactPhone: z.string().trim().max(30).optional().or(z.literal("")),
  contactEmail: z.string().trim().email().optional().or(z.literal("")),
  status: z.enum(["draft", "active", "paused", "archived"]).default("active"),
  codEnabled: z.boolean().default(true),
  defaultLocale: z.enum(["ar", "fr", "en"]).default("ar"),
});

export async function GET() {
  try {
    const tenant = await requireTenantContext({
      requiredPermission: "stores:read",
    });
    const supabase = await createSupabaseServerClient();

    const { data: stores, error } = await supabase
      .from("stores")
      .select(
        "id, name, slug, custom_domain, description, logo_url, contact_phone, contact_email, status, created_at, updated_at, store_settings(default_locale, cod_enabled)"
      )
      .eq("merchant_id", tenant.merchantId)
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ stores: stores ?? [] });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load stores" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const tenant = await requireTenantContext({
      requiredPermission: "stores:write",
    });
    const body = await request.json();
    const parsed = createStoreSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const {
      name,
      description,
      contactPhone,
      contactEmail,
      status,
      codEnabled,
      defaultLocale,
    } = parsed.data;

    const supabase = await createSupabaseServerClient();

    const { data: store, error: storeError } = await supabase
      .from("stores")
      .insert({
        merchant_id: tenant.merchantId,
        name,
        slug: slugify(name, "store"),
        description: description || null,
        contact_phone: contactPhone || null,
        contact_email: contactEmail || null,
        status,
      })
      .select(
        "id, name, slug, custom_domain, description, logo_url, contact_phone, contact_email, status, created_at, updated_at"
      )
      .single();

    if (storeError || !store) {
      return NextResponse.json(
        { error: storeError?.message ?? "Failed to create store" },
        { status: 500 }
      );
    }

    await supabase.from("store_settings").insert({
      merchant_id: tenant.merchantId,
      store_id: store.id,
      default_locale: defaultLocale,
      cod_enabled: codEnabled,
    });

    await supabase.from("activity_logs").insert({
      merchant_id: tenant.merchantId,
      actor_user_id: tenant.userId,
      action: "store.created",
      resource_type: "store",
      resource_id: store.id,
      metadata: { name: store.name, status: store.status },
    });

    return NextResponse.json(
      {
        store: {
          ...store,
          store_settings: [{ default_locale: defaultLocale, cod_enabled: codEnabled }],
        },
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create store" },
      { status: 500 }
    );
  }
}
