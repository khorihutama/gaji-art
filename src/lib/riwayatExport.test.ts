import { describe, expect, it } from 'vitest'
import type { Taking } from './types'
import { formatRupiah } from './format'
import {
  buildRiwayatPngFilename,
  filterRiwayatByPeriod,
  formatRiwayatPeriodLabel,
  formatRiwayatWhatsAppText,
  summarizeRiwayat,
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
  it('menyusun teks ringkas hanya Periode, Tanggal cetak, 3 kolom, dan Total tanpa kop/merek/nama/jenis/keterangan', () => {
    const rows: Taking[] = [
      makeTaking({
        id: 't1',
        tanggal: '2026-11-05',
        nominal: 250_000,
        jenis: 'kasbon',
        metode: 'tunai',
        keterangan: 'Catatan rahasia kasbon',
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
      period: 'month',
      monthRef: NOV,
      printedAt: '2026-11-30',
    })

    const lines = text.split('\n')
    expect(lines).toEqual([
      'Periode: November 2026',
      'Tanggal cetak: 30 November 2026',
      '------------------------',
      `18 November 2026 | Transfer | ${formatRupiah(750_000)}`,
      `5 November 2026 | Tunai | ${formatRupiah(250_000)}`,
      '------------------------',
      `Total: ${formatRupiah(1_000_000)}`,
    ])

    expect(text).not.toContain('GajiART')
    expect(text).not.toContain('Riwayat Pengambilan')
    expect(text).not.toContain('ART:')
    expect(text).not.toContain('Bu Sari')
    expect(text).not.toContain('Kasbon')
    expect(text).not.toContain('Pelunasan')
    expect(text).not.toContain('Catatan rahasia kasbon')
    expect(text).not.toContain('Transfer BCA tengah bulan')
    expect(text).not.toContain('Jumlah transaksi')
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
      period: 'month',
      monthRef: NOV,
      printedAt: '2026-11-30',
    })

    expect(text).toContain(`14 November 2026 | E-wallet | ${formatRupiah(100_000)}`)
    expect(text).toContain(`1 November 2026 | E-wallet | ${formatRupiah(100_000)}`)
    expect(text).toContain(`Total: ${formatRupiah(1_400_000)}`)
    expect(text).not.toContain('Catatan ke-')
    expect(text).not.toContain('1. ')
  })
})

describe('buildRiwayatPngFilename', () => {
  it('membentuk nama file PNG ringkas tanpa nama ART untuk bulan terpilih dan semua bulan', () => {
    expect(buildRiwayatPngFilename('month', NOV)).toBe('riwayat-pengambilan-2026-11.png')
    expect(buildRiwayatPngFilename('all', NOV)).toBe('riwayat-pengambilan-semua-bulan.png')
  })
})
