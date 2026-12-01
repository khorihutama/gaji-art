import type { Taking } from './types'
import { JENIS_LABEL, METODE_LABEL, formatRupiah, formatTanggal } from './format'
import { todayStr } from './payroll'
import {
  formatRiwayatPeriodLabel,
  sortTakingsDesc,
  summarizeRiwayat,
  wrapCanvasText,
  type RiwayatExportMeta,
} from './riwayatExport'

/** Palet hex eksplisit selaras tema emerald/stone GajiART (bebas parsing oklch CSS). */
const COLORS = {
  outerBg: '#f5f5f4',
  cardBg: '#ffffff',
  subtleBg: '#f5f5f4',
  border: '#e7e5e4',
  borderStrong: '#d6d3d1',
  textPrimary: '#1c1917',
  textSecondary: '#57534e',
  textMuted: '#78716c',
  brand: '#047857',
  pelunasanBg: '#ecfdf5',
  pelunasanText: '#065f46',
  kasbonBg: '#fef3c7',
  kasbonText: '#92400e',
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
const MAX_CANVAS_PIXEL_HEIGHT = 14_000

interface MeasuredRow {
  taking: Taking
  indexLabel: string
  dateText: string
  nominalText: string
  jenisLabel: string
  metodeLabel: string
  noteLines: string[]
  height: number
}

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
 * Render seluruh Riwayat Pengambilan periode aktif menjadi Blob PNG memakai HTML5 Canvas 2D.
 * 100% client-side, tanpa request eksternal, retina 2x, tinggi dinamis.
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
  const printedLabel = `Dicetak ${formatTanggal(meta.printedAt ?? todayStr())}`

  // Canvas pengukuran sementara untuk menghitung tinggi dinamis sebelum alokasi penuh
  const measureCanvas = document.createElement('canvas')
  const mctx = measureCanvas.getContext('2d')
  if (!mctx) {
    throw new Error('Browser tidak mendukung Canvas 2D.')
  }

  const measureWith = (font: string) => (text: string) => {
    mctx.font = font
    return mctx.measureText(text).width
  }

  const workerLines = wrapCanvasText(meta.workerName, CONTENT_WIDTH - 86, measureWith(fontSpec(600, 15)))
  const noteFont = fontSpec(400, 12)
  const measureNote = measureWith(noteFont)

  const rows: MeasuredRow[] = sorted.map((t, idx) => {
    const noteLines = t.keterangan.trim()
      ? wrapCanvasText(t.keterangan, CONTENT_WIDTH, measureNote)
      : []
    // Baris 1 (tanggal + nominal): 20px, jarak 6px, baris 2 (chip jenis + metode): 22px, catatan opsional: 6px + 17px/baris, padding atas/bawah: 12px + 12px
    const noteBlock = noteLines.length > 0 ? 6 + noteLines.length * 17 : 0
    const height = 12 + 20 + 6 + 22 + noteBlock + 12
    return {
      taking: t,
      indexLabel: `${idx + 1}.`,
      dateText: formatTanggal(t.tanggal),
      nominalText: formatRupiah(t.nominal),
      jenisLabel: JENIS_LABEL[t.jenis] ?? t.jenis,
      metodeLabel: METODE_LABEL[t.metode] ?? t.metode,
      noteLines,
      height,
    }
  })

  // Hitung tinggi kartu secara deterministik
  const headerTopPad = CARD_PAD
  const titleBlockH = 24 + 4 + Math.max(1, workerLines.length) * 20 + 4 + 18
  const summaryTopGap = 14
  const summaryBoxH = 54
  const listTopGap = 14
  const listTotalH = rows.length > 0 ? rows.reduce((sum, r) => sum + r.height, 0) : 52
  const footerTopGap = 10
  const footerH = 48
  const cardHeight =
    headerTopPad +
    titleBlockH +
    summaryTopGap +
    summaryBoxH +
    listTopGap +
    listTotalH +
    footerTopGap +
    footerH +
    CARD_PAD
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
  ctx.textBaseline = 'top'

  // 1. Latar luar & kartu putih
  ctx.fillStyle = COLORS.outerBg
  ctx.fillRect(0, 0, LOGICAL_WIDTH, logicalHeight)

  drawRoundedRect(ctx, CARD_X, OUTER_PAD, CARD_WIDTH, cardHeight, 16)
  ctx.fillStyle = COLORS.cardBg
  ctx.fill()
  ctx.strokeStyle = COLORS.border
  ctx.lineWidth = 1
  ctx.stroke()

  // 2. Header kartu
  let y = OUTER_PAD + headerTopPad

  // Merek di kanan atas
  ctx.font = fontSpec(700, 14)
  ctx.textAlign = 'right'
  ctx.fillStyle = COLORS.brand
  ctx.fillText('GajiART', CONTENT_X + CONTENT_WIDTH, y + 2)

  // Judul utama kiri
  ctx.textAlign = 'left'
  ctx.font = fontSpec(700, 18)
  ctx.fillStyle = COLORS.textPrimary
  ctx.fillText('Riwayat Pengambilan', CONTENT_X, y)
  y += 24 + 4

  // Nama ART
  ctx.font = fontSpec(600, 15)
  ctx.fillStyle = COLORS.brand
  const renderedWorkerLines = workerLines.length > 0 ? workerLines : [meta.workerName]
  for (const line of renderedWorkerLines) {
    ctx.fillText(line, CONTENT_X, y)
    y += 20
  }
  y += 4

  // Periode & tanggal cetak
  ctx.font = fontSpec(500, 12)
  ctx.fillStyle = COLORS.textSecondary
  ctx.fillText(`Periode: ${periodLabel}`, CONTENT_X, y)
  ctx.textAlign = 'right'
  ctx.font = fontSpec(400, 11)
  ctx.fillStyle = COLORS.textMuted
  ctx.fillText(printedLabel, CONTENT_X + CONTENT_WIDTH, y + 1)
  ctx.textAlign = 'left'
  y += 18

  // 3. Strip ringkasan periode aktif
  y += summaryTopGap
  drawRoundedRect(ctx, CONTENT_X, y, CONTENT_WIDTH, summaryBoxH, 10)
  ctx.fillStyle = COLORS.subtleBg
  ctx.fill()
  ctx.strokeStyle = COLORS.border
  ctx.lineWidth = 1
  ctx.stroke()

  ctx.font = fontSpec(500, 11)
  ctx.fillStyle = COLORS.textMuted
  ctx.fillText('Jumlah transaksi', CONTENT_X + 12, y + 10)
  ctx.font = fontSpec(700, 15)
  ctx.fillStyle = COLORS.textPrimary
  ctx.fillText(`${summary.count} transaksi`, CONTENT_X + 12, y + 26)

  ctx.textAlign = 'right'
  ctx.font = fontSpec(500, 11)
  ctx.fillStyle = COLORS.textMuted
  ctx.fillText('Total pengambilan', CONTENT_X + CONTENT_WIDTH - 12, y + 10)
  ctx.font = fontSpec(700, 15)
  ctx.fillStyle = COLORS.brand
  ctx.fillText(formatRupiah(summary.totalNominal), CONTENT_X + CONTENT_WIDTH - 12, y + 26)
  ctx.textAlign = 'left'

  y += summaryBoxH + listTopGap

  // Garis pembatas atas daftar
  ctx.beginPath()
  ctx.moveTo(CONTENT_X, y)
  ctx.lineTo(CONTENT_X + CONTENT_WIDTH, y)
  ctx.strokeStyle = COLORS.border
  ctx.lineWidth = 1
  ctx.stroke()

  // 4. Daftar seluruh transaksi
  if (rows.length === 0) {
    ctx.font = fontSpec(400, 13)
    ctx.fillStyle = COLORS.textSecondary
    ctx.textAlign = 'center'
    ctx.fillText('Belum ada transaksi pengambilan pada periode ini.', CONTENT_X + CONTENT_WIDTH / 2, y + 18)
    ctx.textAlign = 'left'
    y += 52
  } else {
    rows.forEach((row, idx) => {
      const rowTop = y
      let ry = rowTop + 12

      // Baris 1: nomor + tanggal (kiri) & nominal (kanan)
      ctx.font = fontSpec(600, 13)
      ctx.fillStyle = COLORS.textMuted
      ctx.fillText(row.indexLabel, CONTENT_X, ry)
      const numWidth = ctx.measureText(`${row.indexLabel} `).width

      ctx.font = fontSpec(600, 13)
      ctx.fillStyle = COLORS.textPrimary
      ctx.fillText(row.dateText, CONTENT_X + numWidth, ry)

      ctx.textAlign = 'right'
      ctx.font = fontSpec(700, 14)
      ctx.fillStyle = COLORS.textPrimary
      ctx.fillText(row.nominalText, CONTENT_X + CONTENT_WIDTH, ry - 1)
      ctx.textAlign = 'left'

      ry += 20 + 6

      // Baris 2: chip jenis + teks metode
      const isPelunasan = row.taking.jenis === 'pelunasan'
      ctx.font = fontSpec(600, 11)
      const chipTextW = ctx.measureText(row.jenisLabel).width
      const chipW = chipTextW + 16
      const chipH = 20

      drawRoundedRect(ctx, CONTENT_X, ry, chipW, chipH, 6)
      ctx.fillStyle = isPelunasan ? COLORS.pelunasanBg : COLORS.kasbonBg
      ctx.fill()

      ctx.fillStyle = isPelunasan ? COLORS.pelunasanText : COLORS.kasbonText
      ctx.fillText(row.jenisLabel, CONTENT_X + 8, ry + 4)

      ctx.font = fontSpec(500, 12)
      ctx.fillStyle = COLORS.textSecondary
      ctx.fillText(row.metodeLabel, CONTENT_X + chipW + 10, ry + 3)

      ry += 22

      // Baris 3: keterangan opsional (word-wrap otomatis)
      if (row.noteLines.length > 0) {
        ry += 6
        ctx.font = noteFont
        ctx.fillStyle = COLORS.textSecondary
        for (const line of row.noteLines) {
          ctx.fillText(line, CONTENT_X, ry)
          ry += 17
        }
      }

      y = rowTop + row.height

      // Garis antar-baris
      if (idx < rows.length - 1) {
        ctx.beginPath()
        ctx.moveTo(CONTENT_X, y)
        ctx.lineTo(CONTENT_X + CONTENT_WIDTH, y)
        ctx.strokeStyle = COLORS.border
        ctx.lineWidth = 1
        ctx.stroke()
      }
    })
  }

  // 5. Footer total
  y += footerTopGap
  ctx.beginPath()
  ctx.moveTo(CONTENT_X, y)
  ctx.lineTo(CONTENT_X + CONTENT_WIDTH, y)
  ctx.strokeStyle = COLORS.borderStrong
  ctx.lineWidth = 1.5
  ctx.stroke()

  ctx.font = fontSpec(600, 13)
  ctx.fillStyle = COLORS.textPrimary
  ctx.fillText(`Total (${summary.count} transaksi)`, CONTENT_X, y + 12)

  ctx.textAlign = 'right'
  ctx.font = fontSpec(700, 16)
  ctx.fillStyle = COLORS.brand
  ctx.fillText(formatRupiah(summary.totalNominal), CONTENT_X + CONTENT_WIDTH, y + 10)

  ctx.textAlign = 'left'
  ctx.font = fontSpec(400, 11)
  ctx.fillStyle = COLORS.textMuted
  ctx.fillText(`${printedLabel} · GajiART`, CONTENT_X, y + 34)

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
