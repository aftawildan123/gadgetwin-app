"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  Search,
  LayoutGrid,
  Table as TableIcon,
  Download,
  Plus,
  Camera,
  Copy,
  Check,
  Edit3,
  AlertTriangle,
  Smartphone,
  ZoomIn,
} from "lucide-react";
import { useGadgetWin } from "@/context/GadgetWinContext";
import { DeviceCategory, PhoneUnit, UnitStatus } from "@/types";
import { formatRupiah, formatTanggal } from "@/lib/formatters";
import { buildCaption, buildSoldOutCaption } from "@/lib/captions";
import { exportGadgetWinWorkbook } from "@/lib/excel-export";
import { haptic } from "@/lib/feedback";
import { MarkLostModal, MarkSoldModal } from "@/components/Modals";
import { Segmented } from "@/components/ui/Segmented";
import { Lightbox } from "@/components/ui/Lightbox";
import {
  StockCardSkeletonGrid,
  TableRowsSkeleton,
} from "@/components/ui/Skeleton";
import { PullToRefresh } from "@/components/PullToRefresh";
import { SwipeableUnitCard } from "@/components/SwipeableUnitCard";
import { PulseDot } from "@/components/ui/PulseDot";

const tap = { scale: 0.96 };

export default function StokPage() {
  const {
    units,
    cashFlows,
    settings,
    dataLoading,
    updateUnit,
    markUnitSold,
    markUnitLost,
    refreshData,
  } = useGadgetWin();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | UnitStatus>("ALL");
  const [catFilter, setCatFilter] = useState<"ALL" | DeviceCategory>("ALL");
  const [viewMode, setViewMode] = useState<"card" | "table">("card");

  const [soldTarget, setSoldTarget] = useState<PhoneUnit | null>(null);
  const [lostTarget, setLostTarget] = useState<PhoneUnit | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<{
    images: string[];
    index: number;
  } | null>(null);
  const [openSwipeCode, setOpenSwipeCode] = useState<string | null>(null);

  // Tutup kartu swipe yang sedang terbuka jika daftar di-scroll
  useEffect(() => {
    if (!openSwipeCode) return;
    const handleScroll = () => setOpenSwipeCode(null);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [openSwipeCode]);

  const counts = useMemo(() => {
    return {
      ALL: units.length,
      READY: units.filter((u) => u.status === "READY").length,
      SOLD: units.filter((u) => u.status === "SOLD").length,
      LOST: units.filter((u) => u.status === "LOST").length,
    };
  }, [units]);

  const filteredUnits = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...units]
      .sort((a, b) => b.unit_code.localeCompare(a.unit_code))
      .filter((u) => {
        if (statusFilter !== "ALL" && u.status !== statusFilter) return false;
        if (catFilter !== "ALL" && u.category !== catFilter) return false;
        if (!q) return true;
        return (
          u.unit_code.toLowerCase().includes(q) ||
          u.brand_model.toLowerCase().includes(q) ||
          (u.imei || "").toLowerCase().includes(q) ||
          (u.condition_notes || "").toLowerCase().includes(q)
        );
      });
  }, [units, search, statusFilter, catFilter]);

  const handleExport = async () => {
    try {
      await exportGadgetWinWorkbook(units, cashFlows);
      haptic();
      toast.success("Laporan Excel berhasil diunduh", {
        description: "File .xlsx berisi 3 sheet: Dashboard, Stok & Penjualan, Buku Kas.",
      });
    } catch (err) {
      toast.error("Gagal export Excel", {
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const handleCopyFB = async (unit: PhoneUnit) => {
    try {
      const text = buildCaption(unit, "facebook", settings);
      await navigator.clipboard.writeText(text);
      setCopiedId(unit.unit_code);
      haptic();
      toast.success(`Caption FB ${unit.unit_code} disalin!`, {
        description: "Siap ditempel ke Facebook Marketplace (tanpa hashtag).",
      });
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      toast.error("Gagal menyalin caption FB.");
    }
  };

  const handleCopySoldOut = async (unit: PhoneUnit) => {
    try {
      const text = buildSoldOutCaption(unit, settings);
      await navigator.clipboard.writeText(text);
      haptic();
      toast.success(`Caption SOLD OUT ${unit.unit_code} disalin!`);
    } catch {
      toast.error("Gagal menyalin caption SOLD OUT.");
    }
  };

  const handleUploadIG = async (unit: PhoneUnit) => {
    const imagesToSend =
      unit.framed_image_url || unit.images.length > 0
        ? [
            ...(unit.framed_image_url ? [unit.framed_image_url] : []),
            ...unit.images,
          ]
        : ["https://placehold.co/1080x1080/D92D20/FFFFFF/png?text=GadgetWin"];

    setUploadingId(unit.unit_code);
    try {
      const res = await fetch("/api/instagram/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          unitCode: unit.unit_code,
          images: imagesToSend,
          caption: buildCaption(unit, "instagram", settings),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Gagal upload ke IG");
        return;
      }
      await updateUnit(unit.unit_code, {
        instagram_post_id: data.instagram_post_id,
        ig_permalink: data.ig_permalink,
      });
      haptic();
      toast.success(
        data.mode === "mock"
          ? `Mode Preview: ${unit.unit_code} ditandai Sudah di IG ✓`
          : `${unit.unit_code} berhasil tayang di Instagram!`
      );
    } catch (err) {
      toast.error("Gagal upload ke Instagram", {
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setUploadingId(null);
    }
  };

  const openUnitLightbox = (unit: PhoneUnit) => {
    const gallery = [
      ...(unit.framed_image_url ? [unit.framed_image_url] : []),
      ...(unit.images || []),
    ];
    if (gallery.length === 0) return;
    setLightbox({ images: gallery, index: 0 });
  };

  const firstReadyCode = useMemo(
    () => filteredUnits.find((u) => u.status === "READY")?.unit_code ?? null,
    [filteredUnits]
  );

  return (
    <PullToRefresh onRefresh={refreshData}>
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-heading font-bold text-2xl text-[#0F172A] tracking-tight">
            Manajemen Stok HP
          </h1>
          <p className="text-sm text-[#64748B]">
            Kelola unit ready, terjual, hilang/rusak, serta posting IG & FB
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
          <motion.div whileTap={tap}>
            <Link
              href="/tambah"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white text-xs font-semibold shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4" />
              Tambah Stok HP
            </Link>
          </motion.div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-3.5 space-y-3 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari tipe HP, kode ID (HP-027), catatan, atau IMEI..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#D92D20] focus:ring-2 focus:ring-[#D92D20]/10 transition"
            />
          </div>

          <Segmented
            layoutId="stok-view-pill"
            value={viewMode}
            onChange={setViewMode}
            options={[
              {
                id: "card",
                label: (
                  <>
                    <LayoutGrid className="w-3.5 h-3.5" />
                    Mode Kartu
                  </>
                ),
              },
              {
                id: "table",
                label: (
                  <>
                    <TableIcon className="w-3.5 h-3.5" />
                    Mode Tabel
                  </>
                ),
              },
            ]}
            className="bg-[#F1F5F9] p-1 rounded-xl self-start"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Tab Status dengan sliding pill */}
          <div className="overflow-x-auto max-w-full">
            <Segmented
              layoutId="stok-status-pill"
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { id: "ALL", label: `Semua (${counts.ALL})` },
                { id: "READY", label: `Ready (${counts.READY})` },
                { id: "SOLD", label: `Terjual (${counts.SOLD})` },
                { id: "LOST", label: `Hilang/Rusak (${counts.LOST})` },
              ]}
              className="bg-[#F1F5F9] p-1 rounded-xl w-max"
              pillClassName="bg-[#0F172A] rounded-lg shadow-sm"
              activeTextClassName="text-white"
              inactiveTextClassName="text-[#475569] hover:text-[#0F172A]"
            />
          </div>

          {/* Filter OS dengan sliding pill */}
          <Segmented
            layoutId="stok-os-pill"
            value={catFilter}
            onChange={setCatFilter}
            options={[
              { id: "ALL", label: "Semua" },
              { id: "ios", label: "iOS" },
              { id: "android", label: "Android" },
            ]}
            className="bg-white border border-[#E2E8F0] p-1 rounded-full"
            buttonClassName="px-3 py-1 rounded-full text-xs font-semibold"
            pillClassName="bg-[#D92D20] rounded-full shadow-sm"
            activeTextClassName="text-white"
            inactiveTextClassName="text-[#475569] hover:text-[#0F172A]"
          />
        </div>
      </div>

      {/* Content */}
      {dataLoading ? (
        viewMode === "card" ? (
          <StockCardSkeletonGrid count={6} />
        ) : (
          <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Kode ID</th>
                    <th className="py-3 px-4 font-semibold">Tgl Beli</th>
                    <th className="py-3 px-4 font-semibold">Merk / Tipe</th>
                    <th className="py-3 px-4 font-semibold">Harga Modal</th>
                    <th className="py-3 px-4 font-semibold text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  <TableRowsSkeleton rows={7} cols={5} />
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : filteredUnits.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-10 text-center">
          <Smartphone className="w-10 h-10 text-[#94A3B8] mx-auto mb-2" />
          <p className="text-sm font-semibold text-[#0F172A]">
            Tidak ada unit yang cocok
          </p>
          <p className="text-xs text-[#64748B] mt-1">
            Ubah kata kunci pencarian atau tambah stok unit baru.
          </p>
        </div>
      ) : viewMode === "card" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredUnits.map((unit, idx) => {
            const modalTotal = (unit.buy_price || 0) + (unit.repair_cost || 0);
            const coverImg = unit.framed_image_url || unit.images?.[0];
            const photoCount =
              (unit.framed_image_url ? 1 : 0) + (unit.images?.length || 0);
            const isReady = unit.status === "READY";
            const isSold = unit.status === "SOLD";
            const isLost = unit.status === "LOST";

            return (
              <SwipeableUnitCard
                key={unit.unit_code}
                unit={unit}
                showPeekHint={unit.unit_code === firstReadyCode}
                isOpen={openSwipeCode === unit.unit_code}
                onOpenChange={setOpenSwipeCode}
                onUploadIG={handleUploadIG}
                onMarkSold={setSoldTarget}
                onCopySoldOut={handleCopySoldOut}
              >
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.22,
                  delay: Math.min(idx * 0.03, 0.24),
                  ease: [0.2, 0, 0, 1],
                }}
                whileHover={{ y: -2 }}
                className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:shadow-[0_10px_24px_-12px_rgba(15,23,42,0.16)] transition-shadow flex flex-col justify-between h-full"
              >
                <div>
                  {/* Foto / Placeholder dengan hover zoom & klik lightbox */}
                  <div
                    onClick={() => openUnitLightbox(unit)}
                    className={`relative h-48 bg-[#F1F5F9] flex items-center justify-center overflow-hidden group ${
                      coverImg ? "cursor-zoom-in" : ""
                    }`}
                  >
                    {coverImg ? (
                      <>
                        <img
                          src={coverImg}
                          alt={unit.brand_model}
                          className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/15 transition-colors flex items-center justify-center">
                          <span className="opacity-0 group-hover:opacity-100 transition-opacity bg-white/90 backdrop-blur-sm text-[#0F172A] text-[11px] font-semibold px-2.5 py-1 rounded-full flex items-center gap-1 shadow-sm">
                            <ZoomIn className="w-3.5 h-3.5" />
                            Lihat Foto{photoCount > 1 ? ` (${photoCount})` : ""}
                          </span>
                        </div>
                      </>
                    ) : (
                      <div className="text-center px-4">
                        <Smartphone className="w-9 h-9 text-[#94A3B8] mx-auto mb-1" />
                        <span className="text-[11px] font-medium text-[#64748B]">
                          Belum ada foto (Hasil Import / Draft)
                        </span>
                      </div>
                    )}

                    {/* Badge Status */}
                    <span
                      className={`absolute top-3 left-3 text-[11px] font-bold px-2.5 py-1 rounded-full inline-flex items-center gap-1.5 shadow-sm ${
                        isReady
                          ? "bg-[#ECFDF5]/95 backdrop-blur-sm text-[#047857]"
                          : isSold
                          ? "bg-[#0F172A] text-white"
                          : "bg-[#FEF2F2] text-[#EF4444]"
                      }`}
                    >
                      {isReady && <PulseDot color="emerald" size="xs" />}
                      {isReady ? "READY" : isSold ? "SOLD OUT" : "HILANG (LOST)"}
                    </span>

                    {/* Badge OS */}
                    <span
                      className={`absolute top-3 right-3 text-[11px] font-bold px-2.5 py-1 rounded-full text-white ${
                        unit.category === "ios" ? "bg-[#18181B]" : "bg-[#16A34A]"
                      }`}
                    >
                      {unit.category === "ios" ? "iOS" : "Android"}
                    </span>

                    {photoCount > 1 && (
                      <span className="absolute bottom-2.5 right-2.5 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-sm text-white tabular-nums">
                        {photoCount} foto
                      </span>
                    )}
                  </div>

                  {/* Body */}
                  <div className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[11px] text-[#64748B] font-medium">
                          {unit.unit_code} • Beli {formatTanggal(unit.buy_date)}
                        </div>
                        <h3 className="font-heading font-bold text-base text-[#0F172A] leading-snug mt-0.5">
                          {unit.brand_model}
                        </h3>
                      </div>
                      <motion.div whileTap={{ scale: 0.9 }}>
                        <Link
                          href={`/tambah?edit=${unit.unit_code}`}
                          title="Edit / Lengkapi Data"
                          className="p-1.5 rounded-lg hover:bg-[#F1F5F9] text-[#64748B] block"
                        >
                          <Edit3 className="w-4 h-4" />
                        </Link>
                      </motion.div>
                    </div>

                    <div>
                      <div className="font-heading font-bold text-lg text-[#0F172A] tabular-nums">
                        {isSold
                          ? formatRupiah(unit.final_sell_price)
                          : isLost
                          ? `-${formatRupiah(modalTotal)}`
                          : unit.target_price
                          ? formatRupiah(unit.target_price)
                          : "Harga Jual Belum Diisi"}
                      </div>
                      <div className="text-xs text-[#64748B] tabular-nums">
                        Modal: {formatRupiah(unit.buy_price)} (+Servis{" "}
                        {formatRupiah(unit.repair_cost)})
                      </div>
                    </div>

                    {/* Badges info & IG */}
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {unit.condition_notes && (
                        <span className="text-[11px] px-2 py-0.5 rounded-md bg-[#F1F5F9] text-[#475569] line-clamp-1">
                          {unit.condition_notes}
                        </span>
                      )}

                      {isReady && (
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                            unit.instagram_post_id
                              ? "bg-[#ECFDF5] text-[#047857]"
                              : "bg-[#FFFBEB] text-[#B45309]"
                          }`}
                        >
                          {unit.instagram_post_id
                            ? "Sudah di IG ✓"
                            : "Belum Diposting"}
                        </span>
                      )}

                      {isSold && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#ECFDF5] text-[#047857] tabular-nums">
                          Laba +{formatRupiah(unit.net_profit)}
                        </span>
                      )}

                      {isLost && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#FEF2F2] text-[#B91C1C]">
                          {unit.loss_reason || "Unit Hilang/Rusak"}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Action Footer */}
                <div className="px-4 pb-4 pt-2 border-t border-[#F1F5F9]">
                  {isReady ? (
                    <div className="space-y-2">
                      <div className="grid grid-cols-3 gap-1.5">
                        <motion.button
                          whileTap={tap}
                          onClick={() => handleUploadIG(unit)}
                          disabled={uploadingId === unit.unit_code}
                          className="py-2 px-2 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer transition-colors"
                        >
                          <Camera className="w-3.5 h-3.5" />
                          {uploadingId === unit.unit_code ? "..." : "Upload IG"}
                        </motion.button>
                        <motion.button
                          whileTap={tap}
                          onClick={() => handleCopyFB(unit)}
                          className="py-2 px-2 rounded-xl border border-[#E2E8F0] hover:bg-[#F8FAFC] text-[#0F172A] text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer transition-colors"
                        >
                          {copiedId === unit.unit_code ? (
                            <Check className="w-3.5 h-3.5 text-[#10B981]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          Salin FB
                        </motion.button>
                        <motion.button
                          whileTap={tap}
                          onClick={() => setSoldTarget(unit)}
                          className="py-2 px-2 rounded-xl border border-[#10B981] text-[#047857] hover:bg-[#ECFDF5] text-[11px] font-semibold cursor-pointer transition-colors"
                        >
                          Terjual
                        </motion.button>
                      </div>
                      <motion.button
                        whileTap={tap}
                        onClick={() => setLostTarget(unit)}
                        className="w-full py-1.5 rounded-lg text-[11px] font-medium text-[#64748B] hover:text-[#EF4444] hover:bg-[#FEF2F2] flex items-center justify-center gap-1 transition-colors cursor-pointer"
                      >
                        <AlertTriangle className="w-3 h-3" />
                        Tandai Hilang / Rusak
                      </motion.button>
                    </div>
                  ) : isSold ? (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[#64748B]">
                        Laku {formatTanggal(unit.sell_date)} •{" "}
                        {unit.transaction_method || "COD"}
                      </span>
                      <motion.button
                        whileTap={tap}
                        onClick={() => handleCopySoldOut(unit)}
                        className="py-1.5 px-3 rounded-xl border border-[#E2E8F0] hover:bg-[#F8FAFC] text-[11px] font-semibold text-[#0F172A] cursor-pointer transition-colors"
                      >
                        Salin SOLD OUT
                      </motion.button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between text-[11px] text-[#EF4444] font-medium">
                      <span>Tercatat {formatTanggal(unit.sell_date)}</span>
                      <span>Masuk Rugi Aktual</span>
                    </div>
                  )}
                </div>
              </motion.div>
              </SwipeableUnitCard>
            );
          })}
        </div>
      ) : (
        /* Mode Tabel (Persis Excel Stok & Penjualan) */
        <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                <tr>
                  <th className="py-3 px-3 font-semibold">Kode ID</th>
                  <th className="py-3 px-3 font-semibold">Tgl Beli</th>
                  <th className="py-3 px-3 font-semibold">Merk / Tipe</th>
                  <th className="py-3 px-3 font-semibold">IMEI</th>
                  <th className="py-3 px-3 font-semibold">Catatan</th>
                  <th className="py-3 px-3 font-semibold text-right">
                    Harga Modal
                  </th>
                  <th className="py-3 px-3 font-semibold">Tgl Jual</th>
                  <th className="py-3 px-3 font-semibold text-right">
                    Harga Jual
                  </th>
                  <th className="py-3 px-3 font-semibold text-right">
                    Laba Bersih
                  </th>
                  <th className="py-3 px-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {filteredUnits.map((u) => {
                  const modal = (u.buy_price || 0) + (u.repair_cost || 0);
                  return (
                    <tr
                      key={u.unit_code}
                      className="hover:bg-[#F8FAFC] transition-colors"
                    >
                      <td className="py-3 px-3 font-semibold text-[#0F172A]">
                        <Link
                          href={`/tambah?edit=${u.unit_code}`}
                          className="hover:text-[#D92D20] hover:underline"
                        >
                          {u.unit_code}
                        </Link>
                      </td>
                      <td className="py-3 px-3 text-[#64748B] whitespace-nowrap">
                        {formatTanggal(u.buy_date)}
                      </td>
                      <td className="py-3 px-3 font-semibold text-[#0F172A]">
                        {u.brand_model}
                      </td>
                      <td className="py-3 px-3 text-[#64748B] tabular-nums">
                        {u.imei || "-"}
                      </td>
                      <td className="py-3 px-3 text-[#64748B] max-w-[200px] truncate">
                        {u.condition_notes || "-"}
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums">
                        {formatRupiah(modal)}
                      </td>
                      <td className="py-3 px-3 text-[#64748B] whitespace-nowrap">
                        {u.sell_date ? formatTanggal(u.sell_date) : "-"}
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums font-medium">
                        {u.final_sell_price
                          ? formatRupiah(u.final_sell_price)
                          : "-"}
                      </td>
                      <td
                        className={`py-3 px-3 text-right tabular-nums font-bold ${
                          u.status === "LOST"
                            ? "text-[#EF4444]"
                            : u.status === "SOLD"
                            ? "text-[#10B981]"
                            : "text-[#64748B]"
                        }`}
                      >
                        {u.status === "READY" ? "-" : formatRupiah(u.net_profit)}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            u.status === "READY"
                              ? "bg-[#ECFDF5] text-[#047857]"
                              : u.status === "SOLD"
                              ? "bg-[#0F172A] text-white"
                              : "bg-[#FEF2F2] text-[#EF4444]"
                          }`}
                        >
                          {u.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Lightbox Foto Layar Penuh */}
      <Lightbox
        images={lightbox?.images ?? []}
        index={lightbox?.index ?? null}
        onClose={() => setLightbox(null)}
      />

      {/* Modals */}
      {soldTarget && (
        <MarkSoldModal
          unit={soldTarget}
          settings={settings}
          onClose={() => setSoldTarget(null)}
          onConfirm={markUnitSold}
        />
      )}

      {lostTarget && (
        <MarkLostModal
          unit={lostTarget}
          onClose={() => setLostTarget(null)}
          onConfirm={markUnitLost}
        />
      )}
    </div>
    </PullToRefresh>
  );
}
