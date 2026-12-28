"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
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
import { UploadConfirmModal } from "@/components/Modals";
import { Segmented } from "@/components/ui/Segmented";
import { ProfitCard } from "@/components/ui/ProfitCard";
import { Lightbox } from "@/components/ui/Lightbox";

function TambahStokContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editCode = searchParams.get("edit");

  const { units, settings, addUnit, updateUnit } = useGadgetWin();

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
  const [images, setImages] = useState<string[]>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [framedDataUrl, setFramedDataUrl] = useState<string>("");

  const [saving, setSaving] = useState(false);
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [savedUnitModal, setSavedUnitModal] = useState<PhoneUnit | null>(null);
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

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!brandModel.trim()) return;
    setSaving(true);
    setUploadError(null);
    try {
      let framedCloudUrl: string | undefined = existingUnit?.framed_image_url;
      if (framedDataUrl && framedDataUrl.startsWith("data:image/")) {
        const blob = dataUrlToBlob(framedDataUrl);
        framedCloudUrl = await uploadToCloudinary(blob, `${nextCode}-cover.jpg`);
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
        ...(framedCloudUrl ? { framed_image_url: framedCloudUrl } : {}),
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
    const res = await fetch("/api/instagram/publish", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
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

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-heading font-bold text-2xl text-[#0F172A] tracking-tight">
          {existingUnit
            ? `Edit Stok ${existingUnit.unit_code}`
            : "Tambah Stok & Auto-Post Studio"}
        </h1>
        <p className="text-sm text-[#64748B]">
          Input modal unit, catat Buku Kas otomatis, sekaligus buat bingkai
          cover 1:1 & caption IG/FB
        </p>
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
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 space-y-3">
            <label className="block text-xs font-semibold text-[#0F172A]">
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
              className="bg-[#F1F5F9] p-1 rounded-xl"
              buttonClassName="py-2.5 px-4 rounded-xl text-xs font-semibold"
              pillClassName={
                category === "ios"
                  ? "bg-[#18181B] rounded-lg shadow-sm"
                  : "bg-[#16A34A] rounded-lg shadow-sm"
              }
              activeTextClassName="text-white"
              inactiveTextClassName="text-[#475569] hover:text-[#0F172A]"
            />
          </div>

          {/* Upload Foto */}
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#0F172A]">
                Upload Foto Unit (Slot 1 = Cover Utama)
              </span>
              <span className="text-[11px] text-[#64748B]">
                {images.length}/10 foto
              </span>
            </div>

            <label className="border-2 border-dashed border-[#CBD5E1] hover:border-[#D92D20] rounded-2xl p-5 flex flex-col items-center justify-center text-center cursor-pointer transition bg-[#F8FAFC]">
              <Upload className="w-6 h-6 text-[#D92D20] mb-1.5" />
              <span className="text-xs font-semibold text-[#0F172A]">
                {uploadingPhoto
                  ? "Mengupload foto..."
                  : "Klik untuk pilih foto dari galeri / kamera"}
              </span>
              <span className="text-[11px] text-[#64748B] mt-0.5">
                Foto pertama otomatis masuk Bingkai GadgetWin 1080x1080px
              </span>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handlePhotoUpload}
                className="hidden"
              />
            </label>

            {uploadError && (
              <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#B91C1C]">
                Error Upload Cloudinary: {uploadError}
              </div>
            )}

            {images.length > 0 && (
              <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 pt-1">
                {images.map((url, idx) => (
                  <div
                    key={idx}
                    onClick={() => setLightboxIdx(idx)}
                    className="relative aspect-square rounded-xl overflow-hidden border border-[#E2E8F0] group cursor-zoom-in"
                  >
                    <img
                      src={url}
                      alt={`Foto ${idx + 1}`}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    {idx === 0 && (
                      <span className="absolute bottom-1 left-1 right-1 text-[9px] font-bold bg-[#D92D20] text-white text-center py-0.5 rounded">
                        Cover Utama
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setImages((prev) => prev.filter((_, i) => i !== idx));
                      }}
                      className="absolute top-1 right-1 p-1 rounded-md bg-black/60 text-white opacity-0 group-hover:opacity-100 transition cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Informasi Umum & Keuangan */}
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 space-y-4">
            <h2 className="font-heading font-bold text-sm text-[#0F172A]">
              Informasi Umum & Keuangan
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                  Kode ID
                </label>
                <input
                  type="text"
                  readOnly
                  value={nextCode}
                  className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] bg-[#F1F5F9] text-sm font-semibold text-[#475569]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                  Tanggal Beli *
                </label>
                <input
                  type="date"
                  required
                  value={buyDate}
                  onChange={(e) => setBuyDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                  IMEI / SN (Opsional)
                </label>
                <input
                  type="text"
                  value={imei}
                  onChange={(e) => setImei(e.target.value)}
                  placeholder="358910..."
                  className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                Merk & Tipe HP *
              </label>
              <input
                type="text"
                required
                value={brandModel}
                onChange={(e) => setBrandModel(e.target.value)}
                placeholder="Misal: iPhone 15 Pro Max"
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                  Warna
                </label>
                <input
                  type="text"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  placeholder="Natural Titanium"
                  className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                  Storage
                </label>
                <input
                  type="text"
                  value={storage}
                  onChange={(e) => setStorage(e.target.value)}
                  placeholder="256GB"
                  className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm"
                />
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                  Kelengkapan
                </label>
                <input
                  type="text"
                  value={completeness}
                  onChange={(e) => setCompleteness(e.target.value)}
                  placeholder="Fullset / Unit Only"
                  className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                  Harga Beli (Modal) *
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  value={buyPrice}
                  onChange={(e) => setBuyPrice(e.target.value)}
                  placeholder="12100000"
                  className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                  Biaya Tambahan / Servis
                </label>
                <input
                  type="number"
                  min={0}
                  value={repairCost}
                  onChange={(e) => setRepairCost(e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                  Harga Jual (Target)
                </label>
                <input
                  type="number"
                  min={0}
                  value={targetPrice}
                  onChange={(e) => setTargetPrice(e.target.value)}
                  placeholder="13500000"
                  className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm tabular-nums"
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
              <label className="flex items-center gap-2.5 text-xs text-[#0F172A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={recordCashOut}
                  onChange={(e) => setRecordCashOut(e.target.checked)}
                  className="w-4 h-4 accent-[#D92D20] rounded"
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
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 space-y-4">
            <h2 className="font-heading font-bold text-sm text-[#0F172A]">
              Spesifikasi Khusus ({category === "ios" ? "iOS / iPhone" : "Android"})
            </h2>

            {category === "ios" ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                    Status Sinyal
                  </label>
                  <input
                    type="text"
                    value={iosSignal}
                    onChange={(e) => setIosSignal(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                    Battery Health (%)
                  </label>
                  <input
                    type="text"
                    value={iosBh}
                    onChange={(e) => setIosBh(e.target.value)}
                    placeholder="92%"
                    className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                    3uTools
                  </label>
                  <input
                    type="text"
                    value={ios3u}
                    onChange={(e) => setIos3u(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                      Face ID
                    </label>
                    <input
                      type="text"
                      value={iosFaceId}
                      onChange={(e) => setIosFaceId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                      True Tone
                    </label>
                    <input
                      type="text"
                      value={iosTrueTone}
                      onChange={(e) => setIosTrueTone(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                    RAM
                  </label>
                  <input
                    type="text"
                    value={andRam}
                    onChange={(e) => setAndRam(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                    Garansi
                  </label>
                  <input
                    type="text"
                    value={andWarranty}
                    onChange={(e) => setAndWarranty(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                    Kondisi Layar
                  </label>
                  <input
                    type="text"
                    value={andScreen}
                    onChange={(e) => setAndScreen(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                    Fingerprint & NFC
                  </label>
                  <input
                    type="text"
                    value={andFp}
                    onChange={(e) => setAndFp(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                Catatan Fisik / Minus (Kosongkan jika mulus no minus)
              </label>
              <textarea
                rows={2}
                value={conditionNotes}
                onChange={(e) => setConditionNotes(e.target.value)}
                placeholder="Misal: Retak sehelai di pinggir kaca kamera 0.6x, hasil tetap jernih"
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm"
              />
            </div>
          </div>

          <motion.button
            whileTap={{ scale: 0.96 }}
            type="submit"
            disabled={saving}
            className="w-full py-3.5 rounded-xl bg-[#D92D20] hover:bg-[#B42318] disabled:opacity-60 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-sm cursor-pointer lg:hidden transition-colors"
          >
            <Save className="w-4 h-4" />
            {saving ? "Menyimpan..." : "Simpan Stok"}
          </motion.button>
        </div>

        {/* Kolom Kanan: Live Preview Sticky */}
        <div
          className={`lg:col-span-5 lg:sticky lg:top-6 space-y-4 ${
            mobileTab === "preview" ? "block" : "hidden lg:block"
          }`}
        >
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 space-y-3 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#0F172A]">
                Preview Cover Bingkai (1:1 • 1080px)
              </span>
              <span className="text-[11px] font-semibold text-[#D92D20]">
                Instagram Feed
              </span>
            </div>

            <CanvasFrameGenerator
              imageSrc={images[0]}
              brandModel={brandModel}
              storage={storage}
              conditionSummary={conditionSummary}
              targetPrice={numTarget}
              settings={settings}
              onRendered={setFramedDataUrl}
            />
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 space-y-3 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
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
              className="w-full p-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-xs text-[#0F172A] leading-relaxed"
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
              className="w-full py-2 rounded-xl border border-[#E2E8F0] hover:bg-[#F8FAFC] text-xs font-semibold text-[#0F172A] flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              {copiedCaption ? (
                <Check className="w-3.5 h-3.5 text-[#10B981]" />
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
            className="w-full py-3.5 rounded-xl bg-[#D92D20] hover:bg-[#B42318] disabled:opacity-60 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-colors"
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
    </div>
  );
}

export default function TambahStokPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-sm text-[#64748B]">
          Memuat studio stok...
        </div>
      }
    >
      <TambahStokContent />
    </Suspense>
  );
}
