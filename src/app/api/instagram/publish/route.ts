import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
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

    const igUserId = process.env.IG_USER_ID;
    const accessToken = process.env.META_ACCESS_TOKEN;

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

    // Cek apakah URL gambar valid HTTP/HTTPS (Meta Graph API butuh URL publik)
    const publicUrls = images.filter((u) => u.startsWith("http"));
    if (publicUrls.length === 0) {
      return NextResponse.json(
        {
          error:
            "Foto harus berupa URL publik (Cloudinary / Firebase Storage) agar bisa diambil oleh Meta Graph API.",
        },
        { status: 400 }
      );
    }

    const graphBase = "https://graph.facebook.com/v21.0";

    // Single image vs Carousel
    if (publicUrls.length === 1) {
      const createRes = await fetch(`${graphBase}/${igUserId}/media`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image_url: publicUrls[0],
          caption: caption || "",
          access_token: accessToken,
        }),
      });
      const createData = await createRes.json();
      if (!createRes.ok || !createData.id) {
        return NextResponse.json(
          { error: createData.error?.message || "Gagal membuat container IG." },
          { status: 500 }
        );
      }

      const pubRes = await fetch(`${graphBase}/${igUserId}/media_publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          creation_id: createData.id,
          access_token: accessToken,
        }),
      });
      const pubData = await pubRes.json();
      if (!pubRes.ok || !pubData.id) {
        return NextResponse.json(
          { error: pubData.error?.message || "Gagal publish ke Instagram." },
          { status: 500 }
        );
      }

      const permalinkRes = await fetch(
        `${graphBase}/${pubData.id}?fields=permalink&access_token=${accessToken}`
      );
      const permalinkData = await permalinkRes.json();

      return NextResponse.json({
        mode: "live",
        success: true,
        instagram_post_id: pubData.id,
        ig_permalink: permalinkData.permalink || "https://www.instagram.com/",
      });
    }

    // Carousel Feed (2 - 10 foto)
    const childIds: string[] = [];
    for (const imgUrl of publicUrls.slice(0, 10)) {
      const childRes = await fetch(`${graphBase}/${igUserId}/media`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image_url: imgUrl,
          is_carousel_item: true,
          access_token: accessToken,
        }),
      });
      const childData = await childRes.json();
      if (!childRes.ok || !childData.id) {
        return NextResponse.json(
          {
            error:
              childData.error?.message || "Gagal membuat item carousel IG.",
          },
          { status: 500 }
        );
      }
      childIds.push(childData.id);
    }

    const carouselRes = await fetch(`${graphBase}/${igUserId}/media`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        media_type: "CAROUSEL",
        children: childIds.join(","),
        caption: caption || "",
        access_token: accessToken,
      }),
    });
    const carouselData = await carouselRes.json();
    if (!carouselRes.ok || !carouselData.id) {
      return NextResponse.json(
        {
          error:
            carouselData.error?.message || "Gagal membuat container carousel.",
        },
        { status: 500 }
      );
    }

    const pubRes = await fetch(`${graphBase}/${igUserId}/media_publish`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        creation_id: carouselData.id,
        access_token: accessToken,
      }),
    });
    const pubData = await pubRes.json();
    if (!pubRes.ok || !pubData.id) {
      return NextResponse.json(
        { error: pubData.error?.message || "Gagal publish carousel IG." },
        { status: 500 }
      );
    }

    const permalinkRes = await fetch(
      `${graphBase}/${pubData.id}?fields=permalink&access_token=${accessToken}`
    );
    const permalinkData = await permalinkRes.json();

    return NextResponse.json({
      mode: "live",
      success: true,
      instagram_post_id: pubData.id,
      ig_permalink: permalinkData.permalink || "https://www.instagram.com/",
    });
  } catch (err) {
    console.error("IG Publish Error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan pada server saat upload ke Instagram." },
      { status: 500 }
    );
  }
}
