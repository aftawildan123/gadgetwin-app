import { CashFlow } from "@/types";

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeCode(val?: unknown): string {
  return typeof val === "string" ? val.trim().toUpperCase() : "";
}

/**
 * Buat regex pencocokan kode unit dengan batas kata yang aman.
 * Contoh: "HP-01" cocok dengan "(HP-01)" atau "(HP- 01)",
 * tetapi TIDAK cocok dengan "HP-010" atau "XHP-01".
 */
function buildUnitCodePattern(unitCode: string): RegExp | null {
  const clean = normalizeCode(unitCode);
  if (!clean) return null;

  const dashMatch = clean.match(/^([A-Z]+)-(\d+)$/);
  if (dashMatch) {
    const [, prefix, numPart] = dashMatch;
    return new RegExp(
      `(?<![A-Z0-9])${escapeRegExp(prefix)}-\\s*${escapeRegExp(numPart)}(?!\\d)`,
      "i"
    );
  }

  return new RegExp(`(?<![A-Z0-9])${escapeRegExp(clean)}(?![A-Z0-9])`, "i");
}

/**
 * Mencari transaksi Buku Kas yang terkait dengan suatu unit:
 * - Prioritas 1: field referensi eksplisit (`unit_code`, atau fallback `kodeUnit`/`unitId`)
 * - Prioritas 2: pola kode unit pada `description` dengan batas kata aman
 */
export function findRelatedCashFlows(
  unitCode: string,
  cashFlows: CashFlow[]
): CashFlow[] {
  const target = normalizeCode(unitCode);
  if (!target) return [];

  const descRegex = buildUnitCodePattern(target);

  return [...cashFlows]
    .filter((cf) => {
      const cfRecord = cf as CashFlow & {
        kodeUnit?: string;
        unitId?: string;
      };

      // Prioritas 1: field referensi eksplisit
      const refCode =
        normalizeCode(cfRecord.unit_code) ||
        normalizeCode(cfRecord.kodeUnit) ||
        normalizeCode(cfRecord.unitId);

      if (refCode) {
        return refCode === target;
      }

      // Prioritas 2: fallback pencarian pola pada description
      if (descRegex && cf.description) {
        return descRegex.test(cf.description);
      }

      return false;
    })
    .sort((a, b) => a.trx_code.localeCompare(b.trx_code));
}
