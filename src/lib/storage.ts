import { uploadToCloudinary } from "./cloudinary";

export async function uploadImageFile(
  file: File | Blob,
  filename = `gadgetwin-${Date.now()}.jpg`
): Promise<string> {
  return await uploadToCloudinary(file, filename);
}
