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
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { useGadgetWin } from "@/context/GadgetWinContext";
import { formatRupiah, formatShortRupiah, formatTanggal } from "@/lib/formatters";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import { Segmented } from "@/components/ui/Segmented";
import {
  ChartSkeleton,
  KpiSkeletonGrid,
  Skeleton,
} from "@/components/ui/Skeleton";
import { PullToRefresh } from "@/components/PullToRefresh";
import { PulseDot } from "@/components/ui/PulseDot";

type PeriodMode = "all" | "month" | "year";
type RoiViewMode = "tier" | "category";

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
];

const cardCls =
  "bg-white border border-[#E2E8F0] rounded-2xl shadow-[0_1px_3px_rgba(15,23,42,0.04)]";

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.05 } },
};
const item = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.22, ease: [0.2, 0, 0, 1] as const } },
};

interface TooltipPayloadItem {
  dataKey?: string | number;
  value?: number | string;
}

function GlassTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: ReadonlyArray<TooltipPayloadItem>;
  label?: string | number;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const omset = Number(payload.find((p) => p.dataKey === "omset")?.value ?? 0);
  const laba = Number(payload.find((p) => p.dataKey === "laba")?.value ?? 0);
  const margin = omset > 0 ? ((laba / omset) * 100).toFixed(1).replace(".", ",") : "0";

  return (
    <div className="rounded-2xl border border-white/60 bg-white/80 backdrop-blur-md shadow-[0_10px_25px_-5px_rgba(15,23,42,0.18)] px-3.5 py-3 min-w-[180px]">
      <div className="font-heading font-bold text-xs text-[#0F172A] mb-2">
        {label}
      </div>
      <div className="space-y-1 text-xs">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-[#64748B]">
            <span className="w-2 h-2 rounded-full bg-[#D92D20]" />
            Omset
          </span>
          <span className="font-semibold text-[#0F172A] tabular-nums">
            {formatRupiah(omset)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-[#64748B]">
            <span className="w-2 h-2 rounded-full bg-[#10B981]" />
            Laba Bersih
          </span>
          <span className="font-semibold text-[#047857] tabular-nums">
            {formatRupiah(laba)}
          </span>
        </div>
      </div>
      <div className="mt-2 pt-2 border-t border-[#E2E8F0]/80 flex items-center justify-between text-[11px]">
        <span className="text-[#64748B]">Estimasi Margin</span>
        <span className="font-bold text-[#0F172A] tabular-nums">{margin}%</span>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { units, cashFlows, dataLoading, refreshData } = useGadgetWin();
  const [periodMode, setPeriodMode] = useState<PeriodMode>("all");
  const [selectedMonth, setSelectedMonth] = useState<number>(11);
  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [roiView, setRoiView] = useState<RoiViewMode>("tier");

  const metrics = useMemo(() => {
    const filterByDate = (isoDate?: string) => {
      if (!isoDate || periodMode === "all") return true;
      const d = new Date(isoDate);
      if (Number.isNaN(d.getTime())) return true;
      if (periodMode === "year") return d.getFullYear() === selectedYear;
      return d.getFullYear() === selectedYear && d.getMonth() === selectedMonth;
    };

    // Saldo Kas: seluruh cash_flows MASUK - KELUAR (tanpa hitung ganda Modal Awal)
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

    const soldFiltered = units.filter(
      (u) => u.status === "SOLD" && filterByDate(u.sell_date || u.buy_date)
    );
    const lostFiltered = units.filter(
      (u) => u.status === "LOST" && filterByDate(u.sell_date || u.buy_date)
    );

    const totalOmset = soldFiltered.reduce((s, u) => s + (u.final_sell_price || 0), 0);
    const labaKotor = soldFiltered.reduce((s, u) => s + (u.net_profit || 0), 0);
    const marginPct =
      totalOmset > 0 ? ((labaKotor / totalOmset) * 100).toFixed(1) : "0.0";

    const biayaOps = cashFlows
      .filter(
        (c) => c.type === "KELUAR" && c.category === "OPERASIONAL" && filterByDate(c.date)
      )
      .reduce((s, c) => s + c.amount, 0);

    const kerugianLost = lostFiltered.reduce(
      (s, u) => s + (u.buy_price || 0) + (u.repair_cost || 0),
      0
    );

    const labaOperasionalNormal = labaKotor - biayaOps;
    const labaBersihAktual = labaOperasionalNormal - kerugianLost;

    return {
      saldoKas,
      totalMasukAll,
      totalKeluarAll,
      sisaUtang,
      totalPrive,
      readyCount: readyUnits.length,
      readyIos,
      readyAndroid,
      nilaiModalReady,
      soldCount: soldFiltered.length,
      lostCount: lostFiltered.length,
      totalOmset,
      marginPct,
      labaOperasionalNormal,
      kerugianLost,
      labaBersihAktual,
    };
  }, [units, cashFlows, periodMode, selectedMonth, selectedYear]);

  const monthlyChartData = useMemo(() => {
    return MONTHS.map((label, idx) => {
      const monthSold = units.filter((u) => {
        if (u.status !== "SOLD") return false;
        const d = new Date(u.sell_date || u.buy_date);
        return d.getFullYear() === selectedYear && d.getMonth() === idx;
      });
      return {
        bulan: label,
        omset: monthSold.reduce((s, u) => s + (u.final_sell_price || 0), 0),
        laba: monthSold.reduce((s, u) => s + (u.net_profit || 0), 0),
      };
    });
  }, [units, selectedYear]);

  const roiData = useMemo(() => {
    const sold = units.filter((u) => u.status === "SOLD");
    const summarize = (name: string, list: typeof sold) => {
      const modal = list.reduce((s, u) => s + (u.buy_price || 0) + (u.repair_cost || 0), 0);
      const laba = list.reduce((s, u) => s + (u.net_profit || 0), 0);
      const roi = modal > 0 ? Number(((laba / modal) * 100).toFixed(1)) : 0;
      return { name, laba, roi, count: list.length };
    };

    if (roiView === "tier") {
      const tiers = [
        { name: "≤ Rp 5 Jt", min: 0, max: 5_000_000 },
        { name: "Rp 5–8 Jt", min: 5_000_001, max: 8_000_000 },
        { name: "> Rp 8 Jt", min: 8_000_001, max: Infinity },
      ];
      return tiers.map((t) =>
        summarize(
          t.name,
          sold.filter((u) => {
            const m = (u.buy_price || 0) + (u.repair_cost || 0);
            return m >= t.min && m <= t.max;
          })
        )
      );
    }
    return [
      summarize("iOS / iPhone", sold.filter((u) => u.category === "ios")),
      summarize("Android", sold.filter((u) => u.category === "android")),
    ];
  }, [units, roiView]);

  const bestRoi = useMemo(
    () => [...roiData].sort((a, b) => b.roi - a.roi)[0],
    [roiData]
  );

  const recentEvents = useMemo(() => {
    return units
      .filter((u) => u.status === "SOLD" || u.status === "LOST")
      .sort((a, b) =>
        (b.sell_date || b.buy_date).localeCompare(a.sell_date || a.buy_date)
      )
      .slice(0, 10);
  }, [units]);

  return (
    <PullToRefresh onRefresh={refreshData}>
    <div className="space-y-6">
      {/* Header & Filter Periode */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-heading font-bold text-2xl text-[#0F172A] tracking-tight">
              Dashboard Penjualan & Kas
            </h1>
            {!dataLoading && (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857]">
                <PulseDot color="emerald" size="xs" />
                {metrics.readyCount} Stok Ready
              </span>
            )}
          </div>
          <p className="text-sm text-[#64748B] mt-0.5">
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
            className="bg-white border border-[#E2E8F0] p-1 rounded-xl"
            pillClassName="bg-[#FEF3F2] rounded-lg"
            activeTextClassName="text-[#D92D20]"
          />

          {periodMode === "month" && (
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              className="bg-white border border-[#E2E8F0] rounded-xl px-3 py-2 text-xs font-semibold text-[#0F172A]"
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
              className="bg-white border border-[#E2E8F0] rounded-xl px-3 py-2 text-xs font-semibold text-[#0F172A]"
            >
              <option value={2026}>2026</option>
              <option value={2025}>2025</option>
            </select>
          )}

          <motion.div whileTap={{ scale: 0.96 }} className="hidden sm:block">
            <Link
              href="/tambah"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white text-xs font-semibold transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4" />
              Tambah Stok HP
            </Link>
          </motion.div>
        </div>
      </div>

      {dataLoading ? (
        <>
          <KpiSkeletonGrid />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <ChartSkeleton className="lg:col-span-2" />
            <div className={`${cardCls} p-5 space-y-5`}>
              <Skeleton className="h-4 w-40" />
              {[0, 1, 2].map((i) => (
                <div key={i} className="space-y-2">
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-2.5 w-full rounded-full" />
                </div>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
            <div className={`${cardCls} lg:col-span-2 p-5 space-y-3`}>
              {[0, 1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-4 w-full" />
              ))}
            </div>
            <div className={`${cardCls} lg:col-span-3 p-5 space-y-3`}>
              {[0, 1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          </div>
        </>
      ) : (
        <>
          {/* 4 KPI Cards (dipercantik + viewport count-up) */}
          <motion.div
            variants={container}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: "some" }}
            className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
          >
            <motion.div
              variants={item}
              whileHover={{ y: -3 }}
              className={`${cardCls} relative overflow-hidden p-4 sm:p-5 bg-gradient-to-br from-white via-white to-[#F8FAFC] hover:shadow-[0_12px_28px_-12px_rgba(15,23,42,0.14)] transition-shadow`}
            >
              <div className="flex items-center justify-between mb-3 gap-2">
                <span className="text-xs font-medium text-[#64748B]">Saldo Kas Saat Ini</span>
                <span className="w-8 h-8 rounded-xl bg-[#F1F5F9] text-[#334155] flex items-center justify-center shrink-0">
                  <Wallet className="w-4 h-4" />
                </span>
              </div>
              <AnimatedNumber
                value={metrics.saldoKas}
                duration={0.8}
                className="block font-heading font-bold text-lg sm:text-2xl text-[#0F172A]"
              />
              <div className="mt-2.5">
                <span className="inline-block text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]/70 tabular-nums">
                  Utang Modal: {formatShortRupiah(metrics.sisaUtang)}
                </span>
              </div>
            </motion.div>

            <motion.div
              variants={item}
              whileHover={{ y: -3 }}
              className={`${cardCls} relative overflow-hidden p-4 sm:p-5 bg-gradient-to-br from-white via-white to-[#ECFDF5]/40 hover:shadow-[0_12px_28px_-12px_rgba(16,185,129,0.22)] transition-shadow`}
            >
              <div className="flex items-center justify-between mb-3 gap-2">
                <span className="text-xs font-medium text-[#64748B] inline-flex items-center gap-1.5">
                  <PulseDot color="emerald" size="xs" title="Stok aktif ready" />
                  Modal Stok Ready
                </span>
                <span className="w-8 h-8 rounded-xl bg-[#ECFDF5] text-[#047857] flex items-center justify-center shrink-0">
                  <Smartphone className="w-4 h-4" />
                </span>
              </div>
              <AnimatedNumber
                value={metrics.nilaiModalReady}
                duration={0.85}
                className="block font-heading font-bold text-lg sm:text-2xl text-[#0F172A]"
              />
              <div className="mt-2.5 text-xs text-[#64748B] tabular-nums">
                <span className="font-semibold text-[#047857]">{metrics.readyCount} Unit</span>{" "}
                • {metrics.readyIos} iOS, {metrics.readyAndroid} Android
              </div>
            </motion.div>

            <motion.div
              variants={item}
              whileHover={{ y: -3 }}
              className={`${cardCls} relative overflow-hidden p-4 sm:p-5 bg-gradient-to-br from-white via-white to-[#FEF3F2]/50 hover:shadow-[0_12px_28px_-12px_rgba(217,45,32,0.18)] transition-shadow`}
            >
              <div className="flex items-center justify-between mb-3 gap-2">
                <span className="text-xs font-medium text-[#64748B]">Total Omset</span>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#FEF3F2] text-[#D92D20] border border-[#FECACA]/70 tabular-nums">
                  Margin {metrics.marginPct}%
                </span>
              </div>
              <AnimatedNumber
                value={metrics.totalOmset}
                duration={0.9}
                className="block font-heading font-bold text-lg sm:text-2xl text-[#0F172A]"
              />
              <div className="mt-2.5 text-xs text-[#64748B]">
                <AnimatedNumber
                  value={metrics.soldCount}
                  duration={0.65}
                  format={(v) => `${Math.round(v)} Unit Terjual`}
                  className="font-medium"
                />
              </div>
            </motion.div>

            <motion.div
              variants={item}
              whileHover={{ y: -3 }}
              className={`${cardCls} relative overflow-hidden p-4 sm:p-5 bg-gradient-to-br from-white via-white to-[#ECFDF5]/60 hover:shadow-[0_12px_28px_-12px_rgba(16,185,129,0.22)] transition-shadow`}
            >
              <div className="flex items-center justify-between mb-3 gap-2">
                <span className="text-xs font-medium text-[#64748B]">Laba Bersih</span>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]/70">
                  Ops Normal
                </span>
              </div>
              <AnimatedNumber
                value={metrics.labaOperasionalNormal}
                duration={0.95}
                className="block font-heading font-bold text-lg sm:text-2xl text-[#10B981]"
              />
              {metrics.lostCount > 0 ? (
                <div className="mt-2.5 text-[11px] font-medium text-[#EF4444] tabular-nums">
                  Aktual: {formatRupiah(metrics.labaBersihAktual)} ({metrics.lostCount} Hilang)
                </div>
              ) : (
                <div className="mt-2.5 text-xs text-[#64748B]">Setelah biaya operasional</div>
              )}
            </motion.div>
          </motion.div>

          {/* 2 Grafik Utama */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className={`lg:col-span-2 ${cardCls} p-5`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                <div>
                  <h2 className="font-heading font-bold text-base text-[#0F172A]">
                    Peningkatan Penjualan Bulanan ({selectedYear})
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Ketuk / arahkan ke batang grafik untuk detail omset & laba
                  </p>
                </div>
                <div className="flex items-center gap-4 text-xs font-medium">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#D92D20]" />
                    Omset
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]" />
                    Laba Bersih
                  </span>
                </div>
              </div>

              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyChartData} margin={{ top: 5, right: 5, left: -15, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                    <XAxis
                      dataKey="bulan"
                      tick={{ fontSize: 11, fill: "#64748B" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={(v) => `${Math.round(Number(v) / 1_000_000)}jt`}
                      tick={{ fontSize: 11, fill: "#64748B" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      content={<GlassTooltip />}
                      cursor={{ fill: "rgba(217, 45, 32, 0.06)", radius: 8 }}
                    />
                    <Bar
                      dataKey="omset"
                      name="Omset"
                      fill="#D92D20"
                      radius={[6, 6, 0, 0]}
                      animationDuration={700}
                    />
                    <Bar
                      dataKey="laba"
                      name="Laba Bersih"
                      fill="#10B981"
                      radius={[6, 6, 0, 0]}
                      animationDuration={700}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className={`${cardCls} p-5 flex flex-col justify-between`}>
              <div>
                <div className="flex items-start justify-between gap-2 mb-4">
                  <div>
                    <h2 className="font-heading font-bold text-base text-[#0F172A]">
                      Performa Profit & ROI
                    </h2>
                    <p className="text-xs text-[#64748B]">Efisiensi modal unit terjual</p>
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

                <div className="space-y-4 mt-2">
                  {roiData.map((row, idx) => {
                    const barWidth = Math.min(100, Math.max(8, row.roi * 3));
                    const barColor =
                      idx === 0 ? "bg-[#10B981]" : idx === 1 ? "bg-[#D92D20]" : "bg-[#F59E0B]";
                    return (
                      <div key={`${roiView}-${row.name}`} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs gap-2">
                          <span className="font-semibold text-[#0F172A]">
                            {row.name}{" "}
                            <span className="text-[#64748B] font-normal">({row.count} unit)</span>
                          </span>
                          <span className="font-semibold text-[#0F172A] tabular-nums text-right">
                            {formatShortRupiah(row.laba)} • ROI {row.roi}%
                          </span>
                        </div>
                        <div className="h-2.5 w-full bg-[#F1F5F9] rounded-full overflow-hidden">
                          <motion.div
                            className={`h-full rounded-full origin-left ${barColor}`}
                            style={{ width: `${barWidth}%` }}
                            initial={{ scaleX: 0 }}
                            animate={{ scaleX: 1 }}
                            transition={{ duration: 0.5, delay: idx * 0.06, ease: [0.2, 0, 0, 1] }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-5 p-3 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] flex items-center gap-2 text-xs text-[#047857] font-medium">
                <TrendingUp className="w-4 h-4 shrink-0" />
                <span>
                  {bestRoi && bestRoi.count > 0
                    ? `Segmen tertinggi: ${bestRoi.name} (${bestRoi.roi}% ROI)`
                    : "Belum ada data penjualan"}
                </span>
              </div>
            </div>
          </div>

          {/* Ringkasan Posisi Kas & 10 Penjualan Terakhir */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
            <div className={`lg:col-span-2 ${cardCls} p-5 flex flex-col justify-between`}>
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-heading font-bold text-base text-[#0F172A]">
                    Ringkasan Posisi Kas
                  </h2>
                  <Link
                    href="/kas"
                    className="text-xs font-semibold text-[#D92D20] hover:underline flex items-center gap-1"
                  >
                    Buka Buku Kas
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="divide-y divide-[#F1F5F9] text-sm">
                  <div className="py-2.5 flex justify-between">
                    <span className="text-[#64748B]">Total Kas Masuk</span>
                    <span className="font-semibold text-[#10B981] tabular-nums">
                      {formatRupiah(metrics.totalMasukAll)}
                    </span>
                  </div>
                  <div className="py-2.5 flex justify-between">
                    <span className="text-[#64748B]">Total Kas Keluar</span>
                    <span className="font-semibold text-[#EF4444] tabular-nums">
                      - {formatRupiah(metrics.totalKeluarAll)}
                    </span>
                  </div>
                  <div className="py-2.5 flex justify-between">
                    <span className="font-semibold text-[#0F172A]">Saldo Kas Akhir</span>
                    <span className="font-bold text-[#0F172A] tabular-nums">
                      {formatRupiah(metrics.saldoKas)}
                    </span>
                  </div>
                  <div className="py-2.5 flex justify-between">
                    <span className="text-[#64748B]">Utang Modal Aktif</span>
                    <span className="font-semibold text-[#F59E0B] tabular-nums">
                      {formatRupiah(metrics.sisaUtang)}
                    </span>
                  </div>
                  <div className="py-2.5 flex justify-between">
                    <span className="text-[#64748B]">Total Prive (Pribadi)</span>
                    <span className="font-semibold text-[#475569] tabular-nums">
                      {formatRupiah(metrics.totalPrive)}
                    </span>
                  </div>
                </div>
              </div>

              {metrics.lostCount > 0 && (
                <div className="mt-4 p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] flex items-center justify-between text-xs text-[#B91C1C]">
                  <span className="flex items-center gap-1.5 font-medium">
                    <AlertCircle className="w-4 h-4" />
                    {metrics.lostCount} unit hilang/rusak tercatat
                  </span>
                  <span className="font-bold tabular-nums">
                    -{formatRupiah(metrics.kerugianLost)}
                  </span>
                </div>
              )}
            </div>

            <div className={`lg:col-span-3 ${cardCls} p-5`}>
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-heading font-bold text-base text-[#0F172A]">
                  Penjualan & Kejadian Terakhir
                </h2>
                <Link
                  href="/stok"
                  className="text-xs font-semibold text-[#D92D20] hover:underline flex items-center gap-1"
                >
                  Lihat Stok
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] text-[#64748B] text-xs">
                      <th className="pb-2.5 font-semibold">Unit HP</th>
                      <th className="pb-2.5 font-semibold hidden sm:table-cell">Tanggal</th>
                      <th className="pb-2.5 font-semibold text-right">Modal / Jual</th>
                      <th className="pb-2.5 font-semibold text-right">Laba / Rugi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {recentEvents.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-xs text-[#64748B]">
                          Belum ada riwayat penjualan atau kejadian.
                        </td>
                      </tr>
                    ) : (
                      recentEvents.map((u, i) => {
                        const modal = (u.buy_price || 0) + (u.repair_cost || 0);
                        const isLost = u.status === "LOST";
                        return (
                          <motion.tr
                            key={u.unit_code}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: i * 0.03, duration: 0.2 }}
                            className={`transition-colors ${
                              isLost ? "bg-[#FEF2F2]/40 hover:bg-[#FEF2F2]" : "hover:bg-[#F8FAFC]"
                            }`}
                          >
                            <td className="py-3 pr-2">
                              <div className="font-semibold text-[#0F172A]">{u.brand_model}</div>
                              <div className="text-[11px] text-[#64748B] flex items-center gap-1.5 mt-0.5">
                                <span>{u.unit_code}</span>
                                <span>•</span>
                                <span className="uppercase">{u.category}</span>
                                {isLost && (
                                  <span className="px-1.5 py-0.5 rounded bg-[#FEF2F2] text-[#EF4444] font-semibold">
                                    HILANG (LOST)
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-3 text-xs text-[#64748B] hidden sm:table-cell">
                              {formatTanggal(u.sell_date || u.buy_date)}
                            </td>
                            <td className="py-3 text-right tabular-nums text-xs">
                              {isLost ? (
                                <span className="text-[#64748B]">Modal {formatRupiah(modal)}</span>
                              ) : (
                                <span className="font-semibold text-[#0F172A]">
                                  {formatRupiah(u.final_sell_price)}
                                </span>
                              )}
                            </td>
                            <td
                              className={`py-3 text-right font-bold tabular-nums text-xs ${
                                isLost || (u.net_profit || 0) < 0 ? "text-[#EF4444]" : "text-[#10B981]"
                              }`}
                            >
                              {isLost ? `-${formatRupiah(modal)}` : `+${formatRupiah(u.net_profit)}`}
                            </td>
                          </motion.tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
    </PullToRefresh>
  );
}
