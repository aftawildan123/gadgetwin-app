"use client";

import React, { useEffect, useRef } from "react";
import { formatRupiah } from "@/lib/formatters";
import { DEFAULT_SETTINGS, StoreSettings } from "@/types";

interface CanvasFrameProps {
  imageSrc?: string;
  brandModel: string;
  storage?: string;
  conditionSummary?: string;
  targetPrice?: number;
  settings?: StoreSettings;
  onRendered?: (dataUrl: string) => void;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export function CanvasFrameGenerator({
  imageSrc,
  brandModel,
  storage,
  conditionSummary,
  targetPrice,
  onRendered,
}: CanvasFrameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const SIZE = 1080;
    canvas.width = SIZE;
    canvas.height = SIZE;

    const renderAll = async () => {
      const [photoImg, templateImg] = await Promise.all([
        imageSrc ? loadImage(imageSrc).catch(() => null) : Promise.resolve(null),
        loadImage("/frame-gadgetwin.png").catch(() => null),
      ]);

      if (cancelled) return;

      // =====================================================
      // LAYER 1 (Paling Bawah): Foto HP center-crop / Placeholder
      // =====================================================
      ctx.fillStyle = "#F1F5F9";
      ctx.fillRect(0, 0, SIZE, SIZE);

      if (photoImg) {
        const imgRatio = photoImg.width / photoImg.height;
        const boxRatio = 1; // 1080x1080
        let drawW = SIZE;
        let drawH = SIZE;
        let drawX = 0;
        let drawY = 0;

        if (imgRatio > boxRatio) {
          drawH = SIZE;
          drawW = SIZE * imgRatio;
          drawX = -(drawW - SIZE) / 2;
        } else {
          drawW = SIZE;
          drawH = SIZE / imgRatio;
          drawY = -(drawH - SIZE) / 2;
        }
        ctx.drawImage(photoImg, drawX, drawY, drawW, drawH);
      } else {
        ctx.fillStyle = "#64748B";
        ctx.font = "600 30px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(
          "Upload Foto Cover Utama (1:1)",
          SIZE / 2,
          SIZE / 2
        );
      }

      // =====================================================
      // LAYER 2 (Tengah): Template PNG /frame-gadgetwin.png
      // =====================================================
      if (templateImg) {
        ctx.drawImage(templateImg, 0, 0, SIZE, SIZE);
      }

      // =====================================================
      // LAYER 3 (Paling Atas): Pita Nama HP & Kotak Harga
      // =====================================================
      const unitTitle = [
        (brandModel || "NAMA TIPE HP").toUpperCase(),
        storage ? storage.toUpperCase() : "",
        conditionSummary ? conditionSummary.toUpperCase() : "",
      ]
        .filter(Boolean)
        .join(" • ");

      // Auto-shrink font agar teks Baris 1 tidak meluber
      let fontSize = 32;
      const maxTextWidth = 860;
      ctx.font = `800 ${fontSize}px sans-serif`;
      while (fontSize > 18 && ctx.measureText(unitTitle).width > maxTextWidth) {
        fontSize -= 2;
        ctx.font = `800 ${fontSize}px sans-serif`;
      }

      const textMetrics = ctx.measureText(unitTitle);
      const ribbonPadLeft = 36;
      const ribbonPadRight = 38;
      const ribbonW = Math.min(
        SIZE - 60,
        Math.max(460, textMetrics.width + ribbonPadLeft + ribbonPadRight)
      );
      const ribbonH = 66;
      const ribbonX = SIZE - ribbonW; // Menempel rata kanan
      const ribbonY = 150;

      // Sambungkan garis bingkai vertikal kanan dengan mengkloning langsung pixel garis asli dari templateImg
      if (templateImg) {
        const srcX = 1988;
        const srcW = 20;
        const dstX = (srcX * SIZE) / templateImg.width;
        const dstW = (srcW * SIZE) / templateImg.width;
        ctx.drawImage(templateImg, srcX, 1000, srcW, 4, dstX, 120, dstW, 240);
      }

      // Baris 1: Pita merah marun gelap (#6B0F1A -> #8E1422), sudut kiri membulat, tepi emas tipis
      const ribbonGrad = ctx.createLinearGradient(ribbonX, ribbonY, SIZE, ribbonY);
      ribbonGrad.addColorStop(0, "#6B0F1A");
      ribbonGrad.addColorStop(1, "#8E1422");

      ctx.save();
      ctx.shadowColor = "rgba(0, 0, 0, 0.35)";
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 4;

      ctx.fillStyle = ribbonGrad;
      leftRoundedRectPath(ctx, ribbonX, ribbonY, ribbonW, ribbonH, 20);
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = "rgba(253, 224, 171, 0.8)";
      ctx.lineWidth = 2;
      leftRoundedRectPath(ctx, ribbonX, ribbonY, ribbonW, ribbonH, 20);
      ctx.stroke();

      // Teks Putih Bold Kapital Baris 1
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `800 ${fontSize}px sans-serif`;
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(unitTitle, SIZE - 28, ribbonY + ribbonH / 2 + 1);

      // Baris 2: Kotak harga merah marun gelap bersudut miring kiri tepat di bawah kanan Baris 1
      const priceStr =
        targetPrice && targetPrice > 0 ? formatRupiah(targetPrice) : "Rp -";
      ctx.font = "800 34px sans-serif";
      const priceW = Math.max(290, ctx.measureText(priceStr).width + 80);
      const priceH = 58;
      const priceX = SIZE - priceW;
      const priceY = ribbonY + ribbonH - 2; // Menempel tepat di bawah baris 1
      const slantOffset = 26;

      ctx.save();
      ctx.shadowColor = "rgba(0, 0, 0, 0.35)";
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 4;

      ctx.fillStyle = "#5A0B14";
      slantedLeftPricePath(ctx, priceX, priceY, priceW, priceH, slantOffset);
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = "rgba(253, 224, 171, 0.8)";
      ctx.lineWidth = 2;
      slantedLeftPricePath(ctx, priceX, priceY, priceW, priceH, slantOffset);
      ctx.stroke();

      // Teks Kuning Emas Bold Harga
      ctx.fillStyle = "#FDE68A";
      ctx.font = "800 34px sans-serif";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(priceStr, SIZE - 28, priceY + priceH / 2 + 1);

      if (onRendered) {
        try {
          onRendered(canvas.toDataURL("image/jpeg", 0.92));
        } catch {
          // Abaikan jika canvas tainted
        }
      }
    };

    renderAll();

    return () => {
      cancelled = true;
    };
  }, [imageSrc, brandModel, storage, conditionSummary, targetPrice, onRendered]);

  return (
    <canvas
      ref={canvasRef}
      className="w-full aspect-square rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]"
    />
  );
}

function leftRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

function slantedLeftPricePath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  slant: number
) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + slant, y + h);
  ctx.quadraticCurveTo(x + slant - 8, y + h, x + slant - 12, y + h - 8);
  ctx.lineTo(x, y);
  ctx.closePath();
}
