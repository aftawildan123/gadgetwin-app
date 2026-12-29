"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  X,
  Copy,
  Check,
  ExternalLink,
  AlertTriangle,
  Camera,
  Share2,
  Download,
  Trash2,
  Images,
  Loader2,
} from "lucide-react";
import {
  CashFlow,
  CashFlowCategory,
  CashFlowType,
  PhoneUnit,
  StoreSettings,
} from "@/types";
import { formatRupiah, todayISO } from "@/lib/formatters";
import { buildSoldOutCaption } from "@/lib/captions";
import { fireSaleConfetti, haptic } from "@/lib/feedback";
import { findRelatedCashFlows } from "@/lib/unit-relations";
import { Sheet } from "@/components/ui/Sheet";
import { Segmented } from "@/components/ui/Segmented";
import { ProfitCard } from "@/components/ui/ProfitCard";

const inputCls =
  "w-full px-3 py-2.5 rounded-xl border border-[var(--border-subtle)] text-sm bg-[var(--bg-card)] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-primary)]/15 transition";
const labelCls = "block text-xs font-semibold text-[var(--text-primary)] mb-1";
const tap = { scale: 0.96 };

function SheetHeader({
  title,
  subtitle,
  icon,
  onClose,
}: {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="flex items-center justify-between px-5 py-3.5 sm:py-4 border-b border-[var(--border-subtle)]">
      <div className="flex items-center gap-2 min-w-0">
        {icon}
        <div className="min-w-0">
          <h3 className="font-heading font-bold text-base text-[var(--text-primary)] truncate">
            {title}
          </h3>
          {subtitle && (
            <p className="text-xs text-[var(--text-secondary)] truncate">{subtitle}</p>
          )}
        </div>
      </div>
      <motion.button
        whileTap={{ scale: 0.9 }}
        type="button"
        aria-label="Tutup"
        onClick={onClose}
        className="p-1.5 rounded-lg hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)] cursor-pointer shrink-0"
      >
        <X className="w-5 h-5" />
      </motion.button>
    </div>
  );
}

