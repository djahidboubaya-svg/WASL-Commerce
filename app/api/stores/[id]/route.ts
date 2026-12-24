import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthorizationError, requireTenantContext } from "@/lib/auth/tenant";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const updateStoreSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(1000).nullable().optional(),
  contactPhone: z.string().trim().max(30).nullable().optional(),
  contactEmail: z.string().trim().email().nullable().optional().or(z.literal("")),
  status: z.enum(["draft", "active", "paused", "archived"]).optional(),
  codEnabled: z.boolean().optional(),
  defaultLocale: z.enum(["ar", "fr", "en"]).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const tenant = await requireTenantContext({
      requiredPermission: "stores:write",
    });
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateStoreSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();
    const updatePayload: Record<string, unknown> = {};
    if (parsed.data.name !== undefined) updatePayload.name = parsed.data.name;
    if (parsed.data.description !== undefined)
      updatePayload.description = parsed.data.description || null;
    if (parsed.data.contactPhone !== undefined)
      updatePayload.contact_phone = parsed.data.contactPhone || null;
    if (parsed.data.contactEmail !== undefined)
      updatePayload.contact_email = parsed.data.contactEmail || null;
    if (parsed.data.status !== undefined) updatePayload.status = parsed.data.status;

    if (Object.keys(updatePayload).length > 0) {
      const { error } = await supabase
        .from("stores")
        .update(updatePayload)
        .eq("id", id)
        .eq("merchant_id", tenant.merchantId);

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
    }

    if (
      parsed.data.codEnabled !== undefined ||
      parsed.data.defaultLocale !== undefined
    ) {
      const settingsUpdate: Record<string, unknown> = {};
      if (parsed.data.codEnabled !== undefined)
        settingsUpdate.cod_enabled = parsed.data.codEnabled;
      if (parsed.data.defaultLocale !== undefined)
        settingsUpdate.default_locale = parsed.data.defaultLocale;

      await supabase
        .from("store_settings")
        .upsert(
          {
            merchant_id: tenant.merchantId,
            store_id: id,
            ...settingsUpdate,
          },
          { onConflict: "store_id" }
        );
    }

    const { data: store, error: fetchError } = await supabase
      .from("stores")
      .select(
        "id, name, slug, custom_domain, description, logo_url, contact_phone, contact_email, status, created_at, updated_at, store_settings(default_locale, cod_enabled)"
      )
      .eq("id", id)
      .eq("merchant_id", tenant.merchantId)
      .single();

    if (fetchError || !store) {
      return NextResponse.json({ error: "Store not found" }, { status: 404 });
    }

    return NextResponse.json({ store });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update store" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const tenant = await requireTenantContext({
      requiredPermission: "stores:write",
    });
    const { id } = await context.params;
    const supabase = await createSupabaseServerClient();

    const { error } = await supabase
      .from("stores")
      .delete()
      .eq("id", id)
      .eq("merchant_id", tenant.merchantId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    await supabase.from("activity_logs").insert({
      merchant_id: tenant.merchantId,
      actor_user_id: tenant.userId,
      action: "store.deleted",
      resource_type: "store",
      resource_id: id,
      metadata: {},
    });

    return NextResponse.json({ deleted: true });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete store" },
      { status: 500 }
    );
  }
}
