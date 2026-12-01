import { describe, expect, it } from 'vitest'
import type { Taking } from './types'
import { formatRupiah } from './format'
import {
  buildRiwayatPngFilename,
  filterRiwayatByPeriod,
  formatRiwayatPeriodLabel,
  formatRiwayatWhatsAppText,
  slugifyFilenameSegment,
  summarizeRiwayat,
  wrapCanvasText,
} from './riwayatExport'

const makeTaking = (over: Partial<Taking> = {}): Taking => ({
  id: 't1',
  workerId: 'w1',
  tanggal: '2026-11-10',
  nominal: 500_000,
  jenis: 'kasbon',
  keterangan: '',
  metode: 'tunai',
  ...over,
})

const NOV = { year: 2026, month: 11 }
const DES = { year: 2026, month: 12 }

describe('filterRiwayatByPeriod & summarizeRiwayat', () => {
  const sample: Taking[] = [
    makeTaking({ id: 't1', tanggal: '2026-10-31', nominal: 200_000 }),
    makeTaking({ id: 't2', tanggal: '2026-11-01', nominal: 300_000 }),
    makeTaking({ id: 't3', tanggal: '2026-11-30', nominal: 700_000, jenis: 'pelunasan' }),
    makeTaking({ id: 't4', tanggal: '2026-12-01', nominal: 400_000 }),
  ]

  it('menyaring hanya transaksi dalam rentang bulan terpilih (inklusif) terurut terbaru dulu', () => {
    const novRows = filterRiwayatByPeriod(sample, 'month', NOV)
    expect(novRows.map((t) => t.id)).toEqual(['t3', 't2'])
    expect(summarizeRiwayat(novRows)).toEqual({ count: 2, totalNominal: 1_000_000 })
  })

  it('mengembalikan seluruh bulan terurut terbaru dulu saat periode all', () => {
    const allRows = filterRiwayatByPeriod(sample, 'all', NOV)
    expect(allRows.map((t) => t.id)).toEqual(['t4', 't3', 't2', 't1'])
    expect(summarizeRiwayat(allRows)).toEqual({ count: 4, totalNominal: 1_600_000 })
  })

  it('mengembalikan ringkasan nol saat tidak ada transaksi', () => {
    const empty = filterRiwayatByPeriod(sample, 'month', { year: 2026, month: 9 })
    expect(empty).toEqual([])
    expect(summarizeRiwayat(empty)).toEqual({ count: 0, totalNominal: 0 })
  })

  it('menghasilkan label periode yang tepat', () => {
    expect(formatRiwayatPeriodLabel('month', DES)).toBe('Desember 2026')
    expect(formatRiwayatPeriodLabel('all', DES)).toBe('Semua bulan')
  })
})

describe('formatRiwayatWhatsAppText', () => {
  it('menyusun teks WA terstruktur lengkap dengan keterangan opsional dan total', () => {
    const rows: Taking[] = [
      makeTaking({
        id: 't1',
        tanggal: '2026-11-05',
        nominal: 250_000,
        jenis: 'kasbon',
        metode: 'tunai',
        keterangan: '',
      }),
      makeTaking({
        id: 't2',
        tanggal: '2026-11-18',
        nominal: 750_000,
        jenis: 'pelunasan',
        metode: 'transfer',
        keterangan: 'Transfer BCA tengah bulan',
      }),
    ]

    const text = formatRiwayatWhatsAppText(rows, {
      workerName: 'Bu Sari',
      period: 'month',
      monthRef: NOV,
      printedAt: '2026-11-30',
    })

    expect(text).toContain('*Riwayat Pengambilan*')
    expect(text).toContain('ART: Bu Sari')
    expect(text).toContain('Periode: November 2026')
    expect(text).toContain('Tanggal cetak: 30 November 2026')
    expect(text).toContain('1. 18 November 2026 | Pelunasan (Transfer)')
    expect(text).toContain(`Nominal: ${formatRupiah(750_000)}`)
    expect(text).toContain('Keterangan: Transfer BCA tengah bulan')
    expect(text).toContain('2. 5 November 2026 | Kasbon (Tunai)')
    expect(text).toContain(`Nominal: ${formatRupiah(250_000)}`)
    expect(text).toContain('Jumlah transaksi: 2')
    expect(text).toContain(`Total pengambilan: ${formatRupiah(1_000_000)}`)
    // Keterangan kosong tidak memunculkan baris Keterangan untuk item ke-2
    expect(text.match(/Keterangan:/g)?.length).toBe(1)
  })

  it('menyertakan seluruh baris walau lebih dari 10 transaksi (tidak terpotong pagination)', () => {
    const rows = Array.from({ length: 14 }, (_, i) =>
      makeTaking({
        id: `t-${i + 1}`,
        tanggal: `2026-11-${String(i + 1).padStart(2, '0')}`,
        nominal: 100_000,
        metode: 'e-wallet',
        keterangan: `Catatan ke-${i + 1}`,
      }),
    )

    const text = formatRiwayatWhatsAppText(rows, {
      workerName: 'Siti',
      period: 'month',
      monthRef: NOV,
      printedAt: '2026-11-30',
    })

    expect(text).toContain('1. 14 November 2026 | Kasbon (E-wallet)')
    expect(text).toContain('14. 1 November 2026 | Kasbon (E-wallet)')
    expect(text).toContain('Jumlah transaksi: 14')
    expect(text).toContain(`Total pengambilan: ${formatRupiah(1_400_000)}`)
  })
})

describe('slugifyFilenameSegment & buildRiwayatPngFilename', () => {
  it('menghasilkan slug ASCII bersih dari nama dengan spasi, simbol, dan diakritik', () => {
    expect(slugifyFilenameSegment('Bu Sari (Dapur) #1')).toBe('bu-sari-dapur-1')
    expect(slugifyFilenameSegment('Éka   Putrí')).toBe('eka-putri')
    expect(slugifyFilenameSegment('   ***   ')).toBe('art')
  })

  it('membentuk nama file PNG rapi untuk bulan terpilih dan semua bulan', () => {
    expect(buildRiwayatPngFilename('Bu Sari', 'month', NOV)).toBe(
      'riwayat-pengambilan-bu-sari-2026-11.png',
    )
    expect(buildRiwayatPngFilename('Bu Sari', 'all', NOV)).toBe(
      'riwayat-pengambilan-bu-sari-semua-bulan.png',
    )
  })
})

describe('wrapCanvasText', () => {
  // Lebar deterministik 10px per karakter untuk pengujian murni di Node
  const measure10px = (s: string) => s.length * 10

  it('mengembalikan array kosong untuk teks kosong atau spasi saja', () => {
    expect(wrapCanvasText('', 100, measure10px)).toEqual([])
    expect(wrapCanvasText('   \n  ', 100, measure10px)).toEqual([])
  })

  it('membungkus kata sesuai lebar maksimum dan mempertahankan jeda baris eksplisit', () => {
    const lines = wrapCanvasText('Kasbon untuk beli beras dan minyak\nCatatan kedua', 150, measure10px)
    expect(lines).toEqual(['Kasbon untuk', 'beli beras dan', 'minyak', 'Catatan kedua'])
  })

  it('memecah kata tunggal yang melebihi maxWidth agar tidak keluar area canvas', () => {
    const lines = wrapCanvasText('ABCDEFGHIJKL akhir', 50, measure10px)
    expect(lines).toEqual(['ABCDE', 'FGHIJ', 'KL', 'akhir'])
    for (const line of lines) {
      expect(measure10px(line)).toBeLessThanOrEqual(50)
    }
  })
})