/* =========================================================
   1. MODAL TANDAI TERJUAL (2 STEP)
========================================================= */
export function MarkSoldModal({
  unit,
  settings,
  onClose,
  onConfirm,
}: {
  unit: PhoneUnit;
  settings: StoreSettings;
  onClose: () => void;
  onConfirm: (params: {
    unit: PhoneUnit;
    finalSellPrice: number;
    sellDate: string;
    buyerChannel: string;
    transactionMethod: string;
  }) => Promise<PhoneUnit>;
}) {
  const [open, setOpen] = useState(true);
  const close = () => setOpen(false);

  const [step, setStep] = useState<1 | 2>(1);
  const [sellPrice, setSellPrice] = useState<string>(
    unit.target_price ? String(unit.target_price) : ""
  );
  const [sellDate, setSellDate] = useState<string>(todayISO());
  const [buyerChannel, setBuyerChannel] = useState("Instagram");
  const [method, setMethod] = useState<"COD" | "Kirim Ekspedisi">("COD");
  const [saving, setSaving] = useState(false);
  const [soldUnit, setSoldUnit] = useState<PhoneUnit | null>(null);
  const [copied, setCopied] = useState(false);

  const modalTotal = (unit.buy_price || 0) + (unit.repair_cost || 0);
  const numericPrice = parseInt(sellPrice.replace(/\D/g, ""), 10) || 0;
  const estProfit = numericPrice - modalTotal;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (numericPrice <= 0) {
      toast.error("Harga Deal Akhir wajib lebih dari 0.");
      return;
    }
    setSaving(true);
    try {
      const updated = await onConfirm({
        unit,
        finalSellPrice: numericPrice,
        sellDate,
        buyerChannel,
        transactionMethod: method,
      });
      setSoldUnit(updated);
      setStep(2);
      haptic();
      toast.success(`${unit.unit_code} terjual!`, {
        description: `Kas masuk ${formatRupiah(numericPrice)} otomatis dicatat di Buku Kas.`,
      });
      if ((updated.net_profit ?? 0) > 0) void fireSaleConfetti();
    } catch (err) {
      toast.error("Gagal menandai terjual", {
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSaving(false);
    }
  };

  const soldCaption = soldUnit ? buildSoldOutCaption(soldUnit, settings) : "";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(soldCaption);
      setCopied(true);
      haptic();
      toast.success("Caption SOLD OUT disalin!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Gagal menyalin caption.");
    }
  };

  return (
    <Sheet open={open} onClose={close} onExited={onClose}>
      <SheetHeader
        title={step === 1 ? "Tandai Unit Terjual" : "Unit Berhasil Terjual! 🎉"}
        subtitle={`${unit.unit_code} • ${unit.brand_model}`}
        onClose={close}
      />

      <div className="px-5 pt-4">
        <div className="grid grid-cols-2 gap-1 p-1 bg-[var(--bg-subtle)] rounded-xl text-[11px] font-semibold">
          <div
            className={`text-center py-1.5 rounded-lg transition-colors ${
              step === 1
                ? "bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm"
                : "text-[var(--text-secondary)]"
            }`}
          >
            1. Input Transaksi
          </div>
          <div
            className={`text-center py-1.5 rounded-lg transition-colors ${
              step === 2
                ? "bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm"
                : "text-[var(--text-secondary)]"
            }`}
          >
            2. Update SOLD OUT
          </div>
        </div>
      </div>

      {step === 1 ? (
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="bg-[var(--bg-subtle)] border border-[var(--border-subtle)] rounded-xl p-3 text-xs text-[var(--text-secondary)] flex justify-between">
            <span>Total Modal (Beli + Servis)</span>
            <span className="font-bold text-[var(--text-primary)] tabular-nums">
              {formatRupiah(modalTotal)}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Harga Deal Akhir *</label>
              <input
                type="number"
                inputMode="numeric"
                required
                min={1}
                value={sellPrice}
                onChange={(e) => setSellPrice(e.target.value)}
                placeholder="6700000"
                className={`${inputCls} tabular-nums`}
              />
            </div>
            <div>
              <label className={labelCls}>Tanggal Terjual *</label>
              <input
                type="date"
                required
                value={sellDate}
                onChange={(e) => setSellDate(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className={labelCls}>Platform Pembeli</label>
            <select
              value={buyerChannel}
              onChange={(e) => setBuyerChannel(e.target.value)}
              className={inputCls}
            >
              <option value="Instagram">Instagram</option>
              <option value="FB Marketplace">FB Marketplace</option>
              <option value="WhatsApp">WhatsApp</option>
              <option value="Shopee Rekber">Shopee Rekber</option>
              <option value="Offline / Teman">Offline / Teman</option>
            </select>
          </div>

          <div>
            <label className={labelCls}>Metode</label>
            <Segmented
              layoutId="sold-method-pill"
              fullWidth
              value={method}
              onChange={setMethod}
              options={[
                { id: "COD", label: "COD (Batu / Malang)" },
                { id: "Kirim Ekspedisi", label: "Kirim Ekspedisi" },
              ]}
              buttonClassName="px-3 py-2 rounded-lg text-xs font-semibold"
              pillClassName="bg-[var(--accent-primary)] rounded-lg shadow-sm"
              activeTextClassName="text-[var(--accent-primary-text)]"
            />
          </div>

          <ProfitCard
            label="Laba Bersih Akhir"
            profit={estProfit}
            modal={modalTotal}
            neutral={numericPrice <= 0}
          />

          <div className="flex gap-2 pt-1">
            <motion.button
              whileTap={tap}
              type="button"
              onClick={close}
              className="flex-1 py-3 rounded-xl border border-[var(--border-subtle)] text-sm font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              Batal
            </motion.button>
            <motion.button
              whileTap={tap}
              type="submit"
              disabled={saving || numericPrice <= 0}
              className="flex-1 py-3 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-50 text-[var(--accent-primary-text)] text-sm font-semibold cursor-pointer transition-colors"
            >
              {saving ? "Menyimpan..." : "Konfirmasi Terjual"}
            </motion.button>
          </div>
        </form>
      ) : (
        <motion.div
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
          className="p-5 space-y-4"
        >
          <div className="bg-[var(--color-profit-bg)] border border-[var(--color-profit-border)] rounded-xl p-3 text-xs text-[var(--color-profit)] font-medium">
            Status unit diubah ke SOLD dan pemasukan sebesar{" "}
            <strong className="tabular-nums">
              {formatRupiah(soldUnit?.final_sell_price)}
            </strong>{" "}
            otomatis dicatat di Buku Kas.
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
              Caption Update SOLD OUT (Siap Tempel ke IG / FB)
            </label>
            <textarea
              readOnly
              rows={8}
              value={soldCaption}
              className="w-full p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-xs text-[var(--text-primary)] font-mono leading-relaxed"
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <motion.button
              whileTap={tap}
              onClick={handleCopy}
              className="flex-1 py-3 px-3 rounded-xl bg-[var(--nav-active-bg)] text-[var(--nav-active-text)] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-opacity hover:opacity-90"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? "Tersalin!" : "Salin Caption SOLD OUT"}
            </motion.button>
            {soldUnit?.ig_permalink && (
              <motion.a
                whileTap={tap}
                href={soldUnit.ig_permalink}
                target="_blank"
                rel="noreferrer"
                className="flex-1 py-3 px-3 rounded-xl bg-[var(--accent-soft-bg)] text-[var(--accent-soft-text)] text-sm font-semibold flex items-center justify-center gap-2"
              >
                Buka Postingan IG
                <ExternalLink className="w-4 h-4" />
              </motion.a>
            )}
          </div>
        </motion.div>
      )}
    </Sheet>
  );
}

