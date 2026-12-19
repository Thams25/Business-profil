/**
 * Compresses an uploaded image client-side into WebP (max 900px wide, <~150KB target)
 * so mini-websites load fast on slow 4G and low-end Android phones in Kerala.
 */
export async function compressImageToWebp(
  file: File,
  maxWidth = 900,
  quality = 0.78
): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = bitmap.width > maxWidth ? maxWidth / bitmap.width : 1;
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable");
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) return reject(new Error("Failed to encode image"));
        resolve(blob);
      },
      "image/webp",
      quality
    );
  });
}

export async function uploadCompressedImage(file: File, maxWidth = 900): Promise<string> {
  const webpBlob = await compressImageToWebp(file, maxWidth, 0.78);
  const formData = new FormData();
  formData.append("file", new File([webpBlob], "upload.webp", { type: "image/webp" }));
  const res = await fetch("/api/upload", {
    method: "POST",
    body: formData,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "Upload failed" }));
    throw new Error(err.error || "Upload failed");
  }
  const data = (await res.json()) as { url: string };
  return data.url;
}
