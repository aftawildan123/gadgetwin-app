export async function uploadToCloudinary(
  file: File | Blob,
  filename = `gadgetwin-${Date.now()}.jpg`
): Promise<string> {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim();
  const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET?.trim();

  if (!cloudName || !uploadPreset) {
    throw new Error(
      "Konfigurasi Cloudinary belum terbaca (NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME / NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET kosong). Pastikan .env.local sudah diisi dan restart dev server."
    );
  }

  const formData = new FormData();
  formData.append("file", file, filename);
  formData.append("upload_preset", uploadPreset);
  formData.append("folder", "gadgetwin");

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    {
      method: "POST",
      body: formData,
    }
  );

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    const errMsg =
      data?.error?.message || `Gagal upload ke Cloudinary (HTTP ${res.status})`;
    throw new Error(errMsg);
  }

  if (!data?.secure_url) {
    throw new Error("Response Cloudinary tidak mengembalikan secure_url.");
  }

  return data.secure_url as string;
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(",");
  const mimeMatch = header.match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : "image/jpeg";
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}
