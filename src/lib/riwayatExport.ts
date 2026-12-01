import type { Taking } from './types'
import { JENIS_LABEL, METODE_LABEL, formatBulan, formatRupiah, formatTanggal } from './format'
import { monthEnd, monthKey, monthStart, todayStr, type MonthRef } from './payroll'

export type RiwayatPeriod = 'month' | 'all'

export interface RiwayatSummary {
  count: number
  totalNominal: number
}

export interface RiwayatExportMeta {
  workerName: string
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

/** Ubah string menjadi segmen nama file ASCII aman (huruf kecil, angka, tanda hubung). */
export function slugifyFilenameSegment(value: string, fallback = 'art'): string {
  const slug = value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return slug || fallback
}

/** Bangun nama file PNG yang rapi untuk ekspor riwayat pengambilan. */
export function buildRiwayatPngFilename(
  workerName: string,
  period: RiwayatPeriod,
  monthRef: MonthRef,
): string {
  const workerSlug = slugifyFilenameSegment(workerName, 'art')
  const periodSlug = period === 'month' ? monthKey(monthRef) : 'semua-bulan'
  return `riwayat-pengambilan-${workerSlug}-${periodSlug}.png`
}

/**
 * Format riwayat pengambilan menjadi teks terstruktur siap kirim ke WhatsApp.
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
    '*Riwayat Pengambilan*',
    `ART: ${meta.workerName}`,
    `Periode: ${periodLabel}`,
    `Tanggal cetak: ${formatTanggal(printedAt)}`,
    divider,
  ]

  if (sorted.length === 0) {
    lines.push('Belum ada transaksi pengambilan pada periode ini.')
  } else {
    sorted.forEach((t, idx) => {
      const jenis = JENIS_LABEL[t.jenis] ?? t.jenis
      const metode = METODE_LABEL[t.metode] ?? t.metode
      lines.push(`${idx + 1}. ${formatTanggal(t.tanggal)} | ${jenis} (${metode})`)
      lines.push(`   Nominal: ${formatRupiah(t.nominal)}`)
      const note = t.keterangan.trim()
      if (note) {
        lines.push(`   Keterangan: ${note}`)
      }
    })
  }

  lines.push(divider)
  lines.push(`Jumlah transaksi: ${summary.count}`)
  lines.push(`Total pengambilan: ${formatRupiah(summary.totalNominal)}`)

  return lines.join('\n')
}

/**
 * Pecah teks menjadi beberapa baris agar tidak melebihi `maxWidth` saat digambar di Canvas 2D.
 * Mendukung multi-baris dan memecah kata tunggal yang melebihi lebar maksimum.
 */
export function wrapCanvasText(
  text: string,
  maxWidth: number,
  measureText: (line: string) => number,
): string[] {
  const trimmed = text.trim()
  if (!trimmed) return []

  const paragraphs = trimmed.split(/\r?\n/)
  const result: string[] = []

  if (maxWidth <= 0) {
    for (const p of paragraphs) {
      const clean = p.trim()
      if (clean) result.push(clean)
    }
    return result
  }

  const breakLongWord = (word: string): string[] => {
    const chars = Array.from(word)
    const chunks: string[] = []
    let current = ''
    for (const ch of chars) {
      const next = current + ch
      if (current && measureText(next) > maxWidth) {
        chunks.push(current)
        current = ch
      } else {
        current = next
      }
    }
    if (current) chunks.push(current)
    return chunks
  }

  for (const paragraph of paragraphs) {
    const words = paragraph.trim().split(/\s+/).filter(Boolean)
    if (words.length === 0) continue

    let currentLine = ''
    for (const word of words) {
      if (!currentLine) {
        if (measureText(word) <= maxWidth) {
          currentLine = word
        } else {
          const chunks = breakLongWord(word)
          result.push(...chunks.slice(0, -1))
          currentLine = chunks[chunks.length - 1] ?? ''
        }
        continue
      }

      const candidate = `${currentLine} ${word}`
      if (measureText(candidate) <= maxWidth) {
        currentLine = candidate
      } else {
        result.push(currentLine)
        if (measureText(word) <= maxWidth) {
          currentLine = word
        } else {
          const chunks = breakLongWord(word)
          result.push(...chunks.slice(0, -1))
          currentLine = chunks[chunks.length - 1] ?? ''
        }
      }
    }

    if (currentLine) {
      result.push(currentLine)
    }
  }

  return result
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
