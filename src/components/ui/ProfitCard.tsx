"use client";

import React from "react";
import { motion } from "framer-motion";
import { AnimatedNumber } from "./AnimatedNumber";
import { formatRupiah } from "@/lib/formatters";

type Tone = "good" | "thin" | "loss" | "neutral";

const PALETTE: Record<Tone, { bg: string; border: string; fg: string; hint: string }> = {
  good: { bg: "#ECFDF5", border: "#A7F3D0", fg: "#047857", hint: "Untung sehat" },
  thin: { bg: "#FFFBEB", border: "#FDE68A", fg: "#B45309", hint: "Margin tipis" },
  loss: { bg: "#FEF2F2", border: "#FECACA", fg: "#B91C1C", hint: "Rugi" },
  neutral: { bg: "#F8FAFC", border: "#E2E8F0", fg: "#475569", hint: "Isi harga jual untuk estimasi" },
};

export function getProfitTone(profit: number, modal: number, neutral = false): Tone {
  if (neutral) return "neutral";
  if (profit < 0) return "loss";
  const ratio = modal > 0 ? profit / modal : 0;
  if (modal > 0 ? ratio < 0.05 : profit < 200_000) return "thin";
  return "good";
}

/** Kartu estimasi laba dengan warna halus: emerald (untung), amber (tipis), merah (rugi). */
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
  const p = PALETTE[tone];
  const pct = modal > 0 ? ((profit / modal) * 100).toFixed(1).replace(".", ",") : null;

  return (
    <motion.div
      initial={false}
      animate={{ backgroundColor: p.bg, borderColor: p.border, color: p.fg }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="rounded-xl p-3.5 border flex items-center justify-between gap-3"
    >
      <div>
        <div className="text-xs font-semibold">{label}</div>
        <div className="text-[11px] opacity-80">
          {p.hint}
          {!neutral && pct !== null ? ` • ROI ${pct}%` : ""}
        </div>
      </div>
      <AnimatedNumber
        value={neutral ? 0 : profit}
        format={(v) => `${Math.round(v) > 0 ? "+" : ""}${formatRupiah(v)}`}
        className="text-base sm:text-lg font-bold"
      />
    </motion.div>
  );
}
