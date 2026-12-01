import type { Taking } from './types'
import { METODE_LABEL, formatRupiah, formatTanggal } from './format'
import { todayStr } from './payroll'
import {
  formatRiwayatPeriodLabel,
  sortTakingsDesc,
  summarizeRiwayat,
  type RiwayatExportMeta,
} from './riwayatExport'

/** Palet hex eksplisit selaras tema emerald/stone GajiART (bebas parsing oklch CSS). */
const COLORS = {
  outerBg: '#f5f5f4',
  cardBg: '#ffffff',
  tableHeaderBg: '#f5f5f4',
  border: '#e7e5e4',
  borderStrong: '#d6d3d1',
  textPrimary: '#1c1917',
  textSecondary: '#57534e',
  brand: '#047857',
} as const

const FONT_FAMILY =
  'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'

const LOGICAL_WIDTH = 440
const OUTER_PAD = 16
const CARD_X = OUTER_PAD
const CARD_WIDTH = LOGICAL_WIDTH - OUTER_PAD * 2
const CARD_PAD = 20
const CONTENT_X = CARD_X + CARD_PAD
const CONTENT_WIDTH = CARD_WIDTH - CARD_PAD * 2
const HEADER_HEIGHT = 44
const TABLE_HEAD_H = 34
const ROW_H = 36
const EMPTY_ROW_H = 48
const FOOTER_H = 42
const MAX_CANVAS_PIXEL_HEIGHT = 14_000

