import { CashFlow, PhoneUnit } from "@/types";
import { CATEGORY_LABELS, formatTanggal } from "./formatters";

export async function exportGadgetWinWorkbook(
  units: PhoneUnit[],
  cashFlows: CashFlow[]
) {
  const XLSX = await import("xlsx");
  const wb = XLSX.utils.book_new();

  const sortedUnits = [...units].sort((a, b) =>
    a.unit_code.localeCompare(b.unit_code)
  );
  const sortedKas = [...cashFlows].sort((a, b) =>
    a.trx_code.localeCompare(b.trx_code)
  );

  const stokStartRow = 8;
  const stokLastRow = Math.max(500, stokStartRow + sortedUnits.length + 20);
  const kasStartRow = 6;
  const kasLastRow = Math.max(500, kasStartRow + sortedKas.length + 20);

  // =====================================================
  // SHEET 1: Dashboard (Rumus Dinamis s/d lastRow, Tanpa Double-Counting Modal Awal)
  // =====================================================
  const dashboardRows: unknown[][] = [
    ["GADGETWIN — LAPORAN KEUANGAN & STOK HP BEKAS"],
    [`Diekspor pada: ${new Date().toLocaleString("id-ID")}`],
    [],
    ["RINGKASAN EKSEKUTIF", "NILAI"],
    ["Saldo Kas Saat Ini (Masuk - Keluar)", { f: "B13-B14" }],
    ["Total Stok Ready (Unit)", { f: `'Stok & Penjualan'!I3` }],
    ["Nilai Modal Stok Ready (Rp)", { f: `'Stok & Penjualan'!I4` }],
    ["Unit Terjual Valid (Harga Jual > 0)", { f: `COUNTIFS('Stok & Penjualan'!J${stokStartRow}:J${stokLastRow},"Terjual",'Stok & Penjualan'!H${stokStartRow}:H${stokLastRow},">0")` }],
    ["Omzet Penjualan Valid (Rp)", { f: `SUMIFS('Stok & Penjualan'!H${stokStartRow}:H${stokLastRow},'Stok & Penjualan'!J${stokStartRow}:J${stokLastRow},"Terjual",'Stok & Penjualan'!H${stokStartRow}:H${stokLastRow},">0")` }],
    ["Laba Kotor Terrealisasi (Rp)", { f: `'Stok & Penjualan'!I5` }],
    ["Laba Bersih Operasional (Laba Kotor - Biaya Ops)", { f: "B10-B17" }],
    [],
    ["Total Kas Masuk (Termasuk Modal Awal)", { f: `SUMIF('Buku Kas'!C${kasStartRow}:C${kasLastRow},"Masuk",'Buku Kas'!E${kasStartRow}:E${kasLastRow})` }],
    ["Total Kas Keluar", { f: `SUMIF('Buku Kas'!C${kasStartRow}:C${kasLastRow},"Keluar",'Buku Kas'!E${kasStartRow}:E${kasLastRow})` }],
    ["Utang Modal", { f: `SUMIFS('Buku Kas'!E${kasStartRow}:E${kasLastRow},'Buku Kas'!G${kasStartRow}:G${kasLastRow},"Utang Modal")` }],
    ["Pembayaran Utang", { f: `SUMIFS('Buku Kas'!E${kasStartRow}:E${kasLastRow},'Buku Kas'!G${kasStartRow}:G${kasLastRow},"Pembayaran Utang")` }],
    ["Biaya Operasional", { f: `SUMIFS('Buku Kas'!E${kasStartRow}:E${kasLastRow},'Buku Kas'!G${kasStartRow}:G${kasLastRow},"Biaya Operasional")` }],
    ["Aset Operasional", { f: `SUMIFS('Buku Kas'!E${kasStartRow}:E${kasLastRow},'Buku Kas'!G${kasStartRow}:G${kasLastRow},"Aset Operasional")` }],
    ["Prive / Pribadi", { f: `SUMIFS('Buku Kas'!E${kasStartRow}:E${kasLastRow},'Buku Kas'!G${kasStartRow}:G${kasLastRow},"Prive / Pribadi")` }],
  ];
  const wsDashboard = XLSX.utils.aoa_to_sheet(dashboardRows);
  wsDashboard["!cols"] = [{ wch: 48 }, { wch: 22 }];
  XLSX.utils.book_append_sheet(wb, wsDashboard, "Dashboard");

  // =====================================================
  // SHEET 2: Stok & Penjualan (Baris 8+, Kolom A:K)
  // =====================================================
  const stokAoA: unknown[][] = [
    ["INVENTARIS & LAPORAN PENJUALAN HP BEKAS"],
    [],
    [
      "", "", "", "", "", "", "",
      "Total Stok Ready (Unit):",
      { f: `COUNTIF(J${stokStartRow}:J${stokLastRow},"Ready")` },
      "", "",
    ],
    [
      "", "", "", "", "", "", "",
      "Total Nilai Modal Stok Ready:",
      { f: `SUMIF(J${stokStartRow}:J${stokLastRow},"Ready",F${stokStartRow}:F${stokLastRow})` },
      "", "",
    ],
    [
      "", "", "", "", "", "", "",
      "Total Laba Kotor Terrealisasi:",
      { f: `SUMIFS(I${stokStartRow}:I${stokLastRow},J${stokStartRow}:J${stokLastRow},"Terjual",H${stokStartRow}:H${stokLastRow},">0")` },
      "", "",
    ],
    [],
    [
      "Kode ID",
      "Tanggal Beli",
      "Merk / Tipe HP",
      "IMEI / SN",
      "Kondisi / Catatan",
      "Harga Modal (Rp)",
      "Tanggal Jual",
      "Harga Jual (Rp)",
      "Laba Kotor Unit (Rp)",
      "Status Stok",
      "Catatan Audit",
    ],
  ];

  sortedUnits.forEach((u, idx) => {
    const r = stokStartRow + idx;
    const modal = (u.buy_price || 0) + (u.repair_cost || 0);
    const statusLabel =
      u.status === "READY"
        ? "Ready"
        : u.status === "SOLD"
        ? "Terjual"
        : "Hilang/Rusak";
    const sellPriceVal =
      u.status === "SOLD" && typeof u.final_sell_price === "number"
        ? u.final_sell_price
        : "";
    const auditNote =
      u.audit_note ||
      (u.needsAudit
        ? "Perlu verifikasi harga jual"
        : u.status === "LOST"
        ? u.loss_reason || "LOST"
        : "");

    stokAoA.push([
      u.unit_code,
      formatTanggal(u.buy_date),
      `${u.brand_model}${u.storage ? ` ${u.storage}` : ""}`,
      u.imei || "",
      u.condition_notes || "",
      modal,
      u.sell_date ? formatTanggal(u.sell_date) : "",
      sellPriceVal,
      // Kecualikan Harga Jual = 0 / kosong dari laba realisasi
      { f: `IF(AND(H${r}<>"",H${r}>0),H${r}-F${r},"")` },
      statusLabel,
      auditNote,
    ]);
  });

  const wsStok = XLSX.utils.aoa_to_sheet(stokAoA);
  wsStok["!cols"] = [
    { wch: 10 },
    { wch: 14 },
    { wch: 28 },
    { wch: 18 },
    { wch: 28 },
    { wch: 18 },
    { wch: 14 },
    { wch: 18 },
    { wch: 20 },
    { wch: 14 },
    { wch: 32 },
  ];
  XLSX.utils.book_append_sheet(wb, wsStok, "Stok & Penjualan");

  // =====================================================
  // SHEET 3: Buku Kas (Baris 6+, Kolom A:H, TRIM(LOWER) Saldo Berjalan)
  // =====================================================
  const kasAoA: unknown[][] = [
    ["CATATAN TRANSAKSI MUTASI KAS"],
    [],
    [],
    [],
    [
      "No Transaksi",
      "Tanggal",
      "Jenis Transaksi",
      "Keterangan / Detail",
      "Jumlah Nominal (Rp)",
      "Saldo Kas (Rp)",
      "Kategori Arus Kas",
      "Kode Unit",
    ],
  ];

  sortedKas.forEach((c, idx) => {
    const r = kasStartRow + idx;
    // Tanpa trailing space!
    const cleanJenis = c.type === "MASUK" ? "Masuk" : "Keluar";
    const kategoriLabel = c.kategori || CATEGORY_LABELS[c.category] || c.category;
    const saldoFormula =
      idx === 0
        ? `IF(E${r}="","",IF(TRIM(LOWER(C${r}))="masuk",E${r},-E${r}))`
        : `IF(E${r}="","",F${r - 1}+IF(TRIM(LOWER(C${r}))="masuk",E${r},-E${r}))`;

    kasAoA.push([
      c.trx_code,
      formatTanggal(c.date),
      cleanJenis,
      c.description,
      c.amount,
      { f: saldoFormula },
      kategoriLabel,
      c.unit_code || "",
    ]);
  });

  const wsKas = XLSX.utils.aoa_to_sheet(kasAoA);
  wsKas["!cols"] = [
    { wch: 14 },
    { wch: 14 },
    { wch: 16 },
    { wch: 44 },
    { wch: 20 },
    { wch: 20 },
    { wch: 22 },
    { wch: 12 },
  ];
  XLSX.utils.book_append_sheet(wb, wsKas, "Buku Kas");

  const dateTag = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `GadgetWin_Laporan_${dateTag}.xlsx`);
}
