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
    const biayaOps = cashFlows
      .filter((c) => c.category === "OPERASIONAL" && c.type === "KELUAR")
      .reduce((s, c) => s + c.amount, 0);
    const asetOps = cashFlows
      .filter((c) => c.category === "ASET" && c.type === "KELUAR")
      .reduce((s, c) => s + c.amount, 0);
    const prive = cashFlows
      .filter((c) => c.category === "PRIVE" && c.type === "KELUAR")
      .reduce((s, c) => s + c.amount, 0);

    return {
      saldo: totalMasuk - totalKeluar,
      totalMasuk,
      totalKeluar,
      utang,
      bayarUtang,
      utangAktif: Math.max(0, utang - bayarUtang),
      biayaOps,
      asetOps,
      prive,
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
          <h1 className="font-heading font-bold text-2xl text-[var(--text-primary)] tracking-tight">
            Buku Kas & Arus Keuangan
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Rekap kas masuk, pembelian stok, biaya operasional, dan utang modal
          </p>
        </div>

        <div className="flex items-center gap-2">
          <motion.button
            whileTap={tap}
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer transition-colors"
          >
            <Download className="w-4 h-4 text-[var(--text-secondary)]" />
            Export Excel
          </motion.button>
          <motion.button
            whileTap={tap}
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-primary-text)] text-xs font-semibold shadow-sm cursor-pointer transition-colors"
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
            className="gw-card p-4 shadow-[0_1px_3px_rgba(0,0,0,0.04)]"
          >
            <div className="text-xs font-medium text-[var(--text-secondary)] mb-1">
              Saldo Kas Saat Ini
            </div>
            <AnimatedNumber
              value={summary.saldo}
              className="block font-heading font-bold text-lg sm:text-2xl text-[var(--text-primary)]"
            />
            <div className="text-[11px] text-[var(--text-secondary)] mt-1">
              Tunai + Rekening
            </div>
          </motion.div>

          <motion.div
            whileHover={{ y: -2 }}
            className="gw-card p-4 shadow-[0_1px_3px_rgba(0,0,0,0.04)]"
          >
            <div className="text-xs font-medium text-[var(--text-secondary)] mb-1">
              Total Kas Masuk
            </div>
            <AnimatedNumber
              value={summary.totalMasuk}
              className="block font-heading font-bold text-lg sm:text-2xl text-[var(--color-profit)]"
            />
            <span className="inline-block mt-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[var(--color-profit-bg)] text-[var(--color-profit)]">
              Penjualan & Modal
            </span>
          </motion.div>

          <motion.div
            whileHover={{ y: -2 }}
            className="gw-card p-4 shadow-[0_1px_3px_rgba(0,0,0,0.04)]"
          >
            <div className="text-xs font-medium text-[var(--text-secondary)] mb-1">
              Total Kas Keluar
            </div>
            <AnimatedNumber
              value={summary.totalKeluar}
              className="block font-heading font-bold text-lg sm:text-2xl text-[var(--color-loss)]"
            />
            <span className="inline-block mt-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[var(--color-loss-bg)] text-[var(--color-loss)]">
              Beli HP & Operasional
            </span>
          </motion.div>

          <motion.div
            whileHover={{ y: -2 }}
            className="gw-card p-4 shadow-[0_1px_3px_rgba(0,0,0,0.04)]"
          >
            <div className="text-xs font-medium text-[var(--text-secondary)] mb-1">
              Utang Modal Aktif
            </div>
            <AnimatedNumber
              value={summary.utangAktif}
              className="block font-heading font-bold text-lg sm:text-2xl text-[var(--color-debt)]"
            />
            <span className="inline-block mt-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[var(--color-debt-bg)] text-[var(--color-debt)]">
              {summary.utangAktif > 0 ? "Belum Lunas" : "Lunas"}
            </span>
          </motion.div>
        </div>
      )}

      {/* Breakdown Arus Non-Penjualan (Terpisah dari Beban Penjualan) */}
      {!dataLoading && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="gw-card px-4 py-3 flex items-center justify-between gap-2">
            <span className="text-[var(--text-secondary)]">Biaya Operasional</span>
            <span className="font-bold text-[var(--text-primary)] tabular-nums">
              {formatRupiah(summary.biayaOps)}
            </span>
          </div>
          <div className="gw-card px-4 py-3 flex items-center justify-between gap-2">
            <span className="text-[var(--text-secondary)]">Aset Operasional</span>
            <span className="font-bold text-[var(--text-primary)] tabular-nums">
              {formatRupiah(summary.asetOps)}
            </span>
          </div>
          <div className="gw-card px-4 py-3 flex items-center justify-between gap-2">
            <span className="text-[var(--text-secondary)]">Pembayaran Utang</span>
            <span className="font-bold text-[var(--text-primary)] tabular-nums">
              {formatRupiah(summary.bayarUtang)}
            </span>
          </div>
          <div className="gw-card px-4 py-3 flex items-center justify-between gap-2">
            <span className="text-[var(--text-secondary)]">Prive / Pribadi</span>
            <span className="font-bold text-[var(--text-primary)] tabular-nums">
              {formatRupiah(summary.prive)}
            </span>
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div className="gw-card p-3.5 flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari keterangan, kode transaksi, atau kode unit (HP-027)..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] text-sm focus:outline-none focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-primary)]/15 transition"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold bg-[var(--bg-card)] text-[var(--text-primary)]"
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
      <div className="gw-card overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-[var(--bg-subtle)] border-b border-[var(--border-subtle)] text-[var(--text-secondary)] text-xs">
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
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {dataLoading ? (
                <TableRowsSkeleton rows={8} cols={5} />
              ) : rowsWithRunningBalance.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-8 text-center text-xs text-[var(--text-secondary)]"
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
                      className="hover:bg-[var(--bg-subtle)]/60 transition-colors"
                    >
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-semibold text-[var(--text-primary)] text-xs">
                          {c.trx_code}
                        </div>
                        <div className="text-[11px] text-[var(--text-secondary)]">
                          {formatTanggal(c.date)}
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                            isMasuk
                              ? "bg-[var(--color-profit-bg)] text-[var(--color-profit)]"
                              : c.category === "OPERASIONAL"
                              ? "bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                              : "bg-[var(--color-loss-bg)] text-[var(--color-loss)]"
                          }`}
                        >
                          {CATEGORY_LABELS[c.category] || c.category}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs text-[var(--text-primary)] font-medium">
                        {c.description}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-bold tabular-nums whitespace-nowrap text-xs ${
                          isMasuk
                            ? "text-[var(--color-profit)]"
                            : "text-[var(--color-loss)]"
                        }`}
                      >
                        {isMasuk ? "+" : "-"} {formatRupiah(c.amount)}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-[var(--text-primary)] tabular-nums whitespace-nowrap text-xs">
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