const COL_TANGGAL_X = CONTENT_X + 8
const COL_METODE_X = CONTENT_X + 168
const COL_NOMINAL_RIGHT_X = CONTENT_X + CONTENT_WIDTH - 8

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  const r = Math.min(radius, width / 2, height / 2)
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + width - r, y)
  ctx.quadraticCurveTo(x + width, y, x + width, y + r)
  ctx.lineTo(x + width, y + height - r)
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height)
  ctx.lineTo(x + r, y + height)
  ctx.quadraticCurveTo(x, y + height, x, y + height - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

function fontSpec(weight: 400 | 500 | 600 | 700, sizePx: number): string {
  return `${weight} ${sizePx}px ${FONT_FAMILY}`
}

/**
 * Render tabel ringkas 3 kolom (Tanggal, Metode, Nominal) + Periode, Tanggal cetak, dan Total
 * menjadi Blob PNG memakai HTML5 Canvas 2D (100% client-side, retina 2x, warna hex eksplisit).
 */
export async function renderRiwayatPngBlob(
  takings: readonly Taking[],
  meta: RiwayatExportMeta,
): Promise<Blob> {
  if (typeof document === 'undefined') {
    throw new Error('Canvas hanya tersedia di lingkungan browser.')
  }

  const sorted = sortTakingsDesc(takings)
  const summary = summarizeRiwayat(sorted)
  const periodLabel = formatRiwayatPeriodLabel(meta.period, meta.monthRef)
  const printedLabel = formatTanggal(meta.printedAt ?? todayStr())

  const bodyHeight = sorted.length > 0 ? sorted.length * ROW_H : EMPTY_ROW_H
  const cardHeight =
    CARD_PAD + HEADER_HEIGHT + 12 + TABLE_HEAD_H + bodyHeight + FOOTER_H + CARD_PAD
  const logicalHeight = OUTER_PAD * 2 + cardHeight

  // Jaga agar tinggi pixel tetap aman di batas maksimum canvas browser mobile
  let scale = 2
  if (logicalHeight * scale > MAX_CANVAS_PIXEL_HEIGHT) {
    scale = Math.max(1, MAX_CANVAS_PIXEL_HEIGHT / logicalHeight)
  }

  const canvas = document.createElement('canvas')
  canvas.width = Math.round(LOGICAL_WIDTH * scale)
  canvas.height = Math.round(logicalHeight * scale)

  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Gagal membuat konteks Canvas 2D.')
  }

  ctx.scale(scale, scale)
  ctx.textBaseline = 'middle'

  // 1. Latar luar & kartu putih
  ctx.fillStyle = COLORS.outerBg
  ctx.fillRect(0, 0, LOGICAL_WIDTH, logicalHeight)

  drawRoundedRect(ctx, CARD_X, OUTER_PAD, CARD_WIDTH, cardHeight, 16)
  ctx.fillStyle = COLORS.cardBg
  ctx.fill()
  ctx.strokeStyle = COLORS.border
  ctx.lineWidth = 1
  ctx.stroke()

  // 2. Header ringkas: hanya Periode & Tanggal cetak
  let y = OUTER_PAD + CARD_PAD
  ctx.textAlign = 'left'
  ctx.font = fontSpec(600, 14)
  ctx.fillStyle = COLORS.textPrimary
  ctx.fillText(`Periode: ${periodLabel}`, CONTENT_X, y + 11)

  ctx.font = fontSpec(400, 12)
  ctx.fillStyle = COLORS.textSecondary
  ctx.fillText(`Tanggal cetak: ${printedLabel}`, CONTENT_X, y + 32)

  y += HEADER_HEIGHT + 12

  // 3. Header tabel 3 kolom
  drawRoundedRect(ctx, CONTENT_X, y, CONTENT_WIDTH, TABLE_HEAD_H, 8)
  ctx.fillStyle = COLORS.tableHeaderBg
  ctx.fill()

  const headCenterY = y + TABLE_HEAD_H / 2
  ctx.font = fontSpec(600, 12)
  ctx.fillStyle = COLORS.textSecondary
  ctx.textAlign = 'left'
  ctx.fillText('Tanggal', COL_TANGGAL_X, headCenterY)
  ctx.fillText('Metode', COL_METODE_X, headCenterY)
  ctx.textAlign = 'right'
  ctx.fillText('Nominal', COL_NOMINAL_RIGHT_X, headCenterY)
  ctx.textAlign = 'left'

  y += TABLE_HEAD_H
  ctx.beginPath()
  ctx.moveTo(CONTENT_X, y)
  ctx.lineTo(CONTENT_X + CONTENT_WIDTH, y)
  ctx.strokeStyle = COLORS.borderStrong
  ctx.lineWidth = 1
  ctx.stroke()

  // 4. Baris transaksi (seluruh baris periode aktif)
  if (sorted.length === 0) {
    ctx.font = fontSpec(400, 13)
    ctx.fillStyle = COLORS.textSecondary
    ctx.textAlign = 'center'
    ctx.fillText('Belum ada transaksi pada periode ini.', CONTENT_X + CONTENT_WIDTH / 2, y + EMPTY_ROW_H / 2)
    ctx.textAlign = 'left'
    y += EMPTY_ROW_H
  } else {
    sorted.forEach((t, idx) => {
      const rowCenterY = y + ROW_H / 2
      const metode = METODE_LABEL[t.metode] ?? t.metode

      ctx.textAlign = 'left'
      ctx.font = fontSpec(400, 13)
      ctx.fillStyle = COLORS.textPrimary
      ctx.fillText(formatTanggal(t.tanggal), COL_TANGGAL_X, rowCenterY)

      ctx.fillStyle = COLORS.textSecondary
      ctx.fillText(metode, COL_METODE_X, rowCenterY)

      ctx.textAlign = 'right'
      ctx.font = fontSpec(600, 13)
      ctx.fillStyle = COLORS.textPrimary
      ctx.fillText(formatRupiah(t.nominal), COL_NOMINAL_RIGHT_X, rowCenterY)
      ctx.textAlign = 'left'

      y += ROW_H

      if (idx < sorted.length - 1) {
        ctx.beginPath()
        ctx.moveTo(CONTENT_X, y)
        ctx.lineTo(CONTENT_X + CONTENT_WIDTH, y)
        ctx.strokeStyle = COLORS.border
        ctx.lineWidth = 1
        ctx.stroke()
      }
    })
  }

  // 5. Footer ringkas: hanya Total & total nominal
  ctx.beginPath()
  ctx.moveTo(CONTENT_X, y)
  ctx.lineTo(CONTENT_X + CONTENT_WIDTH, y)
  ctx.strokeStyle = COLORS.borderStrong
  ctx.lineWidth = 1.5
  ctx.stroke()

  const footerCenterY = y + FOOTER_H / 2
  ctx.textAlign = 'left'
  ctx.font = fontSpec(700, 14)
  ctx.fillStyle = COLORS.textPrimary
  ctx.fillText('Total', COL_TANGGAL_X, footerCenterY)

  ctx.textAlign = 'right'
  ctx.font = fontSpec(700, 15)
  ctx.fillStyle = COLORS.brand
  ctx.fillText(formatRupiah(summary.totalNominal), COL_NOMINAL_RIGHT_X, footerCenterY)

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob)
        } else {
          reject(new Error('Gagal membuat file PNG dari Canvas.'))
        }
      },
      'image/png',
    )
  })
}

/** Unduh Blob PNG ke perangkat pengguna. */
export function downloadPngBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Cek apakah browser mendukung Web Share API untuk file PNG. */
export function canSharePngFiles(): boolean {
  if (
    typeof navigator === 'undefined' ||
    typeof navigator.share !== 'function' ||
    typeof navigator.canShare !== 'function' ||
    typeof File === 'undefined'
  ) {
    return false
  }
  try {
    const probe = new File([new Uint8Array([137, 80, 78, 71])], 'riwayat.png', {
      type: 'image/png',
    })
    return navigator.canShare({ files: [probe] })
  } catch {
    return false
  }
}

/** Bagikan file PNG lewat Web Share API jika didukung perangkat. */
export async function sharePngBlob(
  blob: Blob,
  filename: string,
  title: string,
): Promise<'shared' | 'cancelled' | 'unsupported'> {
  if (
    typeof navigator === 'undefined' ||
    typeof navigator.share !== 'function' ||
    typeof navigator.canShare !== 'function' ||
    typeof File === 'undefined'
  ) {
    return 'unsupported'
  }
  const file = new File([blob], filename, { type: 'image/png' })
  if (!navigator.canShare({ files: [file] })) {
    return 'unsupported'
  }
  try {
    await navigator.share({ title, files: [file] })
    return 'shared'
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return 'cancelled'
    }
    throw err
  }
}
