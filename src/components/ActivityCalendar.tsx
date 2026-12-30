"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  ShoppingBag,
  TrendingUp,
  Wallet,
  X,
  AlertCircle,
  CalendarDays,
} from "lucide-react";
import { CashFlow, PhoneUnit } from "@/types";
import { CATEGORY_LABELS, formatRupiah } from "@/lib/formatters";
import { haptic } from "@/lib/feedback";

type ActivityType = "beli" | "jual" | "kas";

interface CalendarActivity {
  id: string;
  type: ActivityType;
  dateKey: string; // YYYY-MM-DD (Asia/Jakarta)
  direction: "MASUK" | "KELUAR";
  code?: string;
  title: string;
  subtitle?: string;
  amount: number;
  needsAudit?: boolean;
  href: string;
}

interface DaySummary {
  dateKey: string;
  items: CalendarActivity[];
  hasBeli: boolean;
  hasJual: boolean;
  hasKas: boolean;
  typeCount: number;
  totalMasuk: number;
  totalKeluar: number;
}

interface ActivityCalendarProps {
  units: PhoneUnit[];
  cashFlows: CashFlow[];
}

const BULAN_NAMA = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const HARI_SINGKAT = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const HARI_LENGKAP = [
  "Minggu",
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
];

const wibDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Konversi Date ke YYYY-MM-DD pada zona waktu Asia/Jakarta (WIB). */
function dateToWibKey(d: Date): string | null {
  if (Number.isNaN(d.getTime())) return null;
  // en-CA menghasilkan format YYYY-MM-DD
  return wibDateFormatter.format(d);
}

/**
 * Parse berbagai format tanggal Firestore secara aman ke YYYY-MM-DD (WIB):
 * - Firestore Timestamp (.toDate() atau { seconds })
 * - Date
 * - String ISO YYYY-MM-DD (atau YYYY-MM-DDTHH:mm...)
 * - String dd/mm/yyyy
 */
export function toWibDateKey(raw: unknown): string | null {
  if (raw === undefined || raw === null || raw === "") return null;

  // Firestore Timestamp
  if (typeof raw === "object") {
    const maybeTs = raw as { toDate?: () => Date; seconds?: number };
    if (typeof maybeTs.toDate === "function") {
      return dateToWibKey(maybeTs.toDate());
    }
    if (typeof maybeTs.seconds === "number") {
      return dateToWibKey(new Date(maybeTs.seconds * 1000));
    }
    if (raw instanceof Date) {
      return dateToWibKey(raw);
    }
    return null;
  }

  if (typeof raw === "string") {
    const str = raw.trim();
    if (!str) return null;

    // Jika sudah pure YYYY-MM-DD, pakai langsung tanpa lewat UTC Date
    const isoDateOnly = str.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (isoDateOnly) {
      const y = Number(isoDateOnly[1]);
      const m = Number(isoDateOnly[2]);
      const d = Number(isoDateOnly[3]);
      if (m >= 1 && m <= 12 && d >= 1 && d <= 31 && y >= 1970) {
        return `${isoDateOnly[1]}-${isoDateOnly[2]}-${isoDateOnly[3]}`;
      }
      return null;
    }

    // String dd/mm/yyyy atau d/m/yyyy
    const dmy = str.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})$/);
    if (dmy) {
      const p1 = parseInt(dmy[1], 10);
      const p2 = parseInt(dmy[2], 10);
      const p3 = parseInt(dmy[3], 10);
      const year = p3 < 100 ? 2000 + p3 : p3;
      let day = p1;
      let month = p2;
      if (p2 > 12 && p1 <= 12) {
        month = p1;
        day = p2;
      }
      if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
        return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      }
      return null;
    }

    // ISO timestamp lengkap (mis. 2026-12-28T17:30:00.000Z) -> konversi ke WIB
    const parsed = new Date(str);
    if (!Number.isNaN(parsed.getTime())) {
      return dateToWibKey(parsed);
    }
  }

  return null;
}

function getTodayWib(): { year: number; month: number; key: string } {
  const key = dateToWibKey(new Date()) || "2026-12-30";
  const [y, m] = key.split("-").map(Number);
  return { year: y, month: m - 1, key };
}

