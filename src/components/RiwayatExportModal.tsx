import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import type { Taking } from '../lib/types'
import { METODE_LABEL, formatRupiah, formatTanggal } from '../lib/format'
import type { MonthRef } from '../lib/payroll'
import { formatRiwayatPeriodLabel, summarizeRiwayat, type RiwayatPeriod } from '../lib/riwayatExport'

interface RiwayatExportModalProps {
  open: boolean
  onClose: () => void
  takings: readonly Taking[]
  period: RiwayatPeriod
  monthRef: MonthRef
  printedAt: string
  copied: boolean
  exportingPng: boolean
  sharingPng: boolean
  canSharePng: boolean
  feedback: string | null
  onCopyText: () => void
  onDownloadPng: () => void
  onSharePng: () => void
  onPrint: () => void
}

/**
 * Mode Rapi: pratinjau penuh khusus screenshot mobile & aksi ekspor cepat.
 * Kartu pratinjau hanya memuat Periode, Tanggal cetak, tabel 3 kolom (Tanggal, Metode, Nominal),
 * dan baris Total.
 */
export function RiwayatExportModal({
  open,
  onClose,
  takings,
  period,
  monthRef,
  printedAt,
  copied,
  exportingPng,
  sharingPng,
  canSharePng,
  feedback,
  onCopyText,
  onDownloadPng,
  onSharePng,
  onPrint,
}: RiwayatExportModalProps) {
  const closeBtnRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeBtnRef.current?.focus()

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [open, onClose])

  if (!open || typeof document === 'undefined') return null

  const periodLabel = formatRiwayatPeriodLabel(period, monthRef)
  const summary = summarizeRiwayat(takings)
  const isEmpty = takings.length === 0
  const toolbarGridClass = canSharePng
    ? 'grid grid-cols-2 gap-2 sm:flex sm:flex-wrap'
    : 'grid grid-cols-3 gap-2 sm:flex sm:flex-wrap'

  const modalNode = (
    <div
      className="no-print fixed inset-0 z-50 flex h-dvh w-screen flex-col bg-stone-100 sm:bg-stone-950/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="riwayat-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      {/* Toolbar modal (tidak ikut tercetak / tergambar di PNG) */}
      <div className="shrink-0 border-b border-stone-200 bg-white px-4 py-3 shadow-sm">
        <div className="mx-auto max-w-2xl space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 id="riwayat-modal-title" className="text-base font-bold text-stone-900">
                Mode Rapi (Siap Screenshot)
              </h2>
              <p className="text-xs text-stone-500">
                Seluruh {summary.count} transaksi periode aktif tampil tanpa potongan halaman.
              </p>
            </div>
            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
            >
              Tutup
            </button>
          </div>

          <div className={toolbarGridClass}>
            <button
              type="button"
              onClick={onDownloadPng}
              disabled={isEmpty || exportingPng}
              className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-xl bg-emerald-700 px-2.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 active:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:opacity-50 sm:px-3.5 sm:text-sm"
            >
              {exportingPng ? 'Membuat...' : 'Simpan PNG'}
            </button>

            {canSharePng && (
              <button
                type="button"
                onClick={onSharePng}
                disabled={isEmpty || sharingPng}
                className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-xl border border-emerald-700 bg-emerald-50 px-2.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:opacity-50 sm:px-3.5 sm:text-sm"
              >
                {sharingPng ? 'Menyiapkan...' : 'Bagikan'}
              </button>
            )}

            <button
              type="button"
              onClick={onCopyText}
              disabled={isEmpty}
              className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-xl border border-stone-300 bg-white px-2.5 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:opacity-50 sm:px-3.5 sm:text-sm"
            >
              {copied ? 'Tersalin ✓' : 'Salin Teks'}
            </button>

            <button
              type="button"
              onClick={onPrint}
              disabled={isEmpty}
              className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-xl border border-stone-300 bg-white px-2.5 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:opacity-50 sm:px-3.5 sm:text-sm"
            >
              Cetak / PDF
            </button>
          </div>

          {feedback && (
            <p role="status" aria-live="polite" className="text-xs font-medium text-emerald-800">
              {feedback}
            </p>
          )}
        </div>
      </div>

      {/* Area pratinjau kartu bersih siap screenshot */}
      <div
        className="flex-1 overflow-y-auto px-3 pt-4 pb-8 sm:px-4 sm:py-6"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose()
        }}
      >
        <article
          data-testid="riwayat-clean-card"
          className="mx-auto w-full max-w-md rounded-2xl border border-stone-200 bg-white p-4 text-stone-900 shadow-sm sm:p-5 sm:shadow-lg"
        >
          <div className="mb-3 space-y-0.5">
            <p className="text-sm font-semibold text-stone-900">Periode: {periodLabel}</p>
            <p className="text-xs text-stone-600">Tanggal cetak: {formatTanggal(printedAt)}</p>
          </div>

          <table className="w-full table-fixed text-xs sm:text-sm">
            <colgroup>
              <col className="w-[45%]" />
              <col className="w-[22%]" />
              <col className="w-[33%]" />
            </colgroup>
            <thead>
              <tr className="border-b border-stone-300 bg-stone-50 text-left">
                <th className="px-1.5 py-2 font-semibold text-stone-600 sm:px-2">Tanggal</th>
                <th className="px-1.5 py-2 font-semibold text-stone-600 sm:px-2">Metode</th>
                <th className="px-1.5 py-2 text-right font-semibold text-stone-600 sm:px-2">
                  Nominal
                </th>
              </tr>
            </thead>
            <tbody>
              {takings.map((t) => (
                <tr key={t.id} className="border-b border-stone-100 last:border-0">
                  <td className="whitespace-nowrap px-1.5 py-2 text-stone-900 sm:px-2">
                    {formatTanggal(t.tanggal)}
                  </td>
                  <td className="whitespace-nowrap px-1.5 py-2 text-stone-600 sm:px-2">
                    {METODE_LABEL[t.metode] ?? t.metode}
                  </td>
                  <td className="money whitespace-nowrap px-1.5 py-2 text-right font-semibold text-stone-900 sm:px-2">
                    {formatRupiah(t.nominal)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-stone-300">
                <td colSpan={2} className="px-1.5 pt-3 pb-1 text-sm font-bold text-stone-900 sm:px-2">
                  Total
                </td>
                <td className="money whitespace-nowrap px-1.5 pt-3 pb-1 text-right text-sm font-bold text-emerald-800 sm:px-2 sm:text-base">
                  {formatRupiah(summary.totalNominal)}
                </td>
              </tr>
            </tfoot>
          </table>
        </article>
      </div>
    </div>
  )

  return createPortal(modalNode, document.body)
}
