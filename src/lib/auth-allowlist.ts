export const AUTH_DENIED_MESSAGE =
  "Akses ditolak. Akun Google ini tidak terdaftar sebagai admin GadgeTwin.";

/**
 * Mem-parse string daftar email dipisahkan koma menjadi array lowercase unik yang sudah di-trim.
 */
export function parseAllowedEmails(raw?: string | null): string[] {
  if (!raw || typeof raw !== "string") return [];
  return Array.from(
    new Set(
      raw
        .split(",")
        .map((item) => item.trim().toLowerCase())
        .filter((item) => item.length > 0 && item.includes("@"))
    )
  );
}

/**
 * Mengembalikan daftar email admin yang diizinkan (fail-closed: kosong = tolak semua).
 * - Client: membaca NEXT_PUBLIC_ALLOWED_EMAILS
 * - Server: memprioritaskan ALLOWED_ADMIN_EMAILS bila diisi, fallback ke NEXT_PUBLIC_ALLOWED_EMAILS
 */
export function getAllowedAdminEmails(): string[] {
  const serverOnlyRaw =
    typeof window === "undefined" ? process.env.ALLOWED_ADMIN_EMAILS : undefined;
  const publicRaw = process.env.NEXT_PUBLIC_ALLOWED_EMAILS;
  const effectiveRaw =
    serverOnlyRaw && serverOnlyRaw.trim().length > 0 ? serverOnlyRaw : publicRaw;
  return parseAllowedEmails(effectiveRaw);
}

export function isAllowlistConfigured(): boolean {
  return getAllowedAdminEmails().length > 0;
}

/**
 * Pemeriksaan fail-closed:
 * - Menolak jika daftar allowlist kosong
 * - Menolak jika emailVerified !== true
 * - Menolak jika email kosong atau tidak ada di allowlist (case-insensitive)
 */
export function isAllowedAdminEmail(
  email?: string | null,
  emailVerified?: boolean | null
): boolean {
  if (emailVerified !== true) return false;
  if (!email || typeof email !== "string") return false;

  const normalized = email.trim().toLowerCase();
  if (!normalized) return false;

  const allowlist = getAllowedAdminEmails();
  if (allowlist.length === 0) return false;

  return allowlist.includes(normalized);
}
