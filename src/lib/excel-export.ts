import { CashFlow, PhoneUnit } from "@/types";
import { CATEGORY_LABELS, formatTanggal } from "./formatters";

export async function exportGadgetWinWorkbook(units: PhoneUnit[], cashFlows: CashFlow[]) {
  const XLSX = await import("xlsx");
  const wb = XLSX.utils.book_new();

  // Hitung ringkasan untuk Sheet 1: Dashboard
  const readyUnits = units.filter((u) => u.status === "READY");
  const soldUnits = units.filter((u) => u.status === "SOLD");
  const lostUnits = units.filter((u) => u.status === "LOST");

  const nilaiModalReady = readyUnits.reduce(
    (sum, u) => sum + (u.buy_price || 0) + (u.repair_cost || 0),
    0
  );
  const totalOmset = soldUnits.reduce((sum, u) => sum + (u.final_sell_price || 0), 0);
  const labaKotor = soldUnits.reduce((sum, u) => sum + (u.net_profit || 0), 0);
  const biayaOps = cashFlows
    .filter((c) => c.type === "KELUAR" && c.category === "OPERASIONAL")
    .reduce((sum, c) => sum + c.amount, 0);
  const kerugianLost = lostUnits.reduce(
    (sum, u) => sum + (u.buy_price || 0) + (u.repair_cost || 0),
    0
  );

  const totalMasuk = cashFlows
    .filter((c) => c.type === "MASUK")
    .reduce((sum, c) => sum + c.amount, 0);
  const totalKeluar = cashFlows
    .filter((c) => c.type === "KELUAR")
    .reduce((sum, c) => sum + c.amount, 0);
  const saldoKas = totalMasuk - totalKeluar;

  const dashboardRows = [
    ["GADGETWIN — LAPORAN KEUANGAN & STOK HP BEKAS"],
    [`Diekspor pada: ${new Date().toLocaleString("id-ID")}`],
    [],
    ["RINGKASAN EKSEKUTIF", "NILAI"],
    ["Saldo Kas Saat Ini", saldoKas],
    ["Total Kas Masuk", totalMasuk],
    ["Total Kas Keluar", totalKeluar],
    ["Jumlah Unit Ready", readyUnits.length],
    ["Nilai Modal Stok Ready", nilaiModalReady],
    ["Jumlah Unit Terjual", soldUnits.length],
    ["Total Omset Penjualan", totalOmset],
    ["Laba Operasional Normal (Laba Kotor - Ops)", labaKotor - biayaOps],
    ["Kerugian Unit Hilang/Rusak (LOST)", -kerugianLost],
    ["Laba Bersih Aktual", labaKotor - biayaOps - kerugianLost],
  ];
  const wsDashboard = XLSX.utils.aoa_to_sheet(dashboardRows);
  wsDashboard["!cols"] = [{ wch: 44 }, { wch: 20 }];
  XLSX.utils.book_append_sheet(wb, wsDashboard, "Dashboard");

  // Sheet 2: Stok & Penjualan
  const stokHeader = [
    "Kode ID",
    "Tanggal Beli",
    "Merk / Tipe HP",
    "Kategori",
    "IMEI / SN",
    "Catatan / Kondisi",
    "Harga Modal (Rp)",
    "Biaya Servis (Rp)",
    "Tanggal Jual",
    "Harga Jual (Rp)",
    "Laba Bersih (Rp)",
    "Status Stok",
  ];
  const sortedUnits = [...units].sort((a, b) =>
    a.unit_code.localeCompare(b.unit_code)
  );
  const stokRows = sortedUnits.map((u) => {
    const modal = (u.buy_price || 0) + (u.repair_cost || 0);
    const statusLabel =
      u.status === "READY"
        ? "Ready"
        : u.status === "SOLD"
        ? "Terjual"
        : `Hilang/Rusak (${u.loss_reason || "LOST"})`;
    const laba =
      u.status === "SOLD"
        ? (u.final_sell_price || 0) - modal
        : u.status === "LOST"
        ? -modal
        : 0;
    return [
      u.unit_code,
      formatTanggal(u.buy_date),
      `${u.brand_model}${u.storage ? ` ${u.storage}` : ""}`,
      u.category.toUpperCase(),
      u.imei || "-",
      u.condition_notes || "-",
      u.buy_price || 0,
      u.repair_cost || 0,
      u.sell_date ? formatTanggal(u.sell_date) : "-",
      u.final_sell_price || 0,
      laba,
      statusLabel,
    ];
  });
  const wsStok = XLSX.utils.aoa_to_sheet([stokHeader, ...stokRows]);
  wsStok["!cols"] = [
    { wch: 10 },
    { wch: 14 },
    { wch: 28 },
    { wch: 10 },
    { wch: 18 },
    { wch: 28 },
    { wch: 16 },
    { wch: 16 },
    { wch: 14 },
    { wch: 16 },
    { wch: 16 },
    { wch: 18 },
  ];
  XLSX.utils.book_append_sheet(wb, wsStok, "Stok & Penjualan");

  // Sheet 3: Buku Kas
  const kasHeader = [
    "No Transaksi",
    "Tanggal",
    "Jenis Transaksi",
    "Kategori",
    "Keterangan / Detail",
    "Jumlah Nominal (Rp)",
    "Saldo Kas (Rp)",
  ];
  const sortedKas = [...cashFlows].sort((a, b) =>
    a.trx_code.localeCompare(b.trx_code)
  );
  let running = 0;
  const kasRows = sortedKas.map((c) => {
    running += c.type === "MASUK" ? c.amount : -c.amount;
    return [
      c.trx_code,
      formatTanggal(c.date),
      c.type,
      CATEGORY_LABELS[c.category] || c.category,
      c.description,
      c.amount,
      running,
    ];
  });
  const wsKas = XLSX.utils.aoa_to_sheet([kasHeader, ...kasRows]);
  wsKas["!cols"] = [
    { wch: 14 },
    { wch: 14 },
    { wch: 16 },
    { wch: 18 },
    { wch: 42 },
    { wch: 18 },
    { wch: 18 },
  ];
  XLSX.utils.book_append_sheet(wb, wsKas, "Buku Kas");

  const dateTag = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `GadgetWin_Laporan_${dateTag}.xlsx`);
}
