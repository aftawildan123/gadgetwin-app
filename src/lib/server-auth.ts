import crypto from "crypto";
import { NextRequest } from "next/server";
import {
  AUTH_DENIED_MESSAGE,
  isAllowedAdminEmail,
  isAllowlistConfigured,
} from "@/lib/auth-allowlist";

const GOOGLE_SECURETOKEN_CERTS_URL =
  "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";

interface CertCache {
  certs: Record<string, string>;
  expiresAtMs: number;
}

interface FirebaseIdTokenHeader {
  alg?: string;
  kid?: string;
  typ?: string;
}

export interface VerifiedAdminClaims {
  uid: string;
  email: string;
  email_verified: boolean;
}

export type ServerAuthResult =
  | { ok: true; user: VerifiedAdminClaims }
  | { ok: false; status: 401 | 403 | 500; error: string };

let certCache: CertCache | null = null;

async function getFirebasePublicCerts(
  forceRefresh = false
): Promise<Record<string, string>> {
  const now = Date.now();
  if (!forceRefresh && certCache && certCache.expiresAtMs > now) {
    return certCache.certs;
  }

  const res = await fetch(GOOGLE_SECURETOKEN_CERTS_URL, { cache: "no-store" });
  if (!res.ok) {
    throw new Error("Gagal mengambil kunci publik verifikasi Firebase Auth.");
  }

  const certs = (await res.json()) as Record<string, string>;
  const cacheControl = res.headers.get("cache-control") || "";
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSec = maxAgeMatch ? parseInt(maxAgeMatch[1], 10) : 3600;

  certCache = {
    certs,
    expiresAtMs: now + Math.max(60, maxAgeSec) * 1000,
  };
  return certs;
}

function decodeBase64UrlJson<T>(segment: string): T | null {
  try {
    const json = Buffer.from(segment, "base64url").toString("utf8");
    return JSON.parse(json) as T;
  } catch {
    return null;
  }
}

/**
 * Memverifikasi Firebase ID Token (RS256 terhadap sertifikat X.509 resmi Google)
 * sekaligus memeriksa allowlist admin + email_verified secara fail-closed.
 */
export async function verifyAdminRequest(
  req: NextRequest
): Promise<ServerAuthResult> {
  const projectId = (
    process.env.FIREBASE_PROJECT_ID ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
    ""
  ).trim();

  if (!projectId) {
    return {
      ok: false,
      status: 500,
      error: "Konfigurasi Firebase project belum tersedia di server.",
    };
  }

  if (!isAllowlistConfigured()) {
    return {
      ok: false,
      status: 403,
      error: AUTH_DENIED_MESSAGE,
    };
  }

  const authHeader = req.headers.get("authorization") || "";
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match || !match[1].trim()) {
    return {
      ok: false,
      status: 401,
      error: "Autentikasi admin diperlukan.",
    };
  }

  const token = match[1].trim();
  const parts = token.split(".");
  if (parts.length !== 3) {
    return {
      ok: false,
      status: 401,
      error: "Format token autentikasi tidak valid.",
    };
  }

  const [headerB64, payloadB64, signatureB64] = parts;
  const header = decodeBase64UrlJson<FirebaseIdTokenHeader>(headerB64);
  if (!header || header.alg !== "RS256" || !header.kid) {
    return {
      ok: false,
      status: 401,
      error: "Header token autentikasi tidak valid.",
    };
  }

  let certPem: string | undefined;
  try {
    let certs = await getFirebasePublicCerts(false);
    certPem = certs[header.kid];
    if (!certPem) {
      certs = await getFirebasePublicCerts(true);
      certPem = certs[header.kid];
    }
  } catch {
    return {
      ok: false,
      status: 500,
      error: "Gagal memverifikasi kunci autentikasi Firebase.",
    };
  }

  if (!certPem) {
    return {
      ok: false,
      status: 401,
      error: "Kunci penandatangan token tidak dikenali.",
    };
  }

  const verifier = crypto.createVerify("RSA-SHA256");
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();

  let signatureValid = false;
  try {
    const signatureBuf = Buffer.from(signatureB64, "base64url");
    signatureValid = verifier.verify(certPem, signatureBuf);
  } catch {
    signatureValid = false;
  }

  if (!signatureValid) {
    return {
      ok: false,
      status: 401,
      error: "Tanda tangan token autentikasi tidak valid.",
    };
  }

  const payload = decodeBase64UrlJson<{
    aud?: string;
    iss?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    auth_time?: number;
    email?: string;
    email_verified?: boolean;
  }>(payloadB64);

  if (!payload) {
    return {
      ok: false,
      status: 401,
      error: "Payload token tidak valid.",
    };
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const expectedIssuer = `https://securetoken.google.com/${projectId}`;

  if (
    typeof payload.exp !== "number" ||
    payload.exp <= nowSec ||
    typeof payload.iat !== "number" ||
    payload.iat > nowSec + 300 ||
    typeof payload.auth_time !== "number" ||
    payload.auth_time > nowSec + 300 ||
    payload.aud !== projectId ||
    payload.iss !== expectedIssuer ||
    typeof payload.sub !== "string" ||
    payload.sub.trim().length === 0 ||
    payload.sub.length > 128
  ) {
    return {
      ok: false,
      status: 401,
      error: "Sesi login sudah kedaluwarsa atau tidak valid. Silakan login ulang.",
    };
  }

  if (!isAllowedAdminEmail(payload.email, payload.email_verified)) {
    return {
      ok: false,
      status: 403,
      error: AUTH_DENIED_MESSAGE,
    };
  }

  return {
    ok: true,
    user: {
      uid: payload.sub,
      email: payload.email!.trim().toLowerCase(),
      email_verified: true,
    },
  };
}
