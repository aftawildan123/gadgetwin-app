"use client";

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Plus, Search, Download } from "lucide-react";
import { useGadgetWin } from "@/context/GadgetWinContext";
import {
  CATEGORY_LABELS,
  formatRupiah,
  formatTanggal,
} from "@/lib/formatters";
import { exportGadgetWinWorkbook } from "@/lib/excel-export";
import { haptic } from "@/lib/feedback";
import { AddCashFlowModal } from "@/components/Modals";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import { Segmented } from "@/components/ui/Segmented";
import {
  KpiSkeletonGrid,
  TableRowsSkeleton,
} from "@/components/ui/Skeleton";
import { PullToRefresh } from "@/components/PullToRefresh";

type KasFilter = "ALL" | "MASUK" | "KELUAR" | "UTANG_MODAL";
const tap = { scale: 0.96 };

export default function BukuKasPage() {
  const { units, cashFlows, dataLoading, addCashFlow, refreshData } = useGadgetWin();
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<KasFilter>("ALL");
  const [monthFilter, setMonthFilter] = useState<string>("ALL");
  const [showAddModal, setShowAddModal] = useState(false);

  const summary = useMemo(() => {
    const totalMasuk = cashFlows
      .filter((c) => c.type === "MASUK")
      .reduce((s, c) => s + c.amount, 0);
    const totalKeluar = cashFlows
      .filter((c) => c.type === "KELUAR")
      .reduce((s, c) => s + c.amount, 0);
    const utang = cashFlows
      .filter((c) => c.category === "UTANG_MODAL" && c.type === "MASUK")
      .reduce((s, c) => s + c.amount, 0);
    const bayarUtang = cashFlows
      .filter((c) => c.category === "BAYAR_UTANG" && c.type === "KELUAR")
      .reduce((s, c) => s + c.amount, 0);

    return {
      saldo: totalMasuk - totalKeluar,
      totalMasuk,
      totalKeluar,
      utangAktif: Math.max(0, utang - bayarUtang),
    };
  }, [cashFlows]);

  // Hitung saldo berjalan kronologis dari transaksi terlama ke terbaru
  const rowsWithRunningBalance = useMemo(() => {
    const chronological = [...cashFlows].sort((a, b) =>
      a.trx_code.localeCompare(b.trx_code)
    );
    let running = 0;
    const withBalance = chronological.map((c) => {
      running += c.type === "MASUK" ? c.amount : -c.amount;
      return { ...c, runningBalance: running };
    });

    const q = search.trim().toLowerCase();
    return withBalance.reverse().filter((c) => {
      if (filterType === "MASUK" && c.type !== "MASUK") return false;
      if (filterType === "KELUAR" && c.type !== "KELUAR") return false;
      if (filterType === "UTANG_MODAL" && c.category !== "UTANG_MODAL")
        return false;
      if (monthFilter !== "ALL" && !c.date.startsWith(monthFilter))
        return false;
      if (!q) return true;
      return (
        c.trx_code.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        (c.unit_code || "").toLowerCase().includes(q)
      );
    });
  }, [cashFlows, search, filterType, monthFilter]);

  const handleExport = async () => {
    try {
      await exportGadgetWinWorkbook(units, cashFlows);
      haptic();
      toast.success("Laporan Buku Kas berhasil diunduh", {
        description: "File .xlsx berisi 3 sheet: Dashboard, Stok & Penjualan, Buku Kas.",
      });
    } catch (err) {
      toast.error("Gagal export Excel", {
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  return (
    <PullToRefresh onRefresh={refreshData}>
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-heading font-bold text-2xl text-[#0F172A] tracking-tight">
            Buku Kas & Arus Keuangan
          </h1>
          <p className="text-sm text-[#64748B]">
            Rekap kas masuk, pembelian stok, biaya operasional, dan utang modal
          </p>
        </div>

        <div className="flex items-center gap-2">
          <motion.button
            whileTap={tap}
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#0F172A] cursor-pointer transition-colors"
          >
            <Download className="w-4 h-4 text-[#64748B]" />
            Export Excel
          </motion.button>
          <motion.button
            whileTap={tap}
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white text-xs font-semibold shadow-sm cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4" />
            Catat Transaksi Kas
          </motion.button>
        </div>
      </div>

      {/* 4 Summary Cards */}
      {dataLoading ? (
        <KpiSkeletonGrid count={4} />
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <motion.div
            whileHover={{ y: -2 }}
            className="bg-white border border-[#E2E8F0] rounded-2xl p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
          >
            <div className="text-xs font-medium text-[#64748B] mb-1">
              Saldo Kas Saat Ini
            </div>
            <AnimatedNumber
              value={summary.saldo}
              className="block font-heading font-bold text-lg sm:text-2xl text-[#0F172A]"
            />
            <div className="text-[11px] text-[#64748B] mt-1">
              Tunai + Rekening
            </div>
          </motion.div>

          <motion.div
            whileHover={{ y: -2 }}
            className="bg-white border border-[#E2E8F0] rounded-2xl p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
          >
            <div className="text-xs font-medium text-[#64748B] mb-1">
              Total Kas Masuk
            </div>
            <AnimatedNumber
              value={summary.totalMasuk}
              className="block font-heading font-bold text-lg sm:text-2xl text-[#10B981]"
            />
            <span className="inline-block mt-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#047857]">
              Penjualan & Modal
            </span>
          </motion.div>

          <motion.div
            whileHover={{ y: -2 }}
            className="bg-white border border-[#E2E8F0] rounded-2xl p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
          >
            <div className="text-xs font-medium text-[#64748B] mb-1">
              Total Kas Keluar
            </div>
            <AnimatedNumber
              value={summary.totalKeluar}
              className="block font-heading font-bold text-lg sm:text-2xl text-[#EF4444]"
            />
            <span className="inline-block mt-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#FEF2F2] text-[#B91C1C]">
              Beli HP & Operasional
            </span>
          </motion.div>

          <motion.div
            whileHover={{ y: -2 }}
            className="bg-white border border-[#E2E8F0] rounded-2xl p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
          >
            <div className="text-xs font-medium text-[#64748B] mb-1">
              Utang Modal Aktif
            </div>
            <AnimatedNumber
              value={summary.utangAktif}
              className="block font-heading font-bold text-lg sm:text-2xl text-[#F59E0B]"
            />
            <span className="inline-block mt-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#FFFBEB] text-[#B45309]">
              {summary.utangAktif > 0 ? "Belum Lunas" : "Lunas"}
            </span>
          </motion.div>
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-3.5 flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari keterangan, kode transaksi, atau kode unit (HP-027)..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#D92D20] focus:ring-2 focus:ring-[#D92D20]/10 transition"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs font-semibold bg-white"
          >
            <option value="ALL">Semua Bulan</option>
            <option value="2026-12">Desember 2026</option>
            <option value="2026-11">November 2026</option>
            <option value="2026-10">Oktober 2026</option>
          </select>

          <Segmented
            layoutId="kas-filter-pill"
            value={filterType}
            onChange={setFilterType}
            options={[
              { id: "ALL", label: "Semua" },
              { id: "MASUK", label: "Kas Masuk" },
              { id: "KELUAR", label: "Kas Keluar" },
              { id: "UTANG_MODAL", label: "Utang" },
            ]}
            buttonClassName="px-2.5 py-1 rounded-lg text-xs font-semibold"
          />
        </div>
      </div>

      {/* Tabel Mutasi */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B] text-xs">
              <tr>
                <th className="py-3 px-4 font-semibold">No / Tanggal</th>
                <th className="py-3 px-4 font-semibold">Kategori</th>
                <th className="py-3 px-4 font-semibold">Keterangan</th>
                <th className="py-3 px-4 font-semibold text-right">Nominal</th>
                <th className="py-3 px-4 font-semibold text-right">
                  Saldo Berjalan
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {dataLoading ? (
                <TableRowsSkeleton rows={8} cols={5} />
              ) : rowsWithRunningBalance.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-8 text-center text-xs text-[#64748B]"
                  >
                    Belum ada transaksi kas yang cocok.
                  </td>
                </tr>
              ) : (
                rowsWithRunningBalance.map((c) => {
                  const isMasuk = c.type === "MASUK";
                  return (
                    <tr
                      key={c.trx_code}
                      className="hover:bg-[#F8FAFC] transition-colors"
                    >
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-semibold text-[#0F172A] text-xs">
                          {c.trx_code}
                        </div>
                        <div className="text-[11px] text-[#64748B]">
                          {formatTanggal(c.date)}
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                            isMasuk
                              ? "bg-[#ECFDF5] text-[#047857]"
                              : c.category === "OPERASIONAL"
                              ? "bg-[#F1F5F9] text-[#475569]"
                              : "bg-[#FEF2F2] text-[#B91C1C]"
                          }`}
                        >
                          {CATEGORY_LABELS[c.category] || c.category}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs text-[#0F172A] font-medium">
                        {c.description}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-bold tabular-nums whitespace-nowrap text-xs ${
                          isMasuk ? "text-[#10B981]" : "text-[#EF4444]"
                        }`}
                      >
                        {isMasuk ? "+" : "-"} {formatRupiah(c.amount)}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-[#0F172A] tabular-nums whitespace-nowrap text-xs">
                        {formatRupiah(c.runningBalance)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showAddModal && (
        <AddCashFlowModal
          onClose={() => setShowAddModal(false)}
          onConfirm={addCashFlow}
        />
      )}
    </div>
    </PullToRefresh>
  );
}
