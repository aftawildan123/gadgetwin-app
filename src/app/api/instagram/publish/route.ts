import { NextRequest, NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/server-auth";

interface MetaErrorPayload {
  error?: {
    message?: string;
    code?: number;
    error_subcode?: number;
  };
  id?: string;
  status_code?: string;
  status?: string;
  permalink?: string;
}

const POLL_INTERVAL_MS = 2500;
const TOTAL_POLL_TIMEOUT_MS = 42_000;

class MetaApiError extends Error {
  status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.status = status;
  }
}

function formatMetaError(
  data: MetaErrorPayload | null,
  fallback: string
): string {
  const err = data?.error;
  if (!err) return fallback;

  const base = err.message || fallback;
  const meta: string[] = [];
  if (typeof err.code === "number") meta.push(`code ${err.code}`);
  if (typeof err.error_subcode === "number") {
    meta.push(`subcode ${err.error_subcode}`);
  }
  return meta.length > 0 ? `${base} (${meta.join(", ")})` : base;
}

function normalizeCloudinaryJpegUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  const uploadMarker = "/upload/";
  const markerIdx = trimmed.indexOf(uploadMarker);
  if (markerIdx === -1) return trimmed;

  const beforeQuery = trimmed.split("?")[0].toLowerCase();
  const hasJpgTransform = /(?:^|\/|,)f_jpg(?:$|\/|,)/i.test(
    trimmed.slice(markerIdx + uploadMarker.length)
  );
  const hasJpgExt =
    beforeQuery.endsWith(".jpg") || beforeQuery.endsWith(".jpeg");

  if (hasJpgTransform || hasJpgExt) {
    return trimmed;
  }

  return (
    trimmed.slice(0, markerIdx + uploadMarker.length) +
    "f_jpg,q_auto/" +
    trimmed.slice(markerIdx + uploadMarker.length)
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function parseJsonSafe(res: Response): Promise<MetaErrorPayload | null> {
  try {
    return (await res.json()) as MetaErrorPayload;
  } catch {
    return null;
  }
}

async function waitForContainerReady(
  containerId: string,
  graphBase: string,
  accessToken: string,
  deadlineMs: number,
  label: string
): Promise<void> {
  while (true) {
    const statusRes = await fetch(
      `${graphBase}/${encodeURIComponent(
        containerId
      )}?fields=status_code,status&access_token=${encodeURIComponent(
        accessToken
      )}`,
      { cache: "no-store" }
    );
    const statusData = await parseJsonSafe(statusRes);

    if (!statusRes.ok) {
      throw new MetaApiError(
        formatMetaError(statusData, `Gagal memeriksa status ${label}.`),
        502
      );
    }

    const code = (statusData?.status_code || "").toUpperCase();
    if (code === "FINISHED" || code === "PUBLISHED") {
      return;
    }

    if (code === "ERROR") {
      const detail = statusData?.status ? `: ${statusData.status}` : "";
      throw new MetaApiError(
        `Pemrosesan ${label} gagal di Instagram (status ERROR)${detail}.`,
        502
      );
    }

    if (code === "EXPIRED") {
      throw new MetaApiError(
        `Container ${label} kedaluwarsa sebelum dipublikasikan (status EXPIRED).`,
        502
      );
    }

    const remaining = deadlineMs - Date.now();
    if (remaining <= 0) {
      throw new MetaApiError(
        `Waktu tunggu pemrosesan ${label} habis (status terakhir: ${
          code || "UNKNOWN"
        }).`,
        504
      );
    }

    await sleep(Math.min(POLL_INTERVAL_MS, remaining));
  }
}

async function fetchPermalinkSafe(
  mediaId: string,
  graphBase: string,
  accessToken: string
): Promise<string> {
  try {
    const res = await fetch(
      `${graphBase}/${encodeURIComponent(
        mediaId
      )}?fields=permalink&access_token=${encodeURIComponent(accessToken)}`,
      { cache: "no-store" }
    );
    const data = await parseJsonSafe(res);
    return data?.permalink || "https://www.instagram.com/";
  } catch {
    return "https://www.instagram.com/";
  }
}

export async function POST(req: NextRequest) {
  try {
    // Verifikasi Firebase ID Token + allowlist email admin secara fail-closed
    const authCheck = await verifyAdminRequest(req);
    if (!authCheck.ok) {
      return NextResponse.json(
        { error: authCheck.error },
        { status: authCheck.status }
      );
    }

    const body = await req.json();
    const { images, caption, unitCode } = body as {
      images?: string[];
      caption?: string;
      unitCode?: string;
    };

    if (!images || images.length === 0) {
      return NextResponse.json(
        { error: "Minimal 1 foto diperlukan untuk upload ke Instagram." },
        { status: 400 }
      );
    }

    const igUserId = process.env.IG_USER_ID?.trim();
    const accessToken = process.env.META_ACCESS_TOKEN?.trim();
    const graphVersion = process.env.META_GRAPH_VERSION?.trim() || "v21.0";

    // Mode Preview / Mock jika token Meta belum diisi
    if (!igUserId || !accessToken) {
      return NextResponse.json({
        mode: "mock",
        success: true,
        instagram_post_id: `mock_ig_${unitCode || Date.now()}`,
        ig_permalink: "https://www.instagram.com/",
        message:
          "Token Meta belum diisi. Simulasi upload Carousel IG berhasil (Mode Preview).",
      });
    }

    // Cek apakah URL gambar valid HTTP/HTTPS lalu normalisasi Cloudinary ke JPEG
    const publicUrls = images
      .map((u) => (typeof u === "string" ? u.trim() : ""))
      .filter((u) => /^https?:\/\//i.test(u))
      .map(normalizeCloudinaryJpegUrl);

    if (publicUrls.length === 0) {
      return NextResponse.json(
        {
          error:
            "Foto harus berupa URL publik (Cloudinary / HTTPS) agar bisa diambil oleh Meta Graph API.",
        },
        { status: 400 }
      );
    }

    // Auto-detect endpoint berdasarkan awalan META_ACCESS_TOKEN
    const graphHost = accessToken.startsWith("IGAA")
      ? "https://graph.instagram.com"
      : "https://graph.facebook.com";
    const graphBase = `${graphHost}/${graphVersion}`;
    const deadlineMs = Date.now() + TOTAL_POLL_TIMEOUT_MS;

    // Single image (1 foto)
    if (publicUrls.length === 1) {
      const createRes = await fetch(
        `${graphBase}/${encodeURIComponent(igUserId)}/media`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            image_url: publicUrls[0],
            caption: caption || "",
            access_token: accessToken,
          }),
        }
      );
      const createData = await parseJsonSafe(createRes);
      if (!createRes.ok || !createData?.id) {
        return NextResponse.json(
          { error: formatMetaError(createData, "Gagal membuat container IG.") },
          { status: 502 }
        );
      }

      await waitForContainerReady(
        createData.id,
        graphBase,
        accessToken,
        deadlineMs,
        "media tunggal"
      );

      const pubRes = await fetch(
        `${graphBase}/${encodeURIComponent(igUserId)}/media_publish`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            creation_id: createData.id,
            access_token: accessToken,
          }),
        }
      );
      const pubData = await parseJsonSafe(pubRes);
      if (!pubRes.ok || !pubData?.id) {
        return NextResponse.json(
          {
            error: formatMetaError(pubData, "Gagal publish ke Instagram."),
          },
          { status: 502 }
        );
      }

      const permalink = await fetchPermalinkSafe(
        pubData.id,
        graphBase,
        accessToken
      );

      return NextResponse.json({
        mode: "live",
        success: true,
        instagram_post_id: pubData.id,
        ig_permalink: permalink,
      });
    }

    // Carousel Feed (2 - 10 foto)
    const carouselUrls = publicUrls.slice(0, 10);
    const childIds: string[] = [];

    for (let i = 0; i < carouselUrls.length; i++) {
      const imgUrl = carouselUrls[i];
      const childRes = await fetch(
        `${graphBase}/${encodeURIComponent(igUserId)}/media`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            image_url: imgUrl,
            is_carousel_item: true,
            access_token: accessToken,
          }),
        }
      );
      const childData = await parseJsonSafe(childRes);
      if (!childRes.ok || !childData?.id) {
        return NextResponse.json(
          {
            error: formatMetaError(
              childData,
              `Gagal membuat item carousel ke-${i + 1}.`
            ),
          },
          { status: 502 }
        );
      }

      await waitForContainerReady(
        childData.id,
        graphBase,
        accessToken,
        deadlineMs,
        `item carousel ke-${i + 1}`
      );
      childIds.push(childData.id);
    }

    const carouselRes = await fetch(
      `${graphBase}/${encodeURIComponent(igUserId)}/media`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          media_type: "CAROUSEL",
          children: childIds.join(","),
          caption: caption || "",
          access_token: accessToken,
        }),
      }
    );
    const carouselData = await parseJsonSafe(carouselRes);
    if (!carouselRes.ok || !carouselData?.id) {
      return NextResponse.json(
        {
          error: formatMetaError(
            carouselData,
            "Gagal membuat container carousel."
          ),
        },
        { status: 502 }
      );
    }

    await waitForContainerReady(
      carouselData.id,
      graphBase,
      accessToken,
      deadlineMs,
      "container carousel"
    );

    const pubRes = await fetch(
      `${graphBase}/${encodeURIComponent(igUserId)}/media_publish`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          creation_id: carouselData.id,
          access_token: accessToken,
        }),
      }
    );
    const pubData = await parseJsonSafe(pubRes);
    if (!pubRes.ok || !pubData?.id) {
      return NextResponse.json(
        {
          error: formatMetaError(pubData, "Gagal publish carousel IG."),
        },
        { status: 502 }
      );
    }

    const permalink = await fetchPermalinkSafe(
      pubData.id,
      graphBase,
      accessToken
    );

    return NextResponse.json({
      mode: "live",
      success: true,
      instagram_post_id: pubData.id,
      ig_permalink: permalink,
    });
  } catch (err) {
    if (err instanceof MetaApiError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const safeMsg = err instanceof Error ? err.message : "Unknown error";
    console.error("IG Publish Error:", safeMsg);
    return NextResponse.json(
      { error: "Terjadi kesalahan pada server saat upload ke Instagram." },
      { status: 500 }
    );
  }
}
