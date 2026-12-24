/**
 * Browser-side image compression before uploading to Supabase Storage.
 * Resizes large smartphone photos (4-8 MB) to <= 1200px WebP (~80-150 KB),
 * saving ~95% of Supabase Free Tier Storage (1 GB) and Egress (5 GB/mo)
 * while making public storefronts load dramatically faster on 4G.
 */
export async function compressImageForUpload(
  file: File,
  options?: { maxDimension?: number; quality?: number }
): Promise<File> {
  if (typeof window === "undefined" || !file.type.startsWith("image/")) {
    return file;
  }

  // Skip already-tiny WebP/AVIF files (< 180 KB)
  if (
    (file.type === "image/webp" || file.type === "image/avif") &&
    file.size <= 180 * 1024
  ) {
    return file;
  }

  const maxDimension = options?.maxDimension ?? 1200;
  const quality = options?.quality ?? 0.8;

  try {
    const bitmap = await createImageBitmap(file);
    const { width, height } = bitmap;

    let targetWidth = width;
    let targetHeight = height;

    if (width > maxDimension || height > maxDimension) {
      if (width >= height) {
        targetWidth = maxDimension;
        targetHeight = Math.round((height * maxDimension) / width);
      } else {
        targetHeight = maxDimension;
        targetWidth = Math.round((width * maxDimension) / height);
      }
    }

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext("2d");

    if (!ctx) {
      bitmap.close();
      return file;
    }

    ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);
    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", quality)
    );

    // Only replace original if compression succeeded and actually reduced size
    if (!blob || blob.size >= file.size) {
      return file;
    }

    const baseName = file.name.replace(/\.[^.]+$/, "") || "product";
    return new File([blob], `${baseName}.webp`, {
      type: "image/webp",
      lastModified: Date.now(),
    });
  } catch {
    // Graceful fallback to original file on older browsers
    return file;
  }
}
