import { PhoneUnit, StoreSettings, DEFAULT_SETTINGS } from "@/types";
import { formatRupiah } from "./formatters";

export function buildCaption(
  unit: Partial<PhoneUnit>,
  platform: "instagram" | "facebook",
  settings: StoreSettings = DEFAULT_SETTINGS
): string {
  const titleParts = [
    unit.brand_model || "Smartphone",
    unit.storage || "",
    unit.color ? `(${unit.color})` : "",
  ].filter(Boolean);

  const title = titleParts.join(" ");
  const priceText = unit.target_price ? formatRupiah(unit.target_price) : "Hubungi Admin";

  // Susun kondisi unit
  const kondisiList: string[] = [];
  if (unit.category === "ios" && unit.specs_ios) {
    if (unit.specs_ios.signal_status) kondisiList.push(`Sinyal ${unit.specs_ios.signal_status}`);
    if (unit.specs_ios.battery_health) kondisiList.push(`BH ${unit.specs_ios.battery_health}`);
    if (unit.specs_ios.three_u_tools) kondisiList.push(`3uTools ${unit.specs_ios.three_u_tools}`);
    if (unit.specs_ios.face_id) kondisiList.push(`Face ID ${unit.specs_ios.face_id}`);
    if (unit.specs_ios.true_tone) kondisiList.push(`True Tone ${unit.specs_ios.true_tone}`);
  } else if (unit.category === "android" && unit.specs_android) {
    if (unit.specs_android.ram) kondisiList.push(`RAM ${unit.specs_android.ram}`);
    if (unit.specs_android.warranty) kondisiList.push(unit.specs_android.warranty);
    if (unit.specs_android.screen_condition) kondisiList.push(`Layar ${unit.specs_android.screen_condition}`);
    if (unit.specs_android.fingerprint_nfc) kondisiList.push(`Fingerprint/NFC ${unit.specs_android.fingerprint_nfc}`);
    if (unit.specs_android.battery_condition) kondisiList.push(`Baterai ${unit.specs_android.battery_condition}`);
  }

  const lines: string[] = [
    `🔥 READY STOCK — ${title}`,
    `💰 Harga: ${priceText}`,
  ];

  if (kondisiList.length > 0) {
    lines.push(`✨ Kondisi Unit: ${kondisiList.join(", ")}`);
  } else {
    lines.push(`✨ Kondisi Unit: Normal Jaya, Siap Pakai`);
  }

  if (unit.condition_notes && unit.condition_notes.trim() !== "") {
    lines.push(`⚠️ Catatan Fisik / Minus: ${unit.condition_notes.trim()}`);
  }

  if (unit.completeness && unit.completeness.trim() !== "") {
    lines.push(`📦 Kelengkapan: ${unit.completeness.trim()}`);
  }

  lines.push(`📍 ${settings.location}`);

  if (platform === "instagram") {
    lines.push(
      `📩 DM Admin / WA: ${settings.whatsapp} • ${settings.footer_note}`
    );
    const hashtags =
      unit.category === "ios"
        ? "\n#gadgetwin #iphonebekasmalang #iphonebekasbatu #jualiphoneseken #iphonesecondmalang #iphonemalang #hpsekenmalang #codmalangbatu"
        : "\n#gadgetwin #hpandroidbekas #hpbekasmalang #hpbekasbatu #jualhpseken #hpsecondmalang #codmalangbatu #gadgetmalang";
    lines.push(hashtags);
  } else {
    lines.push(
      `📩 Chat Inbox / WA: ${settings.whatsapp} • ${settings.footer_note}`
    );
  }

  return lines.join("\n");
}

export function buildSoldOutCaption(
  unit: PhoneUnit,
  settings: StoreSettings = DEFAULT_SETTINGS
): string {
  const titleParts = [
    unit.brand_model,
    unit.storage || "",
    unit.color ? `(${unit.color})` : "",
  ].filter(Boolean);

  return [
    `❌❌❌ SOLD OUT ❌❌❌`,
    ``,
    `Alhamdulillah terjual!`,
    `📱 Unit: ${titleParts.join(" ")}`,
    `🆔 Kode: ${unit.unit_code}`,
    `📍 Metode: ${unit.transaction_method || "COD"} via ${unit.buyer_channel || "GadgetWin"}`,
    ``,
    `Terima kasih banyak sudah percaya belanja di GadgetWin 🙏`,
    `Yang masih cari unit siap pakai & bergaransi cek stok lainnya ya!`,
    `📲 WA Admin: ${settings.whatsapp} (${settings.location})`,
  ].join("\n");
}
