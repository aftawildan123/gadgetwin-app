"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Plus,
  Wallet,
  Smartphone,
  TrendingUp,
  AlertCircle,
  ArrowRight,
  Award,
  BarChart3,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { useGadgetWin } from "@/context/GadgetWinContext";
import { useTheme } from "@/components/Providers";
import { formatRupiah, formatShortRupiah, formatTanggal } from "@/lib/formatters";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import { Segmented } from "@/components/ui/Segmented";
import { DashboardSkeleton } from "@/components/ui/Skeleton";
import { PullToRefresh } from "@/components/PullToRefresh";
import { PulseDot } from "@/components/ui/PulseDot";
import { ActivityCalendar } from "@/components/ActivityCalendar";

type PeriodMode = "all" | "month" | "year";
type RoiViewMode = "tier" | "category";

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
];

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.05 } },
};
const item = {
  hidden: { opacity: 0, y: 8 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.22, ease: [0.2, 0, 0, 1] as const },
  },
};

interface TooltipPayloadItem {
  dataKey?: string | number;
  value?: number | string;
}

function GlassTooltip({
  active,
  payload,
  label,
  omsetColor,
  labaColor,
}: {
  active?: boolean;
  payload?: ReadonlyArray<TooltipPayloadItem>;
  label?: string | number;
  omsetColor: string;
  labaColor: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const omset = Number(payload.find((p) => p.dataKey === "omset")?.value ?? 0);
  const laba = Number(payload.find((p) => p.dataKey === "laba")?.value ?? 0);
  const margin =
    omset > 0 ? ((laba / omset) * 100).toFixed(1).replace(".", ",") : "0";

  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] backdrop-blur-md shadow-[0_12px_28px_-6px_rgba(0,0,0,0.28)] px-3.5 py-3 min-w-[185px]">
      <div className="font-heading font-bold text-xs text-[var(--text-primary)] mb-2">
        {label}
      </div>
      <div className="space-y-1 text-xs">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: omsetColor }}
            />
            Omset
          </span>
          <span className="font-semibold text-[var(--text-primary)] tabular-nums">
            {formatRupiah(omset)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: labaColor }}
            />
            Laba Bersih
          </span>
          <span className="font-semibold text-[var(--color-profit)] tabular-nums">
            {formatRupiah(laba)}
          </span>
        </div>
      </div>
      <div className="mt-2 pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-[11px]">
        <span className="text-[var(--text-secondary)]">Estimasi Margin</span>
        <span className="font-bold text-[var(--text-primary)] tabular-nums">
          {margin}%
        </span>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { units, cashFlows, dataLoading, refreshData } = useGadgetWin();
  const { resolvedTheme } = useTheme();
  const [periodMode, setPeriodMode] = useState<PeriodMode>("all");
  const [selectedMonth, setSelectedMonth] = useState<number>(11);
  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [roiView, setRoiView] = useState<RoiViewMode>("tier");

  const isDark = resolvedTheme === "dark";

  // Warna seri grafik sesuai spesifikasi (Koreksi 6.3)
  const chartColors = useMemo(
    () =>
      isDark
        ? {
            omset: "#3F6B2A",
            laba: "#BEF264",
            grid: "#262A27",
            axis: "#9BA39D",
            cursor: "rgba(190, 242, 100, 0.08)",
            donut: ["#BEF264", "#65A30D", "#3F6B2A"],
          }
        : {
            omset: "#8C1D2A",
            laba: "#2FA27A",
            grid: "#EAE4E6",
            axis: "#6E6469",
            cursor: "rgba(140, 29, 42, 0.07)",
            donut: ["#4A0E17", "#B4232F", "#2FA27A"],
          },
    [isDark]
  );

  const metrics = useMemo(() => {
    const filterByDate = (isoDate?: string) => {
      if (!isoDate || periodMode === "all") return true;
      const d = new Date(isoDate);
      if (Number.isNaN(d.getTime())) return true;
      if (periodMode === "year") return d.getFullYear() === selectedYear;
      return d.getFullYear() === selectedYear && d.getMonth() === selectedMonth;
    };

    // Saldo Kas: murni SUM(MASUK) - SUM(KELUAR) tanpa double-counting Modal Awal
    const totalMasukAll = cashFlows
      .filter((c) => c.type === "MASUK")
      .reduce((s, c) => s + c.amount, 0);
    const totalKeluarAll = cashFlows
      .filter((c) => c.type === "KELUAR")
      .reduce((s, c) => s + c.amount, 0);
    const saldoKas = totalMasukAll - totalKeluarAll;

    const totalUtang = cashFlows
      .filter((c) => c.category === "UTANG_MODAL" && c.type === "MASUK")
      .reduce((s, c) => s + c.amount, 0);
    const totalBayarUtang = cashFlows
      .filter((c) => c.category === "BAYAR_UTANG" && c.type === "KELUAR")
      .reduce((s, c) => s + c.amount, 0);
    const sisaUtang = Math.max(0, totalUtang - totalBayarUtang);

    const totalAsetOps = cashFlows
      .filter((c) => c.category === "ASET" && c.type === "KELUAR")
      .reduce((s, c) => s + c.amount, 0);

    const totalPrive = cashFlows
      .filter((c) => c.category === "PRIVE" && c.type === "KELUAR")
      .reduce((s, c) => s + c.amount, 0);

    const readyUnits = units.filter((u) => u.status === "READY");
    const readyIos = readyUnits.filter((u) => u.category === "ios").length;
    const readyAndroid = readyUnits.filter((u) => u.category === "android").length;
    const nilaiModalReady = readyUnits.reduce(
      (s, u) => s + (u.buy_price || 0) + (u.repair_cost || 0),
      0
    );

    // Pisahkan unit Terjual valid (Harga Jual > 0) vs unit Terjual perlu audit (Harga Jual = 0)
    const isValidSale = (u: (typeof units)[number]) =>
      u.status === "SOLD" && (u.final_sell_price || 0) > 0 && !u.needsAudit;
    const isAuditSale = (u: (typeof units)[number]) =>
      u.status === "SOLD" && (Boolean(u.needsAudit) || !(u.final_sell_price && u.final_sell_price > 0));

    const soldFiltered = units.filter(
      (u) => isValidSale(u) && filterByDate(u.sell_date || u.buy_date)
    );
    const auditUnits = units.filter(
      (u) => isAuditSale(u) && filterByDate(u.sell_date || u.buy_date)
    );
    const lostFiltered = units.filter(
      (u) => u.status === "LOST" && filterByDate(u.sell_date || u.buy_date)
    );

    const totalOmset = soldFiltered.reduce(
      (s, u) => s + (u.final_sell_price || 0),
      0
    );
    const labaKotor = soldFiltered.reduce((s, u) => {
      const modal = (u.buy_price || 0) + (u.repair_cost || 0);
      const profit =
        typeof u.net_profit === "number"
          ? u.net_profit
          : (u.final_sell_price || 0) - modal;
      return s + profit;
    }, 0);
    const marginPct =
      totalOmset > 0 ? ((labaKotor / totalOmset) * 100).toFixed(1) : "0.0";

    const biayaOps = cashFlows
      .filter(
        (c) =>
          c.type === "KELUAR" &&
          c.category === "OPERASIONAL" &&
          filterByDate(c.date)
      )
      .reduce((s, c) => s + c.amount, 0);

    const kerugianLost = lostFiltered.reduce(
      (s, u) => s + (u.buy_price || 0) + (u.repair_cost || 0),
      0
    );

    const labaOperasionalNormal = labaKotor - biayaOps;
    const labaBersihAktual = labaOperasionalNormal - kerugianLost;

    // Deteksi otomatis selisih harga beli sheet stok vs Buku Kas (misal HP-023 Rp50.000)
    const kasBeliByUnit = new Map<string, number>();
    for (const c of cashFlows) {
      if (c.category === "BELI_STOK" && c.type === "KELUAR" && c.unit_code) {
        kasBeliByUnit.set(
          c.unit_code,
          (kasBeliByUnit.get(c.unit_code) || 0) + c.amount
        );
      }
    }
    const modalDiffNotes: string[] = [];
    for (const u of units) {
      const kasAmt = kasBeliByUnit.get(u.unit_code);
      const stokAmt = (u.buy_price || 0) + (u.repair_cost || 0);
      if (kasAmt !== undefined && kasAmt !== stokAmt) {
        modalDiffNotes.push(
          `${u.unit_code} selisih ${formatRupiah(Math.abs(kasAmt - stokAmt))} vs Buku Kas`
        );
      }
    }

    return {
      saldoKas,
      totalMasukAll,
      totalKeluarAll,
      totalUtang,
      totalBayarUtang,
      sisaUtang,
      totalAsetOps,
      totalPrive,
      biayaOps,
      readyCount: readyUnits.length,
      readyIos,
      readyAndroid,
      nilaiModalReady,
      soldCount: soldFiltered.length,
      auditUnits,
      lostCount: lostFiltered.length,
      totalOmset,
      labaKotor,
      marginPct,
      labaOperasionalNormal,
      kerugianLost,
      labaBersihAktual,
      modalDiffNotes,
    };
  }, [units, cashFlows, periodMode, selectedMonth, selectedYear]);

  const monthlyChartData = useMemo(() => {
    return MONTHS.map((label, idx) => {
      const monthSold = units.filter((u) => {
        if (u.status !== "SOLD" || u.needsAudit || !(u.final_sell_price && u.final_sell_price > 0)) {
          return false;
        }
        const d = new Date(u.sell_date || u.buy_date);
        return d.getFullYear() === selectedYear && d.getMonth() === idx;
      });
      return {
        bulan: label,
        omset: monthSold.reduce((s, u) => s + (u.final_sell_price || 0), 0),
        laba: monthSold.reduce(
          (s, u) =>
            s +
            (typeof u.net_profit === "number"
              ? u.net_profit
              : (u.final_sell_price || 0) - ((u.buy_price || 0) + (u.repair_cost || 0))),
          0
        ),
      };
    });
  }, [units, selectedYear]);

  // Data per Kelas Modal (hanya unit Terjual valid > 0)
  const tierBreakdown = useMemo(() => {
    const sold = units.filter(
      (u) => u.status === "SOLD" && !u.needsAudit && (u.final_sell_price || 0) > 0
    );
    const tiers = [
      { name: "≤ Rp 5 Jt", min: 0, max: 5_000_000 },
      { name: "Rp 5–8 Jt", min: 5_000_001, max: 8_000_000 },
      { name: "> Rp 8 Jt", min: 8_000_001, max: Infinity },
    ];
    return tiers.map((t) => {
      const list = sold.filter((u) => {
        const m = (u.buy_price || 0) + (u.repair_cost || 0);
        return m >= t.min && m <= t.max;
      });
      const modal = list.reduce(
        (s, u) => s + (u.buy_price || 0) + (u.repair_cost || 0),
        0
      );
      const laba = list.reduce(
        (s, u) =>
          s +
          (typeof u.net_profit === "number"
            ? u.net_profit
            : (u.final_sell_price || 0) - ((u.buy_price || 0) + (u.repair_cost || 0))),
        0
      );
      const roi = modal > 0 ? Number(((laba / modal) * 100).toFixed(1)) : 0;
      return { name: t.name, laba, roi, count: list.length };
    });
  }, [units]);

  // Data Donut Porsi Laba per Kelas Modal (aman untuk 0 / negatif tanpa NaN%)
  const donutSummary = useMemo(() => {
    const positiveTotal = tierBreakdown.reduce(
      (s, t) => s + Math.max(0, t.laba),
      0
    );
    const items = tierBreakdown.map((t, idx) => {
      const positiveVal = Math.max(0, t.laba);
      const share =
        positiveTotal > 0
          ? Number(((positiveVal / positiveTotal) * 100).toFixed(1))
          : 0;
      return {
        ...t,
        positiveVal,
        share,
        color: chartColors.donut[idx % chartColors.donut.length],
      };
    });
    const pieData = items.filter((i) => i.positiveVal > 0);
    return { positiveTotal, items, pieData };
  }, [tierBreakdown, chartColors.donut]);

  const roiData = useMemo(() => {
    if (roiView === "tier") return tierBreakdown;
    const sold = units.filter(
      (u) => u.status === "SOLD" && !u.needsAudit && (u.final_sell_price || 0) > 0
    );
    const summarize = (name: string, list: typeof sold) => {
      const modal = list.reduce(
        (s, u) => s + (u.buy_price || 0) + (u.repair_cost || 0),
        0
      );
      const laba = list.reduce(
        (s, u) =>
          s +
          (typeof u.net_profit === "number"
            ? u.net_profit
            : (u.final_sell_price || 0) - ((u.buy_price || 0) + (u.repair_cost || 0))),
        0
      );
      const roi = modal > 0 ? Number(((laba / modal) * 100).toFixed(1)) : 0;
      return { name, laba, roi, count: list.length };
    };
    return [
      summarize(
        "iOS / iPhone",
        sold.filter((u) => u.category === "ios")
      ),
      summarize(
        "Android",
        sold.filter((u) => u.category === "android")
      ),
    ];
  }, [units, roiView, tierBreakdown]);

  const bestRoi = useMemo(() => {
    const withSales = roiData.filter((r) => r.count > 0);
    if (withSales.length === 0) return null;
    return [...withSales].sort((a, b) => b.roi - a.roi)[0];
  }, [roiData]);

  const recentEvents = useMemo(() => {
    return units
      .filter((u) => u.status === "SOLD" || u.status === "LOST")
      .sort((a, b) =>
        (b.sell_date || b.buy_date).localeCompare(a.sell_date || a.buy_date)
      )
      .slice(0, 8);
  }, [units]);

  return (
    <PullToRefresh onRefresh={refreshData}>
      <div className="space-y-5">
        {/* Header & Filter Periode */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-heading font-bold text-xl sm:text-2xl text-[var(--text-primary)] tracking-tight">
                Dashboard Penjualan & Kas
              </h1>
              {!dataLoading && (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[var(--color-profit-bg)] border border-[var(--color-profit-border)] text-[var(--color-profit)]">
                  <PulseDot color="emerald" size="xs" />
                  {metrics.readyCount} Stok Ready
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
              Ringkasan performa stok, omset & arus kas GadgetWin
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Segmented
              layoutId="period-pill"
              value={periodMode}
              onChange={setPeriodMode}
              options={[
                { id: "all", label: "Semua Waktu" },
                { id: "month", label: "Per Bulan" },
                { id: "year", label: "Per Tahun" },
              ]}
              className="bg-[var(--bg-card)] border border-[var(--border-subtle)] p-1 rounded-xl"
              pillClassName="bg-[var(--nav-active-bg)] rounded-lg shadow-sm"
              activeTextClassName="text-[var(--nav-active-text)]"
              inactiveTextClassName="text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            />

            {periodMode === "month" && (
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
                className="bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-xl px-3 py-2 text-xs font-semibold text-[var(--text-primary)]"
              >
                {MONTHS.map((m, i) => (
                  <option key={m} value={i}>
                    {m} {selectedYear}
                  </option>
                ))}
              </select>
            )}

            {periodMode !== "all" && (
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-xl px-3 py-2 text-xs font-semibold text-[var(--text-primary)]"
              >
                <option value={2026}>2026</option>
                <option value={2025}>2025</option>
              </select>
            )}

            <motion.div whileTap={{ scale: 0.96 }} className="hidden sm:block">
              <Link
                href="/tambah"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-primary-text)] text-xs font-semibold transition-colors shadow-sm"
              >
                <Plus className="w-4 h-4" />
                Tambah Stok HP
              </Link>
            </motion.div>
          </div>
        </div>

        {dataLoading ? (
          <DashboardSkeleton />
        ) : (
          <>
            {/* BARIS ATAS: 4 Kartu KPI Sejajar (grid-cols-2 Mobile, grid-cols-4 Desktop) */}
            <motion.div
              variants={container}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: "some" }}
              className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
            >
              {/* KPI 1: Saldo Kas (Hero Maroon di Terang, Kartu Gelap Halus di Gelap) */}
              <motion.div
                variants={item}
                whileHover={{ y: -2 }}
                style={{
                  backgroundColor: "var(--hero-bg)",
                  borderColor: "var(--hero-border)",
                  color: "var(--hero-text)",
                  borderRadius: "var(--radius-card)",
                }}
                className="relative overflow-hidden border p-4 sm:p-5 flex flex-col justify-between transition-shadow shadow-sm"
              >
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span
                    className="text-xs font-medium"
                    style={{ color: "var(--hero-muted)" }}
                  >
                    Saldo Kas Saat Ini
                  </span>
                  <span
                    className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: "var(--hero-icon-bg)",
                      color: isDark ? "#BEF264" : "#FFFFFF",
                    }}
                  >
                    <Wallet className="w-4 h-4" />
                  </span>
                </div>
                <AnimatedNumber
                  value={metrics.saldoKas}
                  duration={0.8}
                  className="block font-heading font-bold text-[clamp(1.05rem,4.2vw,1.5rem)] lg:text-2xl tracking-tight leading-tight break-words"
                />
                <div className="mt-3 pt-2.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-1 text-[11px]">
                  <span style={{ color: "var(--hero-muted)" }}>Utang modal</span>
                  <span
                    className="font-semibold tabular-nums"
                    style={{ color: "var(--hero-debt)" }}
                  >
                    {formatRupiah(metrics.sisaUtang)}
                  </span>
                </div>
              </motion.div>

              {/* KPI 2: Modal Stok Ready */}
              <motion.div
                variants={item}
                whileHover={{ y: -2 }}
                className="gw-card p-4 sm:p-5 flex flex-col justify-between transition-shadow"
              >
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className="text-xs font-medium text-[var(--text-secondary)] inline-flex items-center gap-1.5">
                    <PulseDot color="emerald" size="xs" title="Stok aktif ready" />
                    Modal Stok Ready
                  </span>
                  <span className="w-8 h-8 rounded-xl bg-[var(--color-profit-bg)] text-[var(--color-profit)] flex items-center justify-center shrink-0">
                    <Smartphone className="w-4 h-4" />
                  </span>
                </div>
                <AnimatedNumber
                  value={metrics.nilaiModalReady}
                  duration={0.85}
                  className="block font-heading font-bold text-[clamp(1.05rem,4.2vw,1.5rem)] lg:text-2xl text-[var(--text-primary)] tracking-tight leading-tight"
                />
                <div className="mt-3 text-[11px] sm:text-xs text-[var(--text-secondary)] tabular-nums">
                  <span className="font-semibold text-[var(--color-profit)]">
                    {metrics.readyCount} Unit
                  </span>{" "}
                  • {metrics.readyIos} iOS, {metrics.readyAndroid} And
                  {metrics.modalDiffNotes.length > 0 && (
                    <div className="text-[10px] text-[var(--color-debt)] mt-0.5 truncate" title={metrics.modalDiffNotes.join("; ")}>
                      Catatan: {metrics.modalDiffNotes[0]}
                    </div>
                  )}
                </div>
              </motion.div>

              {/* KPI 3: Total Omset */}
              <motion.div
                variants={item}
                whileHover={{ y: -2 }}
                className="gw-card p-4 sm:p-5 flex flex-col justify-between transition-shadow"
              >
                <div className="flex items-center justify-between gap-1.5 mb-2.5">
                  <span className="text-xs font-medium text-[var(--text-secondary)]">
                    Total Omset
                  </span>
                  <span className="text-[10px] sm:text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[var(--accent-soft-bg)] text-[var(--accent-soft-text)] tabular-nums shrink-0">
                    Margin {metrics.marginPct}%
                  </span>
                </div>
                <AnimatedNumber
                  value={metrics.totalOmset}
                  duration={0.9}
                  className="block font-heading font-bold text-[clamp(1.05rem,4.2vw,1.5rem)] lg:text-2xl text-[var(--text-primary)] tracking-tight leading-tight"
                />
                <div className="mt-3 text-[11px] sm:text-xs text-[var(--text-secondary)]">
                  <AnimatedNumber
                    value={metrics.soldCount}
                    duration={0.65}
                    format={(v) => `${Math.round(v)} Unit Terjual`}
                    className="font-medium"
                  />
                </div>
              </motion.div>

              {/* KPI 4: Laba Bersih */}
              <motion.div
                variants={item}
                whileHover={{ y: -2 }}
                className="gw-card p-4 sm:p-5 flex flex-col justify-between transition-shadow"
              >
                <div className="flex items-center justify-between gap-1.5 mb-2.5">
                  <span className="text-xs font-medium text-[var(--text-secondary)]">
                    Laba Bersih
                  </span>
                  <span className="text-[10px] sm:text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[var(--color-profit-bg)] text-[var(--color-profit)] shrink-0">
                    Ops Normal
                  </span>
                </div>
                <AnimatedNumber
                  value={metrics.labaOperasionalNormal}
                  duration={0.95}
                  className="block font-heading font-bold text-[clamp(1.05rem,4.2vw,1.5rem)] lg:text-2xl text-[var(--color-profit)] tracking-tight leading-tight"
                />
                <div className="mt-3 text-[11px] text-[var(--text-secondary)] tabular-nums">
                  Laba Kotor {formatShortRupiah(metrics.labaKotor)} − Ops{" "}
                  {formatShortRupiah(metrics.biayaOps)}
                </div>
                {metrics.lostCount > 0 && (
                  <div className="mt-1 text-[11px] font-medium text-[var(--color-loss)] tabular-nums">
                    Aktual: {formatRupiah(metrics.labaBersihAktual)} (
                    {metrics.lostCount} Hilang)
                  </div>
                )}
              </motion.div>
            </motion.div>

            {/* AREA UTAMA 2 ZONA (xl: 8 kolom Tengah/Kiri + 4 kolom Kanan) */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
              {/* ZONA TENGAH / KIRI */}
              <div className="xl:col-span-8 space-y-4 min-w-0">
                {/* 1. Grafik Penjualan Bulanan */}
                <div className="gw-card p-4 sm:p-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                    <div>
                      <h2 className="font-heading font-bold text-base text-[var(--text-primary)] flex items-center gap-2">
                        <BarChart3 className="w-4 h-4 text-[var(--accent-soft-text)]" />
                        Penjualan Bulanan ({selectedYear})
                      </h2>
                      <p className="text-xs text-[var(--text-secondary)]">
                        Arahkan atau ketuk batang grafik untuk detail omset, laba & margin
                      </p>
                    </div>
                    <div className="flex items-center gap-4 text-xs font-medium text-[var(--text-secondary)]">
                      <span className="flex items-center gap-1.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: chartColors.omset }}
                        />
                        Omset
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: chartColors.laba }}
                        />
                        Laba Bersih
                      </span>
                    </div>
                  </div>

                  <div className="h-[250px] w-full min-w-0">
                    <ResponsiveContainer width="100%" height={250}>
                      <BarChart
                        data={monthlyChartData}
                        margin={{ top: 6, right: 6, left: -14, bottom: 0 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          vertical={false}
                          stroke={chartColors.grid}
                        />
                        <XAxis
                          dataKey="bulan"
                          tick={{ fontSize: 11, fill: chartColors.axis }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          tickFormatter={(v) =>
                            `${Math.round(Number(v) / 1_000_000)}jt`
                          }
                          tick={{ fontSize: 11, fill: chartColors.axis }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          content={
                            <GlassTooltip
                              omsetColor={chartColors.omset}
                              labaColor={chartColors.laba}
                            />
                          }
                          cursor={{ fill: chartColors.cursor, radius: 8 }}
                        />
                        <Bar
                          dataKey="omset"
                          name="Omset"
                          fill={chartColors.omset}
                          radius={[6, 6, 0, 0]}
                          animationDuration={650}
                        />
                        <Bar
                          dataKey="laba"
                          name="Laba Bersih"
                          fill={chartColors.laba}
                          radius={[6, 6, 0, 0]}
                          animationDuration={650}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* 2. Dua Kartu Berdampingan: Donut Porsi Laba & Segmen ROI Tertinggi */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Kartu Kiri: Donut Porsi Laba per Kelas Modal */}
                  <div className="gw-card p-4 sm:p-5 flex flex-col justify-between">
                    <div className="mb-3">
                      <h2 className="font-heading font-bold text-base text-[var(--text-primary)]">
                        Porsi Laba per Kelas Modal
                      </h2>
                      <p className="text-xs text-[var(--text-secondary)]">
                        Kontribusi laba unit terjual berdasarkan harga modal
                      </p>
                    </div>

                    {donutSummary.positiveTotal <= 0 ? (
                      <div className="flex-1 flex flex-col items-center justify-center py-8 text-center">
                        <div className="w-24 h-24 rounded-full border-4 border-dashed border-[var(--border-strong)] flex items-center justify-center mb-3">
                          <span className="text-xs font-semibold text-[var(--text-secondary)]">
                            0%
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-[var(--text-primary)]">
                          Belum ada laba positif
                        </p>
                        <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                          Donut akan tampil setelah ada unit terjual dengan laba positif.
                        </p>
                      </div>
                    ) : (
                      <div className="flex flex-col sm:flex-row items-center gap-4 my-auto">
                        <div className="relative w-[156px] h-[156px] shrink-0">
                          <ResponsiveContainer width={156} height={156}>
                            <PieChart>
                              <Pie
                                data={donutSummary.pieData}
                                dataKey="positiveVal"
                                nameKey="name"
                                cx="50%"
                                cy="50%"
                                innerRadius={48}
                                outerRadius={70}
                                paddingAngle={3}
                                stroke="none"
                              >
                                {donutSummary.pieData.map((entry) => (
                                  <Cell key={entry.name} fill={entry.color} />
                                ))}
                              </Pie>
                            </PieChart>
                          </ResponsiveContainer>
                          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-2">
                            <span className="text-[10px] font-medium text-[var(--text-secondary)]">
                              Total Laba
                            </span>
                            <span className="font-heading font-bold text-sm text-[var(--text-primary)] tabular-nums">
                              {formatShortRupiah(donutSummary.positiveTotal)}
                            </span>
                          </div>
                        </div>

                        <div className="flex-1 w-full space-y-2.5">
                          {donutSummary.items.map((seg) => (
                            <div
                              key={seg.name}
                              className="flex items-center justify-between gap-2 text-xs"
                            >
                              <span className="flex items-center gap-2 min-w-0">
                                <span
                                  className="w-2.5 h-2.5 rounded-full shrink-0"
                                  style={{ backgroundColor: seg.color }}
                                />
                                <span className="font-semibold text-[var(--text-primary)] truncate">
                                  {seg.name}
                                </span>
                              </span>
                              <div className="text-right tabular-nums shrink-0">
                                {seg.laba < 0 ? (
                                  <span className="font-semibold text-[var(--color-loss)]">
                                    Rugi {formatShortRupiah(Math.abs(seg.laba))}
                                  </span>
                                ) : (
                                  <>
                                    <span className="font-bold text-[var(--text-primary)]">
                                      {seg.share}%
                                    </span>
                                    <span className="text-[var(--text-secondary)] ml-1.5 text-[11px]">
                                      {formatShortRupiah(seg.laba)}
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Kartu Kanan: Segmen ROI Tertinggi & Performa Efisiensi */}
                  <div className="gw-card p-4 sm:p-5 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-3.5">
                        <div>
                          <h2 className="font-heading font-bold text-base text-[var(--text-primary)]">
                            Segmen ROI & Efisiensi
                          </h2>
                          <p className="text-xs text-[var(--text-secondary)]">
                            Perbandingan return modal unit terjual
                          </p>
                        </div>
                        <Segmented
                          layoutId="roi-pill"
                          value={roiView}
                          onChange={setRoiView}
                          options={[
                            { id: "tier", label: "Kelas Modal" },
                            { id: "category", label: "iOS vs And" },
                          ]}
                          buttonClassName="px-2.5 py-1 rounded-lg text-[11px] font-semibold"
                        />
                      </div>

                      {/* Highlight Segmen ROI Tertinggi */}
                      <div className="rounded-[var(--radius-inner)] p-3.5 bg-[var(--color-profit-bg)] border border-[var(--color-profit-border)] mb-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--color-profit)]">
                            <Award className="w-3.5 h-3.5" />
                            Segmen ROI Tertinggi
                          </span>
                          {bestRoi && (
                            <span className="font-heading font-bold text-sm text-[var(--color-profit)] tabular-nums">
                              ROI {bestRoi.roi}%
                            </span>
                          )}
                        </div>
                        <div className="mt-1 text-xs font-semibold text-[var(--text-primary)] tabular-nums">
                          {bestRoi
                            ? `${bestRoi.name} • ${bestRoi.count} unit • Laba ${formatShortRupiah(
                                bestRoi.laba
                              )}`
                            : "Belum ada data unit terjual"}
                        </div>
                      </div>

                      {/* Progress Bar per Segmen */}
                      <div className="space-y-3">
                        {roiData.map((row, idx) => {
                          const barWidth = Math.min(
                            100,
                            Math.max(row.roi > 0 ? 8 : 0, row.roi * 3)
                          );
                          const fill =
                            chartColors.donut[idx % chartColors.donut.length];
                          return (
                            <div
                              key={`${roiView}-${row.name}`}
                              className="space-y-1"
                            >
                              <div className="flex items-center justify-between text-xs gap-2">
                                <span className="font-semibold text-[var(--text-primary)]">
                                  {row.name}{" "}
                                  <span className="text-[var(--text-secondary)] font-normal">
                                    ({row.count} unit)
                                  </span>
                                </span>
                                <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                                  {formatShortRupiah(row.laba)} • {row.roi}%
                                </span>
                              </div>
                              <div className="h-2 w-full bg-[var(--bg-subtle)] rounded-full overflow-hidden">
                                <motion.div
                                  className="h-full rounded-full origin-left"
                                  style={{
                                    width: `${barWidth}%`,
                                    backgroundColor: fill,
                                  }}
                                  initial={{ scaleX: 0 }}
                                  animate={{ scaleX: 1 }}
                                  transition={{
                                    duration: 0.45,
                                    delay: idx * 0.06,
                                    ease: [0.2, 0, 0, 1],
                                  }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                      <TrendingUp className="w-3.5 h-3.5 text-[var(--color-profit)] shrink-0" />
                      <span>Dihitung otomatis dari transaksi unit berstatus SOLD</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* ZONA KANAN: Kalender Aktivitas, Posisi Kas & Penjualan Terakhir */}
              <div className="xl:col-span-4 space-y-4 min-w-0">
                {/* 0. Kalender Aktivitas Bulanan */}
                <ActivityCalendar units={units} cashFlows={cashFlows} />

                {/* 1. Posisi Kas */}
                <div className="gw-card p-4 sm:p-5">
                  <div className="flex items-center justify-between mb-3.5">
                    <h2 className="font-heading font-bold text-base text-[var(--text-primary)]">
                      Posisi Kas
                    </h2>
                    <Link
                      href="/kas"
                      className="text-xs font-semibold text-[var(--accent-soft-text)] hover:underline flex items-center gap-1"
                    >
                      Buka Buku Kas
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>

                  <div className="divide-y divide-[var(--border-subtle)] text-xs sm:text-sm">
                    <div className="py-2 flex justify-between gap-2">
                      <span className="text-[var(--text-secondary)]">
                        Total Kas Masuk
                      </span>
                      <span className="font-semibold text-[var(--color-profit)] tabular-nums">
                        {formatRupiah(metrics.totalMasukAll)}
                      </span>
                    </div>
                    <div className="py-2 flex justify-between gap-2">
                      <span className="text-[var(--text-secondary)]">
                        Total Kas Keluar
                      </span>
                      <span className="font-semibold text-[var(--color-loss)] tabular-nums">
                        - {formatRupiah(metrics.totalKeluarAll)}
                      </span>
                    </div>
                    <div className="py-2 flex justify-between gap-2">
                      <span className="font-semibold text-[var(--text-primary)]">
                        Saldo Kas Saat Ini
                      </span>
                      <span className="font-bold text-[var(--text-primary)] tabular-nums">
                        {formatRupiah(metrics.saldoKas)}
                      </span>
                    </div>
                    <div className="py-2 flex justify-between gap-2">
                      <span className="text-[var(--text-secondary)]">
                        Utang Modal
                      </span>
                      <span className="font-semibold text-[var(--color-debt)] tabular-nums">
                        {formatRupiah(metrics.totalUtang)}
                      </span>
                    </div>
                    <div className="py-2 flex justify-between gap-2">
                      <span className="text-[var(--text-secondary)]">
                        Pembayaran Utang
                      </span>
                      <span className="font-semibold text-[var(--text-secondary)] tabular-nums">
                        {formatRupiah(metrics.totalBayarUtang)}
                      </span>
                    </div>
                    <div className="py-2 flex justify-between gap-2">
                      <span className="text-[var(--text-secondary)]">
                        Biaya Operasional
                      </span>
                      <span className="font-semibold text-[var(--text-secondary)] tabular-nums">
                        {formatRupiah(metrics.biayaOps)}
                      </span>
                    </div>
                    <div className="py-2 flex justify-between gap-2">
                      <span className="text-[var(--text-secondary)]">
                        Aset Operasional
                      </span>
                      <span className="font-semibold text-[var(--text-secondary)] tabular-nums">
                        {formatRupiah(metrics.totalAsetOps)}
                      </span>
                    </div>
                    <div className="py-2 flex justify-between gap-2">
                      <span className="text-[var(--text-secondary)]">
                        Prive / Pribadi
                      </span>
                      <span className="font-semibold text-[var(--text-secondary)] tabular-nums">
                        {formatRupiah(metrics.totalPrive)}
                      </span>
                    </div>
                  </div>

                  {metrics.auditUnits.length > 0 && (
                    <div className="mt-3 p-3 rounded-[var(--radius-inner)] bg-[var(--color-debt-bg)] border border-[var(--color-debt-border)] flex items-center justify-between gap-2 text-xs text-[var(--color-debt)]">
                      <span className="flex items-center gap-1.5 font-medium">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        Perlu audit ({metrics.auditUnits.map((u) => u.unit_code).join(", ")})
                      </span>
                      <span className="font-semibold shrink-0">Harga Jual Rp 0</span>
                    </div>
                  )}

                  {metrics.lostCount > 0 && (
                    <div className="mt-3 p-3 rounded-[var(--radius-inner)] bg-[var(--color-loss-bg)] border border-[var(--color-loss-border)] flex items-center justify-between text-xs text-[var(--color-loss)]">
                      <span className="flex items-center gap-1.5 font-medium">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        {metrics.lostCount} unit hilang/rusak
                      </span>
                      <span className="font-bold tabular-nums">
                        -{formatRupiah(metrics.kerugianLost)}
                      </span>
                    </div>
                  )}
                </div>

                {/* 2. Penjualan & Kejadian Terakhir (Daftar Vertikal Tanpa Horizontal Overflow) */}
                <div className="gw-card p-4 sm:p-5">
                  <div className="flex items-center justify-between mb-3.5">
                    <h2 className="font-heading font-bold text-base text-[var(--text-primary)]">
                      Penjualan Terakhir
                    </h2>
                    <Link
                      href="/stok"
                      className="text-xs font-semibold text-[var(--accent-soft-text)] hover:underline flex items-center gap-1"
                    >
                      Lihat Stok
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>

                  {recentEvents.length === 0 ? (
                    <div className="py-8 text-center text-xs text-[var(--text-secondary)]">
                      Belum ada riwayat penjualan atau kejadian.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {recentEvents.map((u, i) => {
                        const modal = (u.buy_price || 0) + (u.repair_cost || 0);
                        const isLost = u.status === "LOST";
                        const isAudit =
                          u.status === "SOLD" &&
                          (Boolean(u.needsAudit) || !(u.final_sell_price && u.final_sell_price > 0));
                        return (
                          <motion.div
                            key={u.unit_code}
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.03, duration: 0.18 }}
                            className={`p-3 rounded-[var(--radius-inner)] border transition-colors flex items-center justify-between gap-3 ${
                              isLost
                                ? "bg-[var(--color-loss-bg)] border-[var(--color-loss-border)]"
                                : isAudit
                                ? "bg-[var(--color-debt-bg)] border-[var(--color-debt-border)]"
                                : "bg-[var(--bg-subtle)]/60 border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)]"
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="font-semibold text-xs sm:text-sm text-[var(--text-primary)] truncate">
                                {u.brand_model}
                              </div>
                              <div className="text-[11px] text-[var(--text-secondary)] flex flex-wrap items-center gap-1.5 mt-0.5">
                                <span>{u.unit_code}</span>
                                <span>•</span>
                                <span className="uppercase">{u.category}</span>
                                <span>•</span>
                                <span>
                                  {formatTanggal(u.sell_date || u.buy_date)}
                                </span>
                                {isLost && (
                                  <span className="px-1.5 py-0.5 rounded bg-[var(--color-loss-bg)] text-[var(--color-loss)] font-semibold text-[10px]">
                                    HILANG
                                  </span>
                                )}
                                {isAudit && (
                                  <span className="px-1.5 py-0.5 rounded bg-[var(--color-debt-bg)] text-[var(--color-debt)] font-semibold text-[10px]">
                                    PERLU AUDIT
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="text-right shrink-0 tabular-nums">
                              <div
                                className={`font-bold text-xs sm:text-sm ${
                                  isLost || (typeof u.net_profit === "number" && u.net_profit < 0)
                                    ? "text-[var(--color-loss)]"
                                    : isAudit
                                    ? "text-[var(--color-debt)]"
                                    : "text-[var(--color-profit)]"
                                }`}
                              >
                                {isLost
                                  ? `-${formatRupiah(modal)}`
                                  : isAudit
                                  ? "Perlu Cek"
                                  : `+${formatRupiah(u.net_profit)}`}
                              </div>
                              <div className="text-[11px] text-[var(--text-secondary)]">
                                {isLost || isAudit
                                  ? `Modal ${formatShortRupiah(modal)}`
                                  : formatRupiah(u.final_sell_price)}
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </PullToRefresh>
  );
}