function formatFullDateIndo(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const local = new Date(y, m - 1, d, 12, 0, 0);
  const dayName = HARI_LENGKAP[local.getDay()] || "";
  const monthName = BULAN_NAMA[m - 1] || "";
  return `${dayName}, ${d} ${monthName} ${y}`;
}

function extractUnitCodeFromText(text?: string): string | undefined {
  if (!text) return undefined;
  const m = text.match(/HP-\s*(\d+)/i);
  if (!m) return undefined;
  return `HP-${m[1].padStart(3, "0")}`;
}

function ActivityDetailContent({
  summary,
  onClose,
  compact = false,
}: {
  summary: DaySummary;
  onClose?: () => void;
  compact?: boolean;
}) {
  const visibleItems = summary.items.slice(0, 5);
  const remaining = summary.items.length - visibleItems.length;

  return (
    <div className="space-y-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="font-heading font-bold text-xs sm:text-sm text-[var(--text-primary)] leading-snug">
            {formatFullDateIndo(summary.dateKey)}
          </div>
          <div className="text-[11px] text-[var(--text-secondary)] mt-0.5 tabular-nums">
            {summary.items.length} aktivitas
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail tanggal"
            className="p-1.5 -m-1 rounded-lg hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)] touch-manipulation cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Subtotal Masuk / Keluar Hari Ini */}
      {(summary.totalMasuk > 0 || summary.totalKeluar > 0) && (
        <div className="grid grid-cols-2 gap-1.5 text-[11px] tabular-nums">
          <div className="px-2.5 py-1.5 rounded-lg bg-[var(--color-profit-bg)] text-[var(--color-profit)] font-semibold flex items-center justify-between gap-1">
            <span className="opacity-85">Masuk</span>
            <span>{formatRupiah(summary.totalMasuk)}</span>
          </div>
          <div className="px-2.5 py-1.5 rounded-lg bg-[var(--color-loss-bg)] text-[var(--color-loss)] font-semibold flex items-center justify-between gap-1">
            <span className="opacity-85">Keluar</span>
            <span>{formatRupiah(summary.totalKeluar)}</span>
          </div>
        </div>
      )}

      {/* Daftar Aktivitas (maks 5 teratas) */}
      <div className={`space-y-1.5 ${compact ? "" : "max-h-60 overflow-y-auto pr-0.5"}`}>
        {visibleItems.map((act) => {
          const isBeli = act.type === "beli";
          const isJual = act.type === "jual";
          const badgeCls = isBeli
            ? "bg-sky-500/15 text-sky-600 dark:text-sky-300"
            : isJual
            ? "bg-lime-500/20 text-emerald-700 dark:text-[#BEF264]"
            : "bg-amber-500/15 text-amber-700 dark:text-amber-300";

          return (
            <Link
              key={act.id}
              href={act.href}
              className="flex items-center justify-between gap-2 p-2 rounded-xl bg-[var(--bg-subtle)]/70 hover:bg-[var(--bg-subtle)] border border-[var(--border-subtle)] transition-colors"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${badgeCls}`}
                >
                  {isBeli ? (
                    <ShoppingBag className="w-3.5 h-3.5" />
                  ) : isJual ? (
                    <TrendingUp className="w-3.5 h-3.5" />
                  ) : (
                    <Wallet className="w-3.5 h-3.5" />
                  )}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    {act.code && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-primary)] shrink-0">
                        {act.code}
                      </span>
                    )}
                    <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                      {act.title}
                    </span>
                  </div>
                  <div className="text-[10px] text-[var(--text-secondary)] truncate mt-0.5">
                    {act.subtitle}
                    {act.needsAudit && (
                      <span className="ml-1.5 font-semibold text-[var(--color-debt)]">
                        • Perlu Cek
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <span
                className={`text-xs font-bold tabular-nums shrink-0 ${
                  act.needsAudit
                    ? "text-[var(--color-debt)]"
                    : act.direction === "MASUK"
                    ? "text-[var(--color-profit)]"
                    : "text-[var(--color-loss)]"
                }`}
              >
                {act.needsAudit
                  ? "Perlu Cek"
                  : `${act.direction === "MASUK" ? "+" : "-"}${formatRupiah(act.amount)}`}
              </span>
            </Link>
          );
        })}
      </div>

      {remaining > 0 && (
        <div className="text-[11px] font-semibold text-center text-[var(--text-secondary)] pt-0.5">
          +{remaining} aktivitas lainnya
        </div>
      )}
    </div>
  );
}

export function ActivityCalendar({ units, cashFlows }: ActivityCalendarProps) {
  const today = useMemo(() => getTodayWib(), []);
  const [viewYear, setViewYear] = useState(today.year);
  const [viewMonth, setViewMonth] = useState(today.month); // 0-11
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [isTouchEnv, setIsTouchEnv] = useState(false);

  const cardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const check = () => {
      setIsTouchEnv(window.matchMedia("(pointer: coarse)").matches);
    };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  // Tutup panel/popover saat tekan Escape atau klik di luar kartu kalender
  useEffect(() => {
    if (!selectedKey && !hoveredKey) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedKey(null);
        setHoveredKey(null);
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      if (cardRef.current && !cardRef.current.contains(e.target as Node)) {
        setSelectedKey(null);
        setHoveredKey(null);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [selectedKey, hoveredKey]);

  // Agregasi & deduplikasi seluruh aktivitas per tanggal WIB
  const { byDate, undatedUnits, undatedKas } = useMemo(() => {
    const map = new Map<string, CalendarActivity[]>();
    const pushAct = (act: CalendarActivity) => {
      const arr = map.get(act.dateKey) || [];
      arr.push(act);
      map.set(act.dateKey, arr);
    };

    // Set dedup berbasis kode unit + tipe (beli/jual)
    const unitBeliCodes = new Set<string>();
    const unitJualCodes = new Set<string>();
    let noDateUnit = 0;
    let noDateKas = 0;

    // 1. Pembelian & Penjualan dari koleksi `units`
    for (const u of units) {
      const code = u.unit_code.trim().toUpperCase();
      const buyKey = toWibDateKey(u.buy_date);
      const modal = (u.buy_price || 0) + (u.repair_cost || 0);

      if (buyKey) {
        unitBeliCodes.add(code);
        pushAct({
          id: `unit-beli-${code}-${buyKey}`,
          type: "beli",
          dateKey: buyKey,
          direction: "KELUAR",
          code,
          title: u.brand_model,
          subtitle: "Pembelian Stok HP",
          amount: modal,
          href: `/tambah?edit=${encodeURIComponent(u.unit_code)}`,
        });
      } else {
        noDateUnit++;
      }

      if (u.status === "SOLD") {
        const sellKey = toWibDateKey(u.sell_date);
        const isAudit =
          Boolean(u.needsAudit) || !(u.final_sell_price && u.final_sell_price > 0);
        if (sellKey) {
          unitJualCodes.add(code);
          pushAct({
            id: `unit-jual-${code}-${sellKey}`,
            type: "jual",
            dateKey: sellKey,
            direction: "MASUK",
            code,
            title: u.brand_model,
            subtitle: "Penjualan HP",
            amount: isAudit ? 0 : u.final_sell_price || 0,
            needsAudit: isAudit,
            href: "/stok",
          });
        } else {
          noDateUnit++;
        }
      }
    }

    // 2. Mutasi Kas dari koleksi `cash_flows` (deduplikasi terhadap BELI_STOK & JUAL_STOK)
    for (const c of cashFlows) {
      const kasKey = toWibDateKey(c.date);
      const refCode =
        (c.unit_code && c.unit_code.trim().toUpperCase()) ||
        extractUnitCodeFromText(c.description);

      if (c.category === "BELI_STOK") {
        // Jika unit sudah tercatat pembeliannya di koleksi units, skip agar tidak duplikat
        if (refCode && unitBeliCodes.has(refCode)) continue;
        if (!kasKey) {
          noDateKas++;
          continue;
        }
        pushAct({
          id: `kas-beli-${c.trx_code}`,
          type: "beli",
          dateKey: kasKey,
          direction: "KELUAR",
          code: refCode || c.trx_code,
          title: c.description,
          subtitle: "Pembelian Stok HP",
          amount: c.amount,
          href: "/kas",
        });
        continue;
      }

      if (c.category === "JUAL_STOK") {
        // Jika unit sudah tercatat penjualannya di koleksi units, skip agar tidak duplikat
        if (refCode && unitJualCodes.has(refCode)) continue;
        if (!kasKey) {
          noDateKas++;
          continue;
        }
        pushAct({
          id: `kas-jual-${c.trx_code}`,
          type: "jual",
          dateKey: kasKey,
          direction: "MASUK",
          code: refCode || c.trx_code,
          title: c.description,
          subtitle: "Penjualan HP",
          amount: c.amount,
          href: "/kas",
        });
        continue;
      }

      // Mutasi kas non-unit (Operasional, Utang Modal, Pembayaran Utang, Aset, Prive, Modal Awal/Tambahan)
      if (!kasKey) {
        noDateKas++;
        continue;
      }
      pushAct({
        id: `kas-other-${c.trx_code}`,
        type: "kas",
        dateKey: kasKey,
        direction: c.type,
        code: c.trx_code,
        title: c.description,
        subtitle: c.kategori || CATEGORY_LABELS[c.category] || c.category,
        amount: c.amount,
        href: "/kas",
      });
    }

    const summaryMap = new Map<string, DaySummary>();
    for (const [dateKey, items] of map.entries()) {
      const hasBeli = items.some((i) => i.type === "beli");
      const hasJual = items.some((i) => i.type === "jual");
      const hasKas = items.some((i) => i.type === "kas");
      const typeCount = Number(hasBeli) + Number(hasJual) + Number(hasKas);
      const totalMasuk = items
        .filter((i) => i.direction === "MASUK" && !i.needsAudit)
        .reduce((s, i) => s + i.amount, 0);
      const totalKeluar = items
        .filter((i) => i.direction === "KELUAR")
        .reduce((s, i) => s + i.amount, 0);

      summaryMap.set(dateKey, {
        dateKey,
        items,
        hasBeli,
        hasJual,
        hasKas,
        typeCount,
        totalMasuk,
        totalKeluar,
      });
    }

    return {
      byDate: summaryMap,
      undatedUnits: noDateUnit,
      undatedKas: noDateKas,
    };
  }, [units, cashFlows]);

  // Bangun grid kalender dinamis dari objek Date asli (Minggu..Sabtu)
  const calendarCells = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    const startWeekday = firstOfMonth.getDay(); // 0 = Minggu
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const totalCells = startWeekday + daysInMonth > 35 ? 42 : 35;

    const cells: Array<{
      dateKey: string;
      day: number;
      inCurrentMonth: boolean;
      rowIdx: number;
      colIdx: number;
    }> = [];

    for (let i = 0; i < totalCells; i++) {
      const cellDate = new Date(viewYear, viewMonth, 1 - startWeekday + i);
      const y = cellDate.getFullYear();
      const m = cellDate.getMonth();
      const d = cellDate.getDate();
      const dateKey = `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

      cells.push({
        dateKey,
        day: d,
        inCurrentMonth: m === viewMonth && y === viewYear,
        rowIdx: Math.floor(i / 7),
        colIdx: i % 7,
      });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const isViewingTodayMonth =
    viewYear === today.year && viewMonth === today.month;

  const goPrevMonth = () => {
    haptic(8);
    setSelectedKey(null);
    setHoveredKey(null);
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    haptic(8);
    setSelectedKey(null);
    setHoveredKey(null);
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    haptic(10);
    setViewYear(today.year);
    setViewMonth(today.month);
    setSelectedKey(null);
    setHoveredKey(null);
  };

  const selectedSummary = selectedKey ? byDate.get(selectedKey) || null : null;
  const totalUndated = undatedUnits + undatedKas;

  return (
    <div ref={cardRef} className="gw-card p-4 sm:p-5 relative">
      {/* Header Navigasi Bulan */}
      <div className="flex items-center justify-between gap-2 mb-3.5">
        <div className="flex items-center gap-2 min-w-0">
          <CalendarDays className="w-4 h-4 text-[var(--accent-soft-text)] shrink-0" />
          <h2 className="font-heading font-bold text-base text-[var(--text-primary)] truncate">
            {BULAN_NAMA[viewMonth]} {viewYear}
          </h2>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!isViewingTodayMonth && (
            <motion.button
              whileTap={{ scale: 0.95 }}
              type="button"
              onClick={goToday}
              className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-subtle)] hover:bg-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-primary)] touch-manipulation cursor-pointer transition-colors"
            >
              Hari ini
            </motion.button>
          )}
          <motion.button
            whileTap={{ scale: 0.92 }}
            type="button"
            onClick={goPrevMonth}
            aria-label="Bulan sebelumnya"
            className="w-8 h-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)] text-[var(--text-primary)] flex items-center justify-center touch-manipulation cursor-pointer transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.92 }}
            type="button"
            onClick={goNextMonth}
            aria-label="Bulan berikutnya"
            className="w-8 h-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)] text-[var(--text-primary)] flex items-center justify-center touch-manipulation cursor-pointer transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </motion.button>
        </div>
      </div>

      {/* Bar Kapsul Inisial Hari */}
      <div className="grid grid-cols-7 bg-[var(--bg-subtle)] rounded-full py-1.5 px-1 mb-2 text-center">
        {HARI_SINGKAT.map((h) => (
          <div
            key={h}
            className="text-[11px] font-semibold text-[var(--text-secondary)] select-none"
          >
            {h}
          </div>
        ))}
      </div>

      {/* Grid Tanggal */}
      <div className="grid grid-cols-7 gap-y-1 gap-x-0.5">
        {calendarCells.map((cell) => {
          const summary = byDate.get(cell.dateKey);
          const hasActivity = Boolean(summary && summary.items.length > 0);
          const isToday = cell.dateKey === today.key;
          const isSelected = selectedKey === cell.dateKey;
          const isHovered = !isTouchEnv && hoveredKey === cell.dateKey;

          // Tentukan warna lingkaran sesuai legend
          let circleStyle = "text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]";
          if (!cell.inCurrentMonth) {
            circleStyle = "text-[var(--text-secondary)] opacity-35";
          } else if (summary) {
            if (summary.typeCount === 1) {
              if (summary.hasJual) {
                circleStyle =
                  "bg-[#d9f99d] text-[#1a2e05] dark:bg-[#BEF264] dark:text-[#14200A] font-bold shadow-xs";
              } else if (summary.hasBeli) {
                circleStyle =
                  "bg-sky-200/90 text-sky-950 dark:bg-sky-400/25 dark:text-sky-200 font-bold";
              } else {
                circleStyle =
                  "bg-amber-200/90 text-amber-950 dark:bg-amber-400/25 dark:text-amber-200 font-bold";
              }
            } else {
              // Campuran (> 1 jenis aktivitas)
              circleStyle =
                "bg-[#ecfccb] text-[#1a2e05] dark:bg-[#3F6B2A]/45 dark:text-[#F2F4F1] font-bold ring-1 ring-[#bef264]/70 dark:ring-[#BEF264]/45";
            }
          }

          // Posisi popover desktop otomatis supaya tidak terpotong tepi kartu/layar
          const horizClass =
            cell.colIdx <= 1
              ? "left-0"
              : cell.colIdx >= 5
              ? "right-0"
              : "left-1/2 -translate-x-1/2";
          const vertClass =
            cell.rowIdx <= 1 ? "top-full mt-2" : "bottom-full mb-2";

          return (
            <div
              key={cell.dateKey}
              className="relative flex items-center justify-center"
              onMouseEnter={() => {
                if (!isTouchEnv && hasActivity && cell.inCurrentMonth) {
                  setHoveredKey(cell.dateKey);
                }
              }}
              onMouseLeave={() => {
                if (!isTouchEnv && hoveredKey === cell.dateKey) {
                  setHoveredKey(null);
                }
              }}
            >
              <button
                type="button"
                aria-label={
                  hasActivity
                    ? `${formatFullDateIndo(cell.dateKey)}, ${summary!.items.length} aktivitas`
                    : formatFullDateIndo(cell.dateKey)
                }
                aria-pressed={isSelected}
                onFocus={() => {
                  if (!isTouchEnv && hasActivity && cell.inCurrentMonth) {
                    setHoveredKey(cell.dateKey);
                  }
                }}
                onBlur={() => {
                  if (!isTouchEnv && hoveredKey === cell.dateKey) {
                    setHoveredKey(null);
                  }
                }}
                onClick={() => {
                  if (!cell.inCurrentMonth) {
                    // Pindah ke bulan sel yang diketuk bila di luar bulan aktif
                    const [y, m] = cell.dateKey.split("-").map(Number);
                    setViewYear(y);
                    setViewMonth(m - 1);
                    setSelectedKey(hasActivity ? cell.dateKey : null);
                    return;
                  }
                  if (!hasActivity) {
                    setSelectedKey(null);
                    return;
                  }
                  haptic(10);
                  setSelectedKey((prev) =>
                    prev === cell.dateKey ? null : cell.dateKey
                  );
                }}
                className={`relative w-10 h-10 sm:w-11 sm:h-11 rounded-full flex flex-col items-center justify-center text-xs tabular-nums transition-all touch-manipulation ${
                  hasActivity ? "cursor-pointer" : "cursor-default"
                } ${circleStyle} ${
                  isToday
                    ? "ring-2 ring-[var(--accent-primary)] ring-offset-2 ring-offset-[var(--bg-card)]"
                    : ""
                } ${
                  isSelected
                    ? "scale-95 ring-2 ring-[var(--text-primary)]"
                    : ""
                }`}
              >
                <span className="leading-none">{cell.day}</span>

                {/* Maksimal 3 titik warna kecil bila campuran (>1 jenis aktivitas) */}
                {cell.inCurrentMonth && summary && summary.typeCount > 1 && (
                  <span className="flex items-center gap-0.5 mt-1">
                    {summary.hasBeli && (
                      <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />
                    )}
                    {summary.hasJual && (
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 dark:bg-[#BEF264]" />
                    )}
                    {summary.hasKas && (
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                    )}
                  </span>
                )}
              </button>

              {/* Floating Popover khusus Desktop Hover/Focus (tidak muncul jika panel bawah sudah terbuka untuk tanggal sama) */}
              <AnimatePresence>
                {isHovered && !isSelected && summary && (
                  <motion.div
                    initial={{ opacity: 0, y: cell.rowIdx <= 1 ? -4 : 4, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    transition={{ duration: 0.14 }}
                    className={`hidden md:block absolute z-40 w-72 p-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-[0_14px_32px_-8px_rgba(0,0,0,0.32)] ${horizClass} ${vertClass}`}
                  >
                    <ActivityDetailContent summary={summary} compact />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>

      {/* Panel Ringkasan Detail saat Tanggal Diketuk (iPad / Mobile / Klik Desktop) */}
      <AnimatePresence>
        {selectedSummary && (
          <motion.div
            key={selectedSummary.dateKey}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.18 }}
            className="overflow-hidden"
          >
            <div className="mt-3.5 pt-3.5 border-t border-[var(--border-subtle)]">
              <ActivityDetailContent
                summary={selectedSummary}
                onClose={() => setSelectedKey(null)}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Legend Ringkas 3 Warna */}
      <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-400" />
            Beli Stok
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#a3e635] dark:bg-[#BEF264]" />
            Penjualan
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
            Kas Lain
          </span>
        </div>
        <span className="text-[10px] opacity-80">Ketuk tanggal untuk detail</span>
      </div>

      {/* Catatan Transaksi / Unit Belum Bertanggal (jika ada) */}
      {totalUndated > 0 && (
        <div className="mt-2.5 px-3 py-2 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)] flex items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]">
          <span className="flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 text-[var(--color-debt)] shrink-0" />
            {totalUndated} transaksi belum memiliki tanggal
          </span>
          <Link
            href={undatedKas > 0 ? "/kas" : "/stok"}
            className="font-semibold text-[var(--accent-soft-text)] hover:underline shrink-0"
          >
            Lihat {undatedKas > 0 ? "Buku Kas" : "Stok"} →
          </Link>
        </div>
      )}
    </div>
  );
}
