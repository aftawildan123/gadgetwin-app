export function formatRupiah(amount: number | undefined | null, withPrefix = true): string {
  if (amount === undefined || amount === null || Number.isNaN(amount)) {
    return withPrefix ? "Rp 0" : "0";
  }
  const isNeg = amount < 0;
  const abs = Math.abs(Math.round(amount));
  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  if (withPrefix) {
    return `${isNeg ? "-Rp " : "Rp "}${formatted}`;
  }
  return `${isNeg ? "-" : ""}${formatted}`;
}

export function formatShortRupiah(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";
  if (abs >= 1_000_000) {
    const val = (abs / 1_000_000).toFixed(abs % 1_000_000 === 0 ? 0 : 2).replace(".", ",");
    return `${sign}Rp ${val} Jt`;
  }
  if (abs >= 1_000) {
    const val = Math.round(abs / 1_000);
    return `${sign}Rp ${val} Rb`;
  }
  return `${sign}Rp ${abs}`;
}

const BULAN_INDO = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
];

const BULAN_LENGKAP = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

export function formatTanggal(isoDate?: string): string {
  if (!isoDate) return "-";
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  const day = d.getDate().toString().padStart(2, "0");
  const month = BULAN_INDO[d.getMonth()];
  const year = d.getFullYear();
  return `${day} ${month} ${year}`;
}

export function formatBulanTahun(monthIdx: number, year: number): string {
  return `${BULAN_LENGKAP[monthIdx] ?? ""} ${year}`;
}

export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function generateNextCode(existingCodes: string[], prefix: string): string {
  let maxNum = 0;
  const regex = new RegExp(`^${prefix}-(\\d+)$`, "i");
  for (const code of existingCodes) {
    const match = code.trim().match(regex);
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  const next = maxNum + 1;
  return `${prefix}-${String(next).padStart(3, "0")}`;
}

export const CATEGORY_LABELS: Record<string, string> = {
  MODAL_AWAL: "Modal Awal",
  TAMBAHAN_MODAL: "Tambahan Modal",
  UTANG_MODAL: "Utang Modal",
  BAYAR_UTANG: "Pembayaran Utang",
  BELI_STOK: "Pembelian Stok HP",
  JUAL_STOK: "Penjualan HP",
  OPERASIONAL: "Biaya Operasional",
  ASET: "Aset Operasional",
  PRIVE: "Prive / Pribadi",
};
