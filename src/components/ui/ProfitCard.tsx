"use client";

import React from "react";
import { AnimatedNumber } from "./AnimatedNumber";
import { formatRupiah } from "@/lib/formatters";

type Tone = "good" | "thin" | "loss" | "neutral";

const TONE_CLASS: Record<Tone, { cls: string; hint: string }> = {
  good: {
    cls: "bg-[var(--color-profit-bg)] border-[var(--color-profit-border)] text-[var(--color-profit)]",
    hint: "Untung sehat",
  },
  thin: {
    cls: "bg-[var(--color-debt-bg)] border-[var(--color-debt-border)] text-[var(--color-debt)]",
    hint: "Margin tipis",
  },
  loss: {
    cls: "bg-[var(--color-loss-bg)] border-[var(--color-loss-border)] text-[var(--color-loss)]",
    hint: "Rugi",
  },
  neutral: {
    cls: "bg-[var(--bg-subtle)] border-[var(--border-subtle)] text-[var(--text-secondary)]",
    hint: "Isi harga jual untuk estimasi",
  },
};

export function getProfitTone(profit: number, modal: number, neutral = false): Tone {
  if (neutral) return "neutral";
  if (profit < 0) return "loss";
  const ratio = modal > 0 ? profit / modal : 0;
  if (modal > 0 ? ratio < 0.05 : profit < 200_000) return "thin";
  return "good";
}

/** Kartu estimasi laba dengan warna halus mengikuti token tema aktif. */
export function ProfitCard({
  label,
  profit,
  modal,
  neutral = false,
}: {
  label: string;
  profit: number;
  modal: number;
  neutral?: boolean;
}) {
  const tone = getProfitTone(profit, modal, neutral);
  const t = TONE_CLASS[tone];
  const pct = modal > 0 ? ((profit / modal) * 100).toFixed(1).replace(".", ",") : null;

  return (
    <div
      className={`rounded-xl p-3.5 border flex items-center justify-between gap-3 transition-colors duration-300 ${t.cls}`}
    >
      <div>
        <div className="text-xs font-semibold">{label}</div>
        <div className="text-[11px] opacity-80">
          {t.hint}
          {!neutral && pct !== null ? ` • ROI ${pct}%` : ""}
        </div>
      </div>
      <AnimatedNumber
        value={neutral ? 0 : profit}
        format={(v) => `${Math.round(v) > 0 ? "+" : ""}${formatRupiah(v)}`}
        className="text-base sm:text-lg font-bold"
      />
    </div>
  );
}