/* =========================================================
   2. MODAL TANDAI HILANG / RUSAK (LOST)
========================================================= */
export function MarkLostModal({
  unit,
  onClose,
  onConfirm,
}: {
  unit: PhoneUnit;
  onClose: () => void;
  onConfirm: (params: {
    unit: PhoneUnit;
    lossReason: string;
    lossDate: string;
  }) => Promise<void>;
}) {
  const [open, setOpen] = useState(true);
  const close = () => setOpen(false);
  const [reason, setReason] = useState("Dicuri");
  const [lossDate, setLossDate] = useState(todayISO());
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onConfirm({ unit, lossReason: reason, lossDate });
      haptic();
      toast.warning(`${unit.unit_code} ditandai Hilang/Rusak`, {
        description: `Alasan: ${reason}`,
      });
      close();
    } catch (err) {
      toast.error("Gagal menyimpan status LOST", {
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet open={open} onClose={close} onExited={onClose} maxWidthClassName="sm:max-w-md">
      <SheetHeader
        title="Tandai Hilang / Rusak"
        subtitle={`${unit.unit_code} • ${unit.brand_model}`}
        icon={<AlertTriangle className="w-5 h-5 text-[var(--color-loss)] shrink-0" />}
        onClose={close}
      />

      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        <div className="bg-[var(--color-loss-bg)] border border-[var(--color-loss-border)] rounded-xl p-3 text-xs text-[var(--color-loss)]">
          Unit <strong>{unit.unit_code}</strong> akan dicatat sebagai kerugian
          non-operasional (<strong>LOST</strong>) sebesar modal{" "}
          <strong className="tabular-nums">
            {formatRupiah((unit.buy_price || 0) + (unit.repair_cost || 0))}
          </strong>
          , tanpa merusak statistik margin penjualan normal.
        </div>

        <div>
          <label className={labelCls}>Alasan Kejadian *</label>
          <input
            type="text"
            required
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Misal: Dicuri, Rusak Total"
            className={inputCls}
          />
        </div>

        <div>
          <label className={labelCls}>Tanggal Kejadian *</label>
          <input
            type="date"
            required
            value={lossDate}
            onChange={(e) => setLossDate(e.target.value)}
            className={inputCls}
          />
        </div>

        <div className="flex gap-2">
          <motion.button
            whileTap={tap}
            type="button"
            onClick={close}
            className="flex-1 py-3 rounded-xl border border-[var(--border-subtle)] text-sm font-semibold text-[var(--text-secondary)] cursor-pointer"
          >
            Batal
          </motion.button>
          <motion.button
            whileTap={tap}
            type="submit"
            disabled={saving}
            className="flex-1 py-3 rounded-xl bg-[#B4232F] hover:bg-[#961B25] text-white text-sm font-semibold cursor-pointer transition-colors"
          >
            {saving ? "Menyimpan..." : "Simpan Status LOST"}
          </motion.button>
        </div>
      </form>
    </Sheet>
  );
}

/* =========================================================
   3. MODAL CATAT TRANSAKSI KAS NON-HP
========================================================= */
export function AddCashFlowModal({
  onClose,
  onConfirm,
}: {
  onClose: () => void;
  onConfirm: (params: {
    date: string;
    type: CashFlowType;
    category: CashFlowCategory;
    description: string;
    amount: number;
  }) => Promise<unknown>;
}) {
  const [open, setOpen] = useState(true);
  const close = () => setOpen(false);
  const [type, setType] = useState<CashFlowType>("KELUAR");
  const [category, setCategory] = useState<CashFlowCategory>("OPERASIONAL");
  const [date, setDate] = useState(todayISO());
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseInt(amount.replace(/\D/g, ""), 10) || 0;
    if (num <= 0 || !description.trim()) {
      toast.error("Nominal dan keterangan wajib diisi.");
      return;
    }
    setSaving(true);
    try {
      await onConfirm({
        date,
        type,
        category,
        description: description.trim(),
        amount: num,
      });
      haptic();
      toast.success("Transaksi kas tercatat", {
        description: `${type === "MASUK" ? "+" : "-"} ${formatRupiah(num)} • ${description.trim()}`,
      });
      close();
    } catch (err) {
      toast.error("Gagal mencatat transaksi kas", {
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet open={open} onClose={close} onExited={onClose} maxWidthClassName="sm:max-w-md">
      <SheetHeader title="Catat Transaksi Kas" onClose={close} />

      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        <Segmented
          layoutId="cash-type-pill"
          fullWidth
          value={type}
          onChange={(v) => {
            setType(v);
            setCategory(v === "KELUAR" ? "OPERASIONAL" : "TAMBAHAN_MODAL");
          }}
          options={[
            { id: "KELUAR", label: "Kas Keluar" },
            { id: "MASUK", label: "Kas Masuk" },
          ]}
          buttonClassName="py-2 rounded-lg text-xs font-semibold"
          activeTextClassName={
            type === "KELUAR"
              ? "text-[var(--color-loss)]"
              : "text-[var(--color-profit)]"
          }
        />

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Kategori</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as CashFlowCategory)}
              className={inputCls}
            >
              {type === "KELUAR" ? (
                <>
                  <option value="OPERASIONAL">Biaya Operasional</option>
                  <option value="BAYAR_UTANG">Bayar Utang Modal</option>
                  <option value="ASET">Pembelian Aset</option>
                  <option value="PRIVE">Prive / Pribadi</option>
                </>
              ) : (
                <>
                  <option value="TAMBAHAN_MODAL">Tambahan Modal</option>
                  <option value="UTANG_MODAL">Utang Modal</option>
                  <option value="MODAL_AWAL">Modal Awal</option>
                </>
              )}
            </select>
          </div>
          <div>
            <label className={labelCls}>Tanggal</label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={inputCls}
            />
          </div>
        </div>

        <div>
          <label className={labelCls}>Nominal (Rp) *</label>
          <input
            type="number"
            inputMode="numeric"
            required
            min={1}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="150000"
            className={`${inputCls} tabular-nums`}
          />
        </div>

        <div>
          <label className={labelCls}>Keterangan *</label>
          <input
            type="text"
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Misal: Biaya bensin COD Malang + packing"
            className={inputCls}
          />
        </div>

        <div className="flex gap-2">
          <motion.button
            whileTap={tap}
            type="button"
            onClick={close}
            className="flex-1 py-3 rounded-xl border border-[var(--border-subtle)] text-sm font-semibold text-[var(--text-secondary)] cursor-pointer"
          >
            Batal
          </motion.button>
          <motion.button
            whileTap={tap}
            type="submit"
            disabled={saving}
            className="flex-1 py-3 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-primary-text)] text-sm font-semibold cursor-pointer transition-colors"
          >
            {saving ? "Menyimpan..." : "Simpan Transaksi"}
          </motion.button>
        </div>
      </form>
    </Sheet>
  );
}

/* =========================================================
   4. MODAL KONFIRMASI UPLOAD IG / FB SETELAH SIMPAN STOK
========================================================= */
export function UploadConfirmModal({
  unit,
  igCaption,
  fbCaption,
  framedDataUrl,
  onUploadIG,
  onDownloadPhotos,
  onLater,
}: {
  unit: PhoneUnit;
  igCaption: string;
  fbCaption: string;
  framedDataUrl?: string;
  onUploadIG: () => Promise<void>;
  onDownloadPhotos: (captionToCopy: string) => Promise<void>;
  onLater: () => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleIG = async () => {
    setUploading(true);
    setStatusMsg(null);
    try {
      await onUploadIG();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal upload IG";
      setStatusMsg(msg);
      toast.error("Upload Instagram gagal", { description: msg });
    } finally {
      setUploading(false);
    }
  };

  return (
    <Sheet open onClose={onLater} maxWidthClassName="sm:max-w-md">
      <div className="p-5 text-center border-b border-[var(--border-subtle)]">
        <motion.div
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 420, damping: 18, delay: 0.08 }}
          className="w-12 h-12 rounded-2xl bg-[var(--color-profit-bg)] text-[var(--color-profit)] flex items-center justify-center mx-auto mb-3"
        >
          <Check className="w-6 h-6" />
        </motion.div>
        <h3 className="font-heading font-bold text-lg text-[var(--text-primary)]">
          Stok Berhasil Disimpan!
        </h3>
        <p className="text-xs text-[var(--text-secondary)] mt-1">
          {unit.unit_code} • {unit.brand_model}. Apakah ingin langsung upload ke
          Instagram / salin untuk Facebook sekarang, atau nanti saja?
        </p>
      </div>

      <div className="p-5 space-y-2.5">
        {statusMsg && (
          <div className="p-2.5 rounded-xl bg-[var(--color-loss-bg)] text-[var(--color-loss)] text-xs">
            {statusMsg}
          </div>
        )}

        <motion.button
          whileTap={tap}
          onClick={handleIG}
          disabled={uploading}
          className="w-full py-3 px-4 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-60 text-[var(--accent-primary-text)] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
        >
          <Camera className="w-4 h-4" />
          {uploading ? "Mengupload ke IG..." : "Upload ke IG Sekarang"}
        </motion.button>

        <motion.button
          whileTap={tap}
          onClick={() => onDownloadPhotos(igCaption)}
          className="w-full py-3 px-4 rounded-xl border border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)] text-[var(--text-primary)] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
        >
          <Download className="w-4 h-4 text-[var(--accent-soft-text)]" />
          Unduh Semua Foto + Salin Caption IG
        </motion.button>

        <motion.button
          whileTap={tap}
          onClick={() => onDownloadPhotos(fbCaption)}
          className="w-full py-3 px-4 rounded-xl border border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)] text-[var(--text-primary)] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
        >
          <Share2 className="w-4 h-4 text-[var(--text-secondary)]" />
          Salin Caption & Foto FB
        </motion.button>

        {framedDataUrl && (
          <div className="pt-1 text-center">
            <span className="text-[11px] text-[var(--text-secondary)]">
              Cover bingkai 1080x1080px sudah siap diunduh
            </span>
          </div>
        )}

        <motion.button
          whileTap={tap}
          onClick={onLater}
          className="w-full py-2.5 px-4 rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] text-sm font-medium cursor-pointer"
        >
          Nanti Saja (Ke Daftar Stok)
        </motion.button>
      </div>
    </Sheet>
  );
}

