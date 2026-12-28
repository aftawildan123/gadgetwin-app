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
} from "lucide-react";
import {
  CashFlowCategory,
  CashFlowType,
  PhoneUnit,
  StoreSettings,
} from "@/types";
import { formatRupiah, todayISO } from "@/lib/formatters";
import { buildSoldOutCaption } from "@/lib/captions";
import { fireSaleConfetti, haptic } from "@/lib/feedback";
import { Sheet } from "@/components/ui/Sheet";
import { Segmented } from "@/components/ui/Segmented";
import { ProfitCard } from "@/components/ui/ProfitCard";

const inputCls =
  "w-full px-3 py-2.5 rounded-xl border border-[#E2E8F0] text-sm bg-white focus:outline-none focus:border-[#D92D20] focus:ring-2 focus:ring-[#D92D20]/10 transition";
const labelCls = "block text-xs font-semibold text-[#0F172A] mb-1";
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
    <div className="flex items-center justify-between px-5 py-3.5 sm:py-4 border-b border-[#F1F5F9]">
      <div className="flex items-center gap-2 min-w-0">
        {icon}
        <div className="min-w-0">
          <h3 className="font-heading font-bold text-base text-[#0F172A] truncate">
            {title}
          </h3>
          {subtitle && (
            <p className="text-xs text-[#64748B] truncate">{subtitle}</p>
          )}
        </div>
      </div>
      <motion.button
        whileTap={{ scale: 0.9 }}
        type="button"
        aria-label="Tutup"
        onClick={onClose}
        className="p-1.5 rounded-lg hover:bg-[#F1F5F9] text-[#64748B] cursor-pointer shrink-0"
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
        <div className="grid grid-cols-2 gap-1 p-1 bg-[#F1F5F9] rounded-xl text-[11px] font-semibold">
          <div
            className={`text-center py-1.5 rounded-lg transition-colors ${
              step === 1 ? "bg-white text-[#0F172A] shadow-sm" : "text-[#64748B]"
            }`}
          >
            1. Input Transaksi
          </div>
          <div
            className={`text-center py-1.5 rounded-lg transition-colors ${
              step === 2 ? "bg-white text-[#0F172A] shadow-sm" : "text-[#64748B]"
            }`}
          >
            2. Update SOLD OUT
          </div>
        </div>
      </div>

      {step === 1 ? (
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3 text-xs text-[#475569] flex justify-between">
            <span>Total Modal (Beli + Servis)</span>
            <span className="font-bold text-[#0F172A] tabular-nums">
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
              pillClassName="bg-[#D92D20] rounded-lg shadow-sm"
              activeTextClassName="text-white"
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
              className="flex-1 py-3 rounded-xl border border-[#E2E8F0] text-sm font-semibold text-[#475569] hover:bg-[#F8FAFC] cursor-pointer"
            >
              Batal
            </motion.button>
            <motion.button
              whileTap={tap}
              type="submit"
              disabled={saving || numericPrice <= 0}
              className="flex-1 py-3 rounded-xl bg-[#D92D20] hover:bg-[#B42318] disabled:opacity-50 text-white text-sm font-semibold cursor-pointer transition-colors"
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
          <div className="bg-[#ECFDF5] border border-[#A7F3D0] rounded-xl p-3 text-xs text-[#047857] font-medium">
            Status unit diubah ke SOLD dan pemasukan sebesar{" "}
            <strong className="tabular-nums">
              {formatRupiah(soldUnit?.final_sell_price)}
            </strong>{" "}
            otomatis dicatat di Buku Kas.
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F172A] mb-1.5">
              Caption Update SOLD OUT (Siap Tempel ke IG / FB)
            </label>
            <textarea
              readOnly
              rows={8}
              value={soldCaption}
              className="w-full p-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-xs text-[#0F172A] font-mono leading-relaxed"
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <motion.button
              whileTap={tap}
              onClick={handleCopy}
              className="flex-1 py-3 px-3 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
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
                className="flex-1 py-3 px-3 rounded-xl bg-[#FEF3F2] hover:bg-[#FEE4E2] text-[#B42318] text-sm font-semibold flex items-center justify-center gap-2"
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
        icon={<AlertTriangle className="w-5 h-5 text-[#EF4444] shrink-0" />}
        onClose={close}
      />

      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-3 text-xs text-[#B91C1C]">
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
            className="flex-1 py-3 rounded-xl border border-[#E2E8F0] text-sm font-semibold text-[#475569] cursor-pointer"
          >
            Batal
          </motion.button>
          <motion.button
            whileTap={tap}
            type="submit"
            disabled={saving}
            className="flex-1 py-3 rounded-xl bg-[#EF4444] hover:bg-red-600 text-white text-sm font-semibold cursor-pointer transition-colors"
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
          activeTextClassName={type === "KELUAR" ? "text-[#EF4444]" : "text-[#10B981]"}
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
            className="flex-1 py-3 rounded-xl border border-[#E2E8F0] text-sm font-semibold text-[#475569] cursor-pointer"
          >
            Batal
          </motion.button>
          <motion.button
            whileTap={tap}
            type="submit"
            disabled={saving}
            className="flex-1 py-3 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white text-sm font-semibold cursor-pointer transition-colors"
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
      <div className="p-5 text-center border-b border-[#F1F5F9]">
        <motion.div
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 420, damping: 18, delay: 0.08 }}
          className="w-12 h-12 rounded-2xl bg-[#ECFDF5] text-[#10B981] flex items-center justify-center mx-auto mb-3"
        >
          <Check className="w-6 h-6" />
        </motion.div>
        <h3 className="font-heading font-bold text-lg text-[#0F172A]">
          Stok Berhasil Disimpan!
        </h3>
        <p className="text-xs text-[#64748B] mt-1">
          {unit.unit_code} • {unit.brand_model}. Apakah ingin langsung upload ke
          Instagram / salin untuk Facebook sekarang, atau nanti saja?
        </p>
      </div>

      <div className="p-5 space-y-2.5">
        {statusMsg && (
          <div className="p-2.5 rounded-xl bg-[#FEF2F2] text-[#B91C1C] text-xs">
            {statusMsg}
          </div>
        )}

        <motion.button
          whileTap={tap}
          onClick={handleIG}
          disabled={uploading}
          className="w-full py-3 px-4 rounded-xl bg-[#D92D20] hover:bg-[#B42318] disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
        >
          <Camera className="w-4 h-4" />
          {uploading ? "Mengupload ke IG..." : "Upload ke IG Sekarang"}
        </motion.button>

        <motion.button
          whileTap={tap}
          onClick={() => onDownloadPhotos(igCaption)}
          className="w-full py-3 px-4 rounded-xl border border-[#E2E8F0] hover:bg-[#F8FAFC] text-[#0F172A] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
        >
          <Download className="w-4 h-4 text-[#D92D20]" />
          Unduh Semua Foto + Salin Caption IG
        </motion.button>

        <motion.button
          whileTap={tap}
          onClick={() => onDownloadPhotos(fbCaption)}
          className="w-full py-3 px-4 rounded-xl border border-[#E2E8F0] hover:bg-[#F8FAFC] text-[#0F172A] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
        >
          <Share2 className="w-4 h-4 text-[#475569]" />
          Salin Caption & Foto FB
        </motion.button>

        {framedDataUrl && (
          <div className="pt-1 text-center">
            <span className="text-[11px] text-[#64748B]">
              Cover bingkai 1080x1080px sudah siap diunduh
            </span>
          </div>
        )}

        <motion.button
          whileTap={tap}
          onClick={onLater}
          className="w-full py-2.5 px-4 rounded-xl text-[#64748B] hover:bg-[#F1F5F9] text-sm font-medium cursor-pointer"
        >
          Nanti Saja (Ke Daftar Stok)
        </motion.button>
      </div>
    </Sheet>
  );
}
