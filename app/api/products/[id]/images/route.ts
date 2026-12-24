import { NextResponse } from "next/server";
import { AuthorizationError, requireTenantContext } from "@/lib/auth/tenant";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const tenant = await requireTenantContext({
      requiredPermission: "products:write",
    });
    const { id: productId } = await context.params;
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Image file is required" }, { status: 400 });
    }

    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Only JPG, PNG, WebP, or AVIF images are allowed" },
        { status: 400 }
      );
    }

    if (file.size > MAX_SIZE_BYTES) {
      return NextResponse.json(
        { error: "Image size must be 5 MB or less" },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();

    const { data: product } = await supabase
      .from("products")
      .select("id")
      .eq("id", productId)
      .eq("merchant_id", tenant.merchantId)
      .single();

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const ext = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "webp";
    const storagePath = `${tenant.merchantId}/${productId}/${crypto.randomUUID()}.${ext}`;
    const arrayBuffer = await file.arrayBuffer();

    const { error: uploadError } = await supabase.storage
      .from("product-images")
      .upload(storagePath, arrayBuffer, {
        contentType: file.type,
        cacheControl: "31536000",
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json({ error: uploadError.message }, { status: 500 });
    }

    const { count } = await supabase
      .from("product_images")
      .select("id", { count: "exact", head: true })
      .eq("product_id", productId);

    const { data: image, error: dbError } = await supabase
      .from("product_images")
      .insert({
        merchant_id: tenant.merchantId,
        product_id: productId,
        storage_path: storagePath,
        alt_text: file.name,
        sort_order: count ?? 0,
        is_primary: (count ?? 0) === 0,
      })
      .select("id, storage_path, alt_text, sort_order, is_primary")
      .single();

    if (dbError || !image) {
      await supabase.storage.from("product-images").remove([storagePath]);
      return NextResponse.json(
        { error: dbError?.message ?? "Failed to save image metadata" },
        { status: 500 }
      );
    }

    return NextResponse.json({ image }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload failed" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const tenant = await requireTenantContext({
      requiredPermission: "products:write",
    });
    const { id: productId } = await context.params;
    const { searchParams } = new URL(request.url);
    const imageId = searchParams.get("imageId");

    if (!imageId) {
      return NextResponse.json({ error: "imageId is required" }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();
    const { data: existing } = await supabase
      .from("product_images")
      .select("id, storage_path, is_primary")
      .eq("id", imageId)
      .eq("product_id", productId)
      .eq("merchant_id", tenant.merchantId)
      .single();

    if (!existing) {
      return NextResponse.json({ error: "Image not found" }, { status: 404 });
    }

    await supabase.storage.from("product-images").remove([existing.storage_path]);
    await supabase
      .from("product_images")
      .delete()
      .eq("id", imageId)
      .eq("merchant_id", tenant.merchantId);

    // Promote the next remaining image as primary if the deleted image was primary
    if (existing.is_primary) {
      const { data: nextImg } = await supabase
        .from("product_images")
        .select("id")
        .eq("product_id", productId)
        .eq("merchant_id", tenant.merchantId)
        .order("sort_order", { ascending: true })
        .limit(1)
        .maybeSingle();

      if (nextImg) {
        await supabase
          .from("product_images")
          .update({ is_primary: true })
          .eq("id", nextImg.id)
          .eq("merchant_id", tenant.merchantId);
      }
    }

    return NextResponse.json({ deleted: true });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Delete failed" },
      { status: 500 }
    );
  }
}