/* =========================================================
   5. MODAL KONFIRMASI HAPUS STOK (ATOMIK + PROTEKSI STATUS)
========================================================= */
export function DeleteUnitModal({
  unit,
  cashFlows,
  onClose,
  onConfirm,
  onDeleted,
}: {
  unit: PhoneUnit;
  cashFlows: CashFlow[];
  onClose: () => void;
  onConfirm: (params: {
    unit: PhoneUnit;
    cashFlowIdsToDelete: string[];
  }) => Promise<void>;
  onDeleted?: () => void;
}) {
  const [open, setOpen] = useState(true);
  const close = () => {
    if (deleting) return;
    setOpen(false);
  };

  const relatedFlows = React.useMemo(
    () => findRelatedCashFlows(unit.unit_code, cashFlows),
    [unit.unit_code, cashFlows]
  );

  const keluarFlows = React.useMemo(
    () => relatedFlows.filter((c) => c.type === "KELUAR"),
    [relatedFlows]
  );
  const masukFlows = React.useMemo(
    () => relatedFlows.filter((c) => c.type === "MASUK"),
    [relatedFlows]
  );

  const isReady = unit.status === "READY";
  const isSold = unit.status === "SOLD";
  const hasReadyAnomaly =
    isReady && (keluarFlows.length > 1 || masukFlows.length > 0);

  // Default tercentang untuk unit READY yang memiliki transaksi pembelian (KELUAR)
  const [deleteCash, setDeleteCash] = useState<boolean>(
    isReady && keluarFlows.length > 0
  );
  const [confirmCode, setConfirmCode] = useState("");
  const [deleting, setDeleting] = useState(false);

  const codeMatches =
    !isSold ||
    confirmCode.trim().toUpperCase() === unit.unit_code.trim().toUpperCase();

  // Tentukan daftar ID transaksi kas yang akan dihapus atomik bersama unit
  const selectedCashFlows = React.useMemo(() => {
    if (!deleteCash) return [];
    // Untuk READY normal (tanpa transaksi MASUK), hapus transaksi KELUAR pembelian;
    // jika ada transaksi terkait lainnya pada SOLD/LOST/anomali saat user mencentang, hapus seluruh relatedFlows.
    if (isReady && masukFlows.length === 0) {
      return keluarFlows;
    }
    return relatedFlows;
  }, [deleteCash, isReady, masukFlows.length, keluarFlows, relatedFlows]);

  const handleDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (deleting || !codeMatches) return;

    setDeleting(true);
    try {
      const cashIds = selectedCashFlows.map((c) => c.id || c.trx_code);
      await onConfirm({ unit, cashFlowIdsToDelete: cashIds });
      haptic();
      toast.success(`Unit ${unit.unit_code} berhasil dihapus`, {
        description:
          cashIds.length > 0
            ? `${cashIds.length} transaksi Buku Kas terkait ikut dibersihkan. Saldo Kas diperbarui.`
            : "Dokumen unit dihapus tanpa mengubah Buku Kas.",
      });
      setOpen(false);
      onDeleted?.();
    } catch (err) {
      toast.error("Gagal menghapus stok", {
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setDeleting(false);
    }
  };

  const modalTotal = (unit.buy_price || 0) + (unit.repair_cost || 0);

  return (
    <Sheet
      open={open}
      onClose={close}
      onExited={onClose}
      maxWidthClassName="sm:max-w-lg"
    >
      <SheetHeader
        title={`Hapus Stok ${unit.unit_code}`}
        subtitle={`${unit.brand_model} • Modal ${formatRupiah(modalTotal)}`}
        icon={<Trash2 className="w-5 h-5 text-[var(--color-loss)] shrink-0" />}
        onClose={close}
      />

      <form onSubmit={handleDelete} className="p-5 space-y-4">
        {/* Peringatan berdasarkan Status Unit */}
        {isSold ? (
          <div className="p-3.5 rounded-xl bg-[var(--color-loss-bg)] border border-[var(--color-loss-border)] text-xs text-[var(--color-loss)] space-y-1">
            <div className="font-bold flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              Unit Berstatus TERJUAL (Proteksi Ekstra)
            </div>
            <p className="leading-relaxed">
              Unit ini sudah memiliki riwayat penjualan
              {unit.final_sell_price
                ? ` (${formatRupiah(unit.final_sell_price)})`
                : ""}{" "}
              dan memengaruhi laporan omzet/laba. Menghapusnya bersifat permanen
              dan tidak dapat dibatalkan.
            </p>
          </div>
        ) : hasReadyAnomaly ? (
          <div className="p-3.5 rounded-xl bg-[var(--color-debt-bg)] border border-[var(--color-debt-border)] text-xs text-[var(--color-debt)] space-y-1">
            <div className="font-bold flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              Periksa Mutasi Kas Sebelum Menghapus
            </div>
            <p className="leading-relaxed">
              Ditemukan{" "}
              <strong>
                {keluarFlows.length} transaksi Keluar &amp; {masukFlows.length}{" "}
                transaksi Masuk
              </strong>{" "}
              untuk unit ini. Pastikan seluruh daftar di bawah memang ingin ikut
              dihapus.
            </p>
          </div>
        ) : (
          <div className="p-3 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
            Penghapusan ini bersifat permanen. Nomor urut kode unit (
            <strong className="text-[var(--text-primary)]">HP-xxx</strong>) dan
            transaksi lainnya tidak akan diubah.
          </div>
        )}

        {/* Daftar Transaksi Buku Kas Terkait */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[var(--text-primary)]">
              Transaksi Buku Kas Terkait ({relatedFlows.length})
            </span>
          </div>

          {relatedFlows.length === 0 ? (
            <div className="p-3 rounded-xl border border-dashed border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] text-center">
              Tidak ada transaksi Buku Kas yang terhubung dengan{" "}
              <strong>{unit.unit_code}</strong>.
            </div>
          ) : (
            <div className="max-h-44 overflow-y-auto space-y-1.5 pr-0.5">
              {relatedFlows.map((cf) => {
                const isMasuk = cf.type === "MASUK";
                return (
                  <div
                    key={cf.id || cf.trx_code}
                    className="p-2.5 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-[var(--text-primary)]">
                          {cf.trx_code}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                            isMasuk
                              ? "bg-[var(--color-profit-bg)] text-[var(--color-profit)]"
                              : "bg-[var(--color-loss-bg)] text-[var(--color-loss)]"
                          }`}
                        >
                          {isMasuk ? "Masuk" : "Keluar"}
                        </span>
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)] truncate mt-0.5">
                        {cf.description}
                      </div>
                    </div>
                    <span
                      className={`font-bold tabular-nums shrink-0 ${
                        isMasuk
                          ? "text-[var(--color-profit)]"
                          : "text-[var(--color-loss)]"
                      }`}
                    >
                      {isMasuk ? "+" : "-"} {formatRupiah(cf.amount)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Checkbox Sinkronisasi Buku Kas */}
        {relatedFlows.length > 0 && (
          <label className="flex items-start gap-2.5 p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60 text-xs text-[var(--text-primary)] cursor-pointer">
            <input
              type="checkbox"
              disabled={deleting}
              checked={deleteCash}
              onChange={(e) => setDeleteCash(e.target.checked)}
              className="w-4 h-4 mt-0.5 accent-[var(--accent-primary)] rounded shrink-0"
            />
            <span className="leading-relaxed">
              {isReady && masukFlows.length === 0 ? (
                <>
                  <strong>
                    Sekaligus hapus transaksi pembelian di Buku Kas
                  </strong>{" "}
                  agar Saldo Kas kembali akurat ({keluarFlows.length} transaksi)
                </>
              ) : (
                <>
                  <strong>
                    Ikut bersihkan seluruh {relatedFlows.length} transaksi Buku
                    Kas terkait
                  </strong>{" "}
                  (periksa daftar di atas agar saldo kas tetap sesuai)
                </>
              )}
            </span>
          </label>
        )}

        {/* Proteksi Ketik Ulang Kode ID untuk Unit SOLD */}
        {isSold && (
          <div>
            <label className={labelCls}>
              Ketik ulang kode unit{" "}
              <span className="text-[var(--color-loss)] font-bold">
                {unit.unit_code}
              </span>{" "}
              untuk konfirmasi *
            </label>
            <input
              type="text"
              disabled={deleting}
              value={confirmCode}
              onChange={(e) => setConfirmCode(e.target.value)}
              placeholder={unit.unit_code}
              autoComplete="off"
              className={inputCls}
            />
          </div>
        )}

        <div className="flex gap-2 pt-1">
          <motion.button
            whileTap={tap}
            type="button"
            disabled={deleting}
            onClick={close}
            className="flex-1 py-3 rounded-xl border border-[var(--border-subtle)] text-sm font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] disabled:opacity-50 cursor-pointer"
          >
            Batal
          </motion.button>
          <motion.button
            whileTap={tap}
            type="submit"
            disabled={deleting || !codeMatches}
            className="flex-1 py-3 rounded-xl bg-[#B4232F] hover:bg-[#961B25] disabled:opacity-45 text-white text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            {deleting ? "Menghapus..." : "Hapus Stok"}
          </motion.button>
        </div>
      </form>
    </Sheet>
  );
}

/* =========================================================
   6. MODAL KELOLA & HAPUS FOTO SATUAN DI /STOK (RAMAH IPAD)
========================================================= */
interface PhotoItem {
  key: string;
  kind: "framed" | "raw";
  rawIndex?: number;
  url: string;
  label: string;
}

export function ManagePhotosModal({
  unit,
  onClose,
  onUpdateUnit,
  onPreviewPhoto,
}: {
  unit: PhoneUnit;
  onClose: () => void;
  onUpdateUnit: (
    unitCode: string,
    updates: Partial<PhoneUnit>
  ) => Promise<void>;
  onPreviewPhoto?: (urls: string[], startIndex: number) => void;
}) {
  const [open, setOpen] = useState(true);
  const [confirmItem, setConfirmItem] = useState<PhotoItem | null>(null);
  const [deletingKey, setDeletingKey] = useState<string | null>(null);

  const close = () => {
    if (deletingKey) return;
    setOpen(false);
  };

  const photoItems = React.useMemo<PhotoItem[]>(() => {
    const list: PhotoItem[] = [];
    if (unit.framed_image_url) {
      list.push({
        key: `framed:${unit.framed_image_url}`,
        kind: "framed",
        url: unit.framed_image_url,
        label: "Cover Bingkai",
      });
    }
    (unit.images || []).forEach((url, idx) => {
      list.push({
        key: `raw:${idx}:${url}`,
        kind: "raw",
        rawIndex: idx,
        url,
        label: idx === 0 ? "Cover Utama" : `Foto ${idx + 1}`,
      });
    });
    return list;
  }, [unit.framed_image_url, unit.images]);

  const handleConfirmDelete = async () => {
    if (!confirmItem || deletingKey) return;
    setDeletingKey(confirmItem.key);
    try {
      if (confirmItem.kind === "framed") {
        await onUpdateUnit(unit.unit_code, { framed_image_url: "" });
      } else if (typeof confirmItem.rawIndex === "number") {
        const nextImages = (unit.images || []).filter(
          (_, i) => i !== confirmItem.rawIndex
        );
        const updates: Partial<PhoneUnit> = { images: nextImages };
        // Jika tidak ada foto tersisa, bersihkan cover bingkai juga agar tidak rusak/yatim
        if (nextImages.length === 0) {
          updates.framed_image_url = "";
        }
        await onUpdateUnit(unit.unit_code, updates);
      }
      haptic();
      toast.success(`Foto berhasil dihapus dari ${unit.unit_code}`);
      setConfirmItem(null);
    } catch (err) {
      toast.error("Gagal menghapus foto", {
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setDeletingKey(null);
    }
  };

  return (
    <Sheet
      open={open}
      onClose={close}
      onExited={onClose}
      maxWidthClassName="sm:max-w-xl"
    >
      <SheetHeader
        title={`Kelola Foto ${unit.unit_code}`}
        subtitle={`${unit.brand_model} • ${photoItems.length} foto tersimpan`}
        icon={
          <Images className="w-5 h-5 text-[var(--accent-soft-text)] shrink-0" />
        }
        onClose={close}
      />

      <div className="p-5 space-y-4">
        <p className="text-xs text-[var(--text-secondary)]">
          Menghapus foto hanya memperbarui galeri unit dan{" "}
          <strong className="text-[var(--text-primary)]">tidak mengubah</strong>{" "}
          Buku Kas, Saldo Kas, harga, atau status unit.
        </p>

        {/* Panel Konfirmasi Singkat Sebelum Hapus Foto Tersimpan */}
        {confirmItem && (
          <div className="p-3.5 rounded-xl bg-[var(--color-loss-bg)] border border-[var(--color-loss-border)] space-y-3">
            <div className="flex items-center gap-3">
              <img
                src={confirmItem.url}
                alt={confirmItem.label}
                className="w-12 h-12 rounded-lg object-cover border border-[var(--border-subtle)] shrink-0"
              />
              <div className="min-w-0 text-xs">
                <div className="font-bold text-[var(--color-loss)]">
                  Hapus foto ini dari unit {unit.unit_code}?
                </div>
                <div className="text-[var(--text-secondary)] mt-0.5">
                  {confirmItem.label} akan dilepas dari galeri Firestore.
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={Boolean(deletingKey)}
                onClick={() => setConfirmItem(null)}
                className="flex-1 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs font-semibold text-[var(--text-primary)] touch-manipulation cursor-pointer disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={Boolean(deletingKey)}
                onClick={handleConfirmDelete}
                className="flex-1 py-2.5 rounded-xl bg-[#B4232F] hover:bg-[#961B25] text-white text-xs font-semibold flex items-center justify-center gap-1.5 touch-manipulation cursor-pointer disabled:opacity-50"
              >
                {deletingKey ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Menghapus...
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    Ya, Hapus Foto
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Galeri Foto Unit */}
        {photoItems.length === 0 ? (
          <div className="py-10 px-4 rounded-2xl border border-dashed border-[var(--border-subtle)] text-center space-y-1.5">
            <Images className="w-8 h-8 text-[var(--text-secondary)] mx-auto" />
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              Tidak ada foto tersimpan
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              Tambahkan foto baru melalui halaman Edit unit jika diperlukan.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {photoItems.map((item, idx) => {
              const isBusy = deletingKey === item.key;
              return (
                <div
                  key={item.key}
                  onClick={() => {
                    if (isBusy) return;
                    onPreviewPhoto?.(
                      photoItems.map((p) => p.url),
                      idx
                    );
                  }}
                  className={`relative aspect-square rounded-xl overflow-hidden border bg-[var(--bg-subtle)] cursor-zoom-in ${
                    confirmItem?.key === item.key
                      ? "border-[#B4232F] ring-2 ring-[#B4232F]/30"
                      : "border-[var(--border-subtle)]"
                  }`}
                >
                  <img
                    src={item.url}
                    alt={item.label}
                    className={`w-full h-full object-cover transition-opacity ${
                      isBusy ? "opacity-40" : "opacity-100"
                    }`}
                  />

                  <span className="absolute bottom-1.5 left-1.5 right-1.5 text-[10px] font-bold px-2 py-0.5 rounded-md bg-black/70 text-white text-center truncate">
                    {item.label}
                  </span>

                  {/* Tombol Hapus Selalu Terlihat & Nyaman Sentuh untuk iPad */}
                  <button
                    type="button"
                    disabled={Boolean(deletingKey)}
                    aria-label={`Hapus ${item.label}`}
                    title={`Hapus ${item.label}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setConfirmItem(item);
                    }}
                    className="absolute top-1.5 right-1.5 z-20 w-10 h-10 rounded-full bg-black/75 active:bg-[#B4232F] hover:bg-[#B4232F] text-white shadow-md flex items-center justify-center touch-manipulation cursor-pointer transition-colors disabled:opacity-50"
                  >
                    {isBusy ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Trash2 className="w-4 h-4" />
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Sheet>
  );
}
