import type { Taking } from './types'
import { METODE_LABEL, formatBulan, formatRupiah, formatTanggal } from './format'
import { monthEnd, monthKey, monthStart, todayStr, type MonthRef } from './payroll'

export type RiwayatPeriod = 'month' | 'all'

export interface RiwayatSummary {
  count: number
  totalNominal: number
}

export interface RiwayatExportMeta {
  period: RiwayatPeriod
  monthRef: MonthRef
  /** Tanggal cetak berformat 'YYYY-MM-DD'. Default: hari ini. */
  printedAt?: string
}

/** Urutkan riwayat pengambilan dari tanggal terbaru ke terlama secara stabil. */
export function sortTakingsDesc(takings: readonly Taking[]): Taking[] {
  return takings
    .map((item, index) => ({ item, index }))
    .sort((a, b) => {
      const cmp = b.item.tanggal.localeCompare(a.item.tanggal)
      return cmp !== 0 ? cmp : a.index - b.index
    })
    .map(({ item }) => item)
}

/** Saring riwayat pengambilan berdasarkan periode aktif dan urutkan terbaru dulu. */
export function filterRiwayatByPeriod(
  takings: readonly Taking[],
  period: RiwayatPeriod,
  monthRef: MonthRef,
): Taking[] {
  if (period === 'all') {
    return sortTakingsDesc(takings)
  }
  const start = monthStart(monthRef)
  const end = monthEnd(monthRef)
  return sortTakingsDesc(takings.filter((t) => t.tanggal >= start && t.tanggal <= end))
}

/** Ringkasan jumlah transaksi dan total nominal untuk daftar riwayat aktif. */
export function summarizeRiwayat(takings: readonly Taking[]): RiwayatSummary {
  let totalNominal = 0
  for (const t of takings) {
    totalNominal += t.nominal
  }
  return { count: takings.length, totalNominal }
}

/** Label periode yang ramah dibaca manusia. */
export function formatRiwayatPeriodLabel(period: RiwayatPeriod, monthRef: MonthRef): string {
  return period === 'month' ? formatBulan(monthRef) : 'Semua bulan'
}

/** Bangun nama file PNG ringkas tanpa nama ART. */
export function buildRiwayatPngFilename(period: RiwayatPeriod, monthRef: MonthRef): string {
  const periodSlug = period === 'month' ? monthKey(monthRef) : 'semua-bulan'
  return `riwayat-pengambilan-${periodSlug}.png`
}

/**
 * Format riwayat pengambilan ringkas siap kirim ke WhatsApp:
 * hanya Periode, Tanggal cetak, daftar 3 kolom (Tanggal | Metode | Nominal), dan Total.
 * Seluruh baris yang diberikan disertakan tanpa potongan pagination.
 */
export function formatRiwayatWhatsAppText(
  takings: readonly Taking[],
  meta: RiwayatExportMeta,
): string {
  const sorted = sortTakingsDesc(takings)
  const summary = summarizeRiwayat(sorted)
  const periodLabel = formatRiwayatPeriodLabel(meta.period, meta.monthRef)
  const printedAt = meta.printedAt ?? todayStr()
  const divider = '------------------------'

  const lines: string[] = [
    `Periode: ${periodLabel}`,
    `Tanggal cetak: ${formatTanggal(printedAt)}`,
    divider,
  ]

  if (sorted.length === 0) {
    lines.push('Belum ada transaksi pada periode ini.')
  } else {
    for (const t of sorted) {
      const metode = METODE_LABEL[t.metode] ?? t.metode
      lines.push(`${formatTanggal(t.tanggal)} | ${metode} | ${formatRupiah(t.nominal)}`)
    }
  }

  lines.push(divider)
  lines.push(`Total: ${formatRupiah(summary.totalNominal)}`)

  return lines.join('\n')
}

/**
 * Salin teks ke clipboard menggunakan Clipboard API dengan fallback textarea + execCommand.
 */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // Lanjut ke fallback textarea
    }
  }

  if (typeof document === 'undefined') return false

  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.setAttribute('readonly', '')
  textarea.style.position = 'fixed'
  textarea.style.top = '-9999px'
  textarea.style.left = '-9999px'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)

  try {
    textarea.focus()
    textarea.select()
    textarea.setSelectionRange(0, text.length)
    return document.execCommand('copy')
  } catch {
    return false
  } finally {
    document.body.removeChild(textarea)
  }
}
