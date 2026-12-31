"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  Upload,
  Save,
  Copy,
  Check,
  Smartphone,
  Trash2,
  X,
  ImageOff,
} from "lucide-react";
import { useGadgetWin } from "@/context/GadgetWinContext";
import { DeviceCategory, PhoneUnit } from "@/types";
import {
  formatRupiah,
  generateNextCode,
  todayISO,
} from "@/lib/formatters";
import { buildCaption } from "@/lib/captions";
import { dataUrlToBlob, uploadToCloudinary } from "@/lib/cloudinary";
import { haptic } from "@/lib/feedback";
import { CanvasFrameGenerator } from "@/components/CanvasFrameGenerator";
import { DeleteUnitModal, UploadConfirmModal } from "@/components/Modals";
import { Segmented } from "@/components/ui/Segmented";
import { ProfitCard } from "@/components/ui/ProfitCard";
import { Lightbox } from "@/components/ui/Lightbox";

function TambahStokContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editCode = searchParams.get("edit");

  const { units, cashFlows, settings, getIdToken, addUnit, updateUnit, deleteUnit } =
    useGadgetWin();

  const existingUnit = useMemo(
    () => (editCode ? units.find((u) => u.unit_code === editCode) : undefined),
    [editCode, units]
  );

  const [mobileTab, setMobileTab] = useState<"form" | "preview">("form");
  const [captionTab, setCaptionTab] = useState<"instagram" | "facebook">(
    "instagram"
  );

  // Form fields
  const [category, setCategory] = useState<DeviceCategory>("ios");
  const [buyDate, setBuyDate] = useState(todayISO());
  const [brandModel, setBrandModel] = useState("");
  const [imei, setImei] = useState("");
  const [color, setColor] = useState("");
  const [storage, setStorage] = useState("");
  const [completeness, setCompleteness] = useState("Fullset (Dus + Kabel Ori)");
  const [buyPrice, setBuyPrice] = useState("");
  const [repairCost, setRepairCost] = useState("0");
  const [targetPrice, setTargetPrice] = useState("");
  const [conditionNotes, setConditionNotes] = useState("");
  const [recordCashOut, setRecordCashOut] = useState(true);

  // Specs iOS
  const [iosSignal, setIosSignal] = useState("Beacukai (Terdaftar IMEI)");
  const [iosBh, setIosBh] = useState("");
  const [ios3u, setIos3u] = useState("Hijau semua");
  const [iosFaceId, setIosFaceId] = useState("Normal");
  const [iosTrueTone, setIosTrueTone] = useState("On");

  // Specs Android
  const [andRam, setAndRam] = useState("8GB");
  const [andWarranty, setAndWarranty] = useState("Resmi SEIN");
  const [andScreen, setAndScreen] = useState("Mulus No Shadow");
  const [andFp, setAndFp] = useState("Normal");
  const [andBattery, setAndBattery] = useState("Awet Normal");

  // Photos
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [images, setImages] = useState<string[]>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [framedDataUrl, setFramedDataUrl] = useState<string>("");

  const [saving, setSaving] = useState(false);
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [savedUnitModal, setSavedUnitModal] = useState<PhoneUnit | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  // Load existing unit jika mode edit
  useEffect(() => {
    if (!existingUnit) return;
    setCategory(existingUnit.category);
    setBuyDate(existingUnit.buy_date);
    setBrandModel(existingUnit.brand_model);
    setImei(existingUnit.imei || "");
    setColor(existingUnit.color || "");
    setStorage(existingUnit.storage || "");
    setCompleteness(existingUnit.completeness || "");
    setBuyPrice(String(existingUnit.buy_price || ""));
    setRepairCost(String(existingUnit.repair_cost || 0));
    setTargetPrice(
      existingUnit.target_price ? String(existingUnit.target_price) : ""
    );
    setConditionNotes(existingUnit.condition_notes || "");
    setImages(existingUnit.images || []);
    if (existingUnit.specs_ios) {
      setIosSignal(existingUnit.specs_ios.signal_status);
      setIosBh(existingUnit.specs_ios.battery_health);
      setIos3u(existingUnit.specs_ios.three_u_tools);
      setIosFaceId(existingUnit.specs_ios.face_id);
      setIosTrueTone(existingUnit.specs_ios.true_tone);
    }
    if (existingUnit.specs_android) {
      setAndRam(existingUnit.specs_android.ram);
      setAndWarranty(existingUnit.specs_android.warranty);
      setAndScreen(existingUnit.specs_android.screen_condition);
      setAndFp(existingUnit.specs_android.fingerprint_nfc);
      setAndBattery(existingUnit.specs_android.battery_condition);
    }
  }, [existingUnit]);

  const nextCode = useMemo(
    () =>
      existingUnit
        ? existingUnit.unit_code
        : generateNextCode(
            units.map((u) => u.unit_code),
            "HP"
          ),
    [existingUnit, units]
  );

  const numBuy = parseInt(buyPrice.replace(/\D/g, ""), 10) || 0;
  const numRepair = parseInt(repairCost.replace(/\D/g, ""), 10) || 0;
  const numTarget = parseInt(targetPrice.replace(/\D/g, ""), 10) || 0;
  const totalModal = numBuy + numRepair;
  const estProfit = numTarget > 0 ? numTarget - totalModal : 0;

  const draftUnit: Partial<PhoneUnit> = {
    unit_code: nextCode,
    brand_model: brandModel,
    category,
    color,
    storage,
    completeness,
    condition_notes: conditionNotes,
    target_price: numTarget,
    specs_ios:
      category === "ios"
        ? {
            signal_status: iosSignal,
            battery_health: iosBh,
            three_u_tools: ios3u,
            face_id: iosFaceId,
            true_tone: iosTrueTone,
          }
        : undefined,
    specs_android:
      category === "android"
        ? {
            ram: andRam,
            warranty: andWarranty,
            screen_condition: andScreen,
            fingerprint_nfc: andFp,
            battery_condition: andBattery,
          }
        : undefined,
  };

  const igCaption = buildCaption(draftUnit, "instagram", settings);
  const fbCaption = buildCaption(draftUnit, "facebook", settings);
  const activeCaption = captionTab === "instagram" ? igCaption : fbCaption;

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadingPhoto(true);
    setUploadError(null);
    try {
      const uploaded: string[] = [];
      for (const file of Array.from(files).slice(0, 10 - images.length)) {
        const url = await uploadToCloudinary(file, file.name);
        uploaded.push(url);
      }
      setImages((prev) => [...prev, ...uploaded]);
      haptic();
      toast.success(`${uploaded.length} foto berhasil diupload ke Cloudinary!`);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Gagal mengupload foto ke Cloudinary.";
      setUploadError(msg);
      toast.error("Gagal upload foto", { description: msg });
    } finally {
      setUploadingPhoto(false);
      e.target.value = "";
    }
  };

  const handleRemovePhoto = (idx: number) => {
    const removedUrl = images[idx];
    if (removedUrl && removedUrl.startsWith("blob:")) {
      try {
        URL.revokeObjectURL(removedUrl);
      } catch {
        /* abaikan */
      }
    }

    const nextImages = images.filter((_, i) => i !== idx);
    setImages(nextImages);

    if (nextImages.length === 0) {
      setFramedDataUrl("");
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    setLightboxIdx((prev) => {
      if (prev === null) return null;
      if (nextImages.length === 0) return null;
      if (prev === idx) return null;
      if (prev > idx) return prev - 1;
      return Math.min(prev, nextImages.length - 1);
    });

    haptic();
    toast.success(
      idx === 0 && nextImages.length > 0
        ? "Cover utama dihapus. Foto berikutnya otomatis jadi Cover Utama."
        : "Foto dihapus dari daftar."
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!brandModel.trim()) return;
    setSaving(true);
    setUploadError(null);
    try {
      let framedCloudUrl = "";
      if (images.length > 0) {
        if (framedDataUrl && framedDataUrl.startsWith("data:image/")) {
          const blob = dataUrlToBlob(framedDataUrl);
          framedCloudUrl = await uploadToCloudinary(blob, `${nextCode}-cover.jpg`);
        } else if (existingUnit?.framed_image_url) {
          framedCloudUrl = existingUnit.framed_image_url;
        }
      }

      const payload: Omit<PhoneUnit, "id" | "unit_code" | "created_at"> = {
        brand_model: brandModel.trim(),
        category,
        imei: imei.trim(),
        color: color.trim(),
        storage: storage.trim(),
        completeness: completeness.trim(),
        condition_notes: conditionNotes.trim(),
        buy_date: buyDate,
        buy_price: numBuy,
        repair_cost: numRepair,
        ...(numTarget > 0 ? { target_price: numTarget } : {}),
        status: existingUnit ? existingUnit.status : "READY",
        images,
        framed_image_url: framedCloudUrl,
        ...(category === "ios"
          ? {
              specs_ios: {
                signal_status: iosSignal,
                battery_health: iosBh,
                three_u_tools: ios3u,
                face_id: iosFaceId,
                true_tone: iosTrueTone,
              },
            }
          : {
              specs_android: {
                ram: andRam,
                warranty: andWarranty,
                screen_condition: andScreen,
                fingerprint_nfc: andFp,
                battery_condition: andBattery,
              },
            }),
      };

      if (existingUnit) {
        await updateUnit(existingUnit.unit_code, payload);
        setSavedUnitModal({ ...existingUnit, ...payload });
        haptic();
        toast.success(`Perubahan ${existingUnit.unit_code} disimpan!`);
      } else {
        const created = await addUnit(payload, recordCashOut);
        setSavedUnitModal(created);
        haptic();
        toast.success(`Stok ${created.unit_code} berhasil disimpan!`, {
          description: recordCashOut
            ? `Pengeluaran ${formatRupiah(totalModal)} otomatis dicatat di Buku Kas.`
            : undefined,
        });
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Gagal menyimpan unit ke Firestore / Cloudinary.";
      setUploadError(msg);
      toast.error("Gagal menyimpan stok", { description: msg });
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadAndCopy = async (captionToCopy: string) => {
    try {
      await navigator.clipboard.writeText(captionToCopy);
      haptic();
      toast.success("Caption disalin & foto diunduh!");
    } catch {
      toast.error("Gagal menyalin caption.");
    }

    // Unduh cover berbingkai (1080x1080)
    if (framedDataUrl) {
      const a = document.createElement("a");
      a.href = framedDataUrl;
      a.download = `${nextCode}-cover-gadgetwin.jpg`;
      a.click();
    }

    // Unduh foto tambahan
    images.forEach((url, idx) => {
      const a = document.createElement("a");
      a.href = url;
      a.download = `${nextCode}-foto-${idx + 1}.jpg`;
      a.target = "_blank";
      a.click();
    });

    router.push("/stok");
  };

  const handleUploadIGNow = async () => {
    if (!savedUnitModal) return;
    const coverUrl = savedUnitModal.framed_image_url;
    const idToken = await getIdToken();
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (idToken) {
      headers.Authorization = `Bearer ${idToken}`;
    }
    const res = await fetch("/api/instagram/publish", {
      method: "POST",
      headers,
      body: JSON.stringify({
        unitCode: savedUnitModal.unit_code,
        images: [
          ...(coverUrl ? [coverUrl] : []),
          ...images,
        ],
        caption: igCaption,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Gagal upload IG");

    await updateUnit(savedUnitModal.unit_code, {
      instagram_post_id: data.instagram_post_id,
      ig_permalink: data.ig_permalink,
    });
    router.push("/stok");
  };

  const conditionSummary =
    category === "ios"
      ? [iosSignal.split(" ")[0], iosBh ? `BH ${iosBh}` : ""].filter(Boolean).join(" ")
      : [andWarranty, andRam].filter(Boolean).join(" ");

  const fieldCls =
    "w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] text-sm focus:outline-none focus:border-[var(--accent-primary)] transition";
  const lblCls = "block text-xs font-semibold text-[var(--text-primary)] mb-1";

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-heading font-bold text-2xl text-[var(--text-primary)] tracking-tight">
            {existingUnit
              ? `Edit Stok ${existingUnit.unit_code}`
              : "Tambah Stok & Auto-Post Studio"}
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Input modal unit, catat Buku Kas otomatis, sekaligus buat bingkai
            cover 1:1 & caption IG/FB
          </p>
        </div>

        {existingUnit && (
          <motion.button
            whileTap={{ scale: 0.96 }}
            type="button"
            onClick={() => setShowDeleteModal(true)}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--color-loss-border)] bg-[var(--color-loss-bg)] text-[var(--color-loss)] hover:opacity-90 text-xs font-semibold cursor-pointer self-start sm:self-auto transition-opacity"
          >
            <Trash2 className="w-4 h-4" />
            Hapus Unit
          </motion.button>
        )}
      </div>

      {/* Mobile Tab Switcher */}
      <div className="lg:hidden">
        <Segmented
          layoutId="tambah-mobile-tab"
          fullWidth
          value={mobileTab}
          onChange={setMobileTab}
          options={[
            { id: "form", label: "Isi Data" },
            { id: "preview", label: "Preview Post" },
          ]}
          buttonClassName="py-2 rounded-lg text-xs font-semibold"
        />
      </div>

      <form
        onSubmit={handleSave}
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      >
        {/* Kolom Kiri: Form */}
        <div
          className={`lg:col-span-7 space-y-5 ${
            mobileTab === "form" ? "block" : "hidden lg:block"
          }`}
        >
          {/* Kategori Perangkat */}
          <div className="gw-card p-4 sm:p-5 space-y-3">
            <label className="block text-xs font-semibold text-[var(--text-primary)]">
              Kategori Perangkat
            </label>
            <Segmented
              layoutId="tambah-category-pill"
              fullWidth
              value={category}
              onChange={setCategory}
              options={[
                {
                  id: "ios",
                  label: (
                    <>
                      <Smartphone className="w-4 h-4" />
                      iOS / iPhone
                    </>
                  ),
                },
                {
                  id: "android",
                  label: (
                    <>
                      <Smartphone className="w-4 h-4" />
                      Android
                    </>
                  ),
                },
              ]}
              className="bg-[var(--bg-subtle)] p-1 rounded-xl border border-[var(--border-subtle)]"
              buttonClassName="py-2.5 px-4 rounded-xl text-xs font-semibold"
              pillClassName={
                category === "ios"
                  ? "bg-[var(--nav-active-bg)] rounded-lg shadow-sm"
                  : "bg-[#16A34A] rounded-lg shadow-sm"
              }
              activeTextClassName={
                category === "ios" ? "text-[var(--nav-active-text)]" : "text-white"
              }
              inactiveTextClassName="text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            />
          </div>

          {/* Upload Foto */}
          <div className="gw-card p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--text-primary)]">
                Upload Foto Unit (Slot 1 = Cover Utama)
              </span>
              <span className="text-[11px] text-[var(--text-secondary)]">
                {images.length}/10 foto
              </span>
            </div>

            <label className="border-2 border-dashed border-[var(--border-strong)] hover:border-[var(--accent-primary)] rounded-2xl p-5 flex flex-col items-center justify-center text-center cursor-pointer transition bg-[var(--bg-page)]">
              <Upload className="w-6 h-6 text-[var(--accent-soft-text)] mb-1.5" />
              <span className="text-xs font-semibold text-[var(--text-primary)]">
                {uploadingPhoto
                  ? "Mengupload foto..."
                  : "Klik untuk pilih foto dari galeri / kamera"}
              </span>
              <span className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                Foto pertama otomatis masuk Bingkai GadgetWin 1080x1080px
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handlePhotoUpload}
                className="hidden"
              />
            </label>

            {uploadError && (
              <div className="p-3 rounded-xl bg-[var(--color-loss-bg)] border border-[var(--color-loss-border)] text-xs font-medium text-[var(--color-loss)]">
                Error Upload Cloudinary: {uploadError}
              </div>
            )}

            {images.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-subtle)]/40 px-4 py-5 text-center flex flex-col items-center gap-1.5">
                <ImageOff className="w-5 h-5 text-[var(--text-secondary)]" />
                <p className="text-xs font-medium text-[var(--text-secondary)]">
                  Belum ada foto terpilih. Ketuk area di atas untuk memilih foto dari galeri iPad/HP.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 pt-1">
                {images.map((url, idx) => (
                  <div
                    key={`${url}-${idx}`}
                    onClick={() => setLightboxIdx(idx)}
                    className="relative aspect-square rounded-xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-subtle)] cursor-zoom-in"
                  >
                    <img
                      src={url}
                      alt={`Foto ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    {idx === 0 && (
                      <span className="absolute bottom-1.5 left-1.5 right-1.5 text-[10px] font-bold bg-[var(--accent-primary)] text-[var(--accent-primary-text)] text-center py-0.5 rounded-md shadow-sm">
                        Cover Utama
                      </span>
                    )}
                    <button
                      type="button"
                      aria-label={`Hapus foto ${idx + 1}`}
                      title={`Hapus foto ${idx + 1}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemovePhoto(idx);
                      }}
                      className="absolute top-1.5 right-1.5 z-20 w-10 h-10 rounded-full bg-black/75 active:bg-[#B4232F] hover:bg-[#B4232F] text-white shadow-md flex items-center justify-center touch-manipulation cursor-pointer transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Informasi Umum & Keuangan */}
          <div className="gw-card p-4 sm:p-5 space-y-4">
            <h2 className="font-heading font-bold text-sm text-[var(--text-primary)]">
              Informasi Umum & Keuangan
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className={lblCls}>Kode ID</label>
                <input
                  type="text"
                  readOnly
                  value={nextCode}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-sm font-semibold text-[var(--text-secondary)]"
                />
              </div>
              <div>
                <label className={lblCls}>Tanggal Beli *</label>
                <input
                  type="date"
                  required
                  value={buyDate}
                  onChange={(e) => setBuyDate(e.target.value)}
                  className={fieldCls}
                />
              </div>
              <div>
                <label className={lblCls}>IMEI / SN (Opsional)</label>
                <input
                  type="text"
                  value={imei}
                  onChange={(e) => setImei(e.target.value)}
                  placeholder="358910..."
                  className={`${fieldCls} tabular-nums`}
                />
              </div>
            </div>

            <div>
              <label className={lblCls}>Merk & Tipe HP *</label>
              <input
                type="text"
                required
                value={brandModel}
                onChange={(e) => setBrandModel(e.target.value)}
                placeholder="Misal: iPhone 15 Pro Max"
                className={fieldCls}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <label className={lblCls}>Warna</label>
                <input
                  type="text"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  placeholder="Natural Titanium"
                  className={fieldCls}
                />
              </div>
              <div>
                <label className={lblCls}>Storage</label>
                <input
                  type="text"
                  value={storage}
                  onChange={(e) => setStorage(e.target.value)}
                  placeholder="256GB"
                  className={fieldCls}
                />
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label className={lblCls}>Kelengkapan</label>
                <input
                  type="text"
                  value={completeness}
                  onChange={(e) => setCompleteness(e.target.value)}
                  placeholder="Fullset / Unit Only"
                  className={fieldCls}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className={lblCls}>Harga Beli (Modal) *</label>
                <input
                  type="number"
                  required
                  min={0}
                  value={buyPrice}
                  onChange={(e) => setBuyPrice(e.target.value)}
                  placeholder="12100000"
                  className={`${fieldCls} tabular-nums`}
                />
              </div>
              <div>
                <label className={lblCls}>Biaya Tambahan / Servis</label>
                <input
                  type="number"
                  min={0}
                  value={repairCost}
                  onChange={(e) => setRepairCost(e.target.value)}
                  placeholder="0"
                  className={`${fieldCls} tabular-nums`}
                />
              </div>
              <div>
                <label className={lblCls}>Harga Jual (Target)</label>
                <input
                  type="number"
                  min={0}
                  value={targetPrice}
                  onChange={(e) => setTargetPrice(e.target.value)}
                  placeholder="13500000"
                  className={`${fieldCls} tabular-nums`}
                />
              </div>
            </div>

            <ProfitCard
              label="Estimasi Laba Bersih"
              profit={estProfit}
              modal={totalModal}
              neutral={numTarget <= 0}
            />

            {!existingUnit && (
              <label className="flex items-center gap-2.5 text-xs text-[var(--text-primary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={recordCashOut}
                  onChange={(e) => setRecordCashOut(e.target.checked)}
                  className="w-4 h-4 accent-[var(--accent-primary)] rounded"
                />
                <span>
                  Catat otomatis sebagai Pengeluaran Pembelian Stok di Buku Kas
                  sebesar{" "}
                  <strong className="tabular-nums">
                    {formatRupiah(totalModal)}
                  </strong>
                </span>
              </label>
            )}
          </div>

          {/* Spesifikasi Dinamis iOS vs Android */}
          <div className="gw-card p-4 sm:p-5 space-y-4">
            <h2 className="font-heading font-bold text-sm text-[var(--text-primary)]">
              Spesifikasi Khusus ({category === "ios" ? "iOS / iPhone" : "Android"})
            </h2>

            {category === "ios" ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={lblCls}>Status Sinyal</label>
                  <input
                    type="text"
                    value={iosSignal}
                    onChange={(e) => setIosSignal(e.target.value)}
                    className={fieldCls}
                  />
                </div>
                <div>
                  <label className={lblCls}>Battery Health (%)</label>
                  <input
                    type="text"
                    value={iosBh}
                    onChange={(e) => setIosBh(e.target.value)}
                    placeholder="92%"
                    className={fieldCls}
                  />
                </div>
                <div>
                  <label className={lblCls}>3uTools</label>
                  <input
                    type="text"
                    value={ios3u}
                    onChange={(e) => setIos3u(e.target.value)}
                    className={fieldCls}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={lblCls}>Face ID</label>
                    <input
                      type="text"
                      value={iosFaceId}
                      onChange={(e) => setIosFaceId(e.target.value)}
                      className={fieldCls}
                    />
                  </div>
                  <div>
                    <label className={lblCls}>True Tone</label>
                    <input
                      type="text"
                      value={iosTrueTone}
                      onChange={(e) => setIosTrueTone(e.target.value)}
                      className={fieldCls}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={lblCls}>RAM</label>
                  <input
                    type="text"
                    value={andRam}
                    onChange={(e) => setAndRam(e.target.value)}
                    className={fieldCls}
                  />
                </div>
                <div>
                  <label className={lblCls}>Garansi</label>
                  <input
                    type="text"
                    value={andWarranty}
                    onChange={(e) => setAndWarranty(e.target.value)}
                    className={fieldCls}
                  />
                </div>
                <div>
                  <label className={lblCls}>Kondisi Layar</label>
                  <input
                    type="text"
                    value={andScreen}
                    onChange={(e) => setAndScreen(e.target.value)}
                    className={fieldCls}
                  />
                </div>
                <div>
                  <label className={lblCls}>Fingerprint & NFC</label>
                  <input
                    type="text"
                    value={andFp}
                    onChange={(e) => setAndFp(e.target.value)}
                    className={fieldCls}
                  />
                </div>
              </div>
            )}

            <div>
              <label className={lblCls}>
                Catatan Fisik / Minus (Kosongkan jika mulus no minus)
              </label>
              <textarea
                rows={2}
                value={conditionNotes}
                onChange={(e) => setConditionNotes(e.target.value)}
                placeholder="Misal: Retak sehelai di pinggir kaca kamera 0.6x, hasil tetap jernih"
                className={fieldCls}
              />
            </div>
          </div>

          <motion.button
            whileTap={{ scale: 0.96 }}
            type="submit"
            disabled={saving}
            className="w-full py-3.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-60 text-[var(--accent-primary-text)] text-sm font-bold flex items-center justify-center gap-2 shadow-sm cursor-pointer lg:hidden transition-colors"
          >
            <Save className="w-4 h-4" />
            {saving ? "Menyimpan..." : "Simpan Stok"}
          </motion.button>
        </div>

        {/* Kolom Kanan: Live Preview Sticky (Canvas dilindungi tanpa filter gelap) */}
        <div
          className={`lg:col-span-5 lg:sticky lg:top-6 space-y-4 ${
            mobileTab === "preview" ? "block" : "hidden lg:block"
          }`}
        >
          <div className="gw-card p-4 space-y-3 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--text-primary)]">
                Preview Cover Bingkai (1:1 • 1080px)
              </span>
              <span className="text-[11px] font-semibold text-[var(--accent-soft-text)]">
                Instagram Feed
              </span>
            </div>

            <div className="relative">
              <CanvasFrameGenerator
                imageSrc={images[0]}
                brandModel={brandModel}
                storage={storage}
                conditionSummary={conditionSummary}
                targetPrice={numTarget}
                settings={settings}
                onRendered={setFramedDataUrl}
              />
              {images.length > 0 && (
                <button
                  type="button"
                  aria-label="Hapus foto cover utama"
                  title="Hapus foto cover utama"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemovePhoto(0);
                  }}
                  className="absolute top-2.5 right-2.5 z-20 w-10 h-10 rounded-full bg-black/75 active:bg-[#B4232F] hover:bg-[#B4232F] text-white shadow-lg flex items-center justify-center touch-manipulation cursor-pointer transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="gw-card p-4 space-y-3 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
            <Segmented
              layoutId="tambah-caption-pill"
              fullWidth
              value={captionTab}
              onChange={setCaptionTab}
              options={[
                { id: "instagram", label: "Caption Instagram" },
                { id: "facebook", label: "Caption FB (Tanpa Hashtag)" },
              ]}
              buttonClassName="py-1.5 rounded-lg text-xs font-semibold"
            />

            <textarea
              readOnly
              rows={9}
              value={activeCaption}
              className="w-full p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-xs text-[var(--text-primary)] leading-relaxed"
            />

            <motion.button
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(activeCaption);
                  setCopiedCaption(true);
                  haptic();
                  toast.success(
                    captionTab === "instagram"
                      ? "Caption Instagram disalin!"
                      : "Caption Facebook disalin!"
                  );
                  setTimeout(() => setCopiedCaption(false), 2000);
                } catch {
                  toast.error("Gagal menyalin caption.");
                }
              }}
              className="w-full py-2 rounded-xl border border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)] text-xs font-semibold text-[var(--text-primary)] flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              {copiedCaption ? (
                <Check className="w-3.5 h-3.5 text-[var(--color-profit)]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              {copiedCaption ? "Caption Disalin!" : "Salin Caption"}
            </motion.button>
          </div>

          <motion.button
            whileTap={{ scale: 0.96 }}
            type="submit"
            disabled={saving}
            className="w-full py-3.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-60 text-[var(--accent-primary-text)] text-sm font-bold flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-colors"
          >
            <Save className="w-4 h-4" />
            {saving ? "Menyimpan..." : "Simpan Stok"}
          </motion.button>
        </div>
      </form>

      <Lightbox
        images={images}
        index={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
      />

      {savedUnitModal && (
        <UploadConfirmModal
          unit={savedUnitModal}
          igCaption={igCaption}
          fbCaption={fbCaption}
          framedDataUrl={framedDataUrl}
          onUploadIG={handleUploadIGNow}
          onDownloadPhotos={handleDownloadAndCopy}
          onLater={() => router.push("/stok")}
        />
      )}

      {existingUnit && showDeleteModal && (
        <DeleteUnitModal
          unit={existingUnit}
          cashFlows={cashFlows}
          onClose={() => setShowDeleteModal(false)}
          onConfirm={deleteUnit}
          onDeleted={() => router.push("/stok")}
        />
      )}
    </div>
  );
}

export default function TambahStokPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-sm text-[var(--text-secondary)]">
          Memuat studio stok...
        </div>
      }
    >
      <TambahStokContent />
    </Suspense>
  );
}
