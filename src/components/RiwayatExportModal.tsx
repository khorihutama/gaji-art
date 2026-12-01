import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import type { Taking } from '../lib/types'
import { JENIS_LABEL, METODE_LABEL, formatRupiah, formatTanggal } from '../lib/format'
import type { MonthRef } from '../lib/payroll'
import { formatRiwayatPeriodLabel, summarizeRiwayat, type RiwayatPeriod } from '../lib/riwayatExport'

interface RiwayatExportModalProps {
  open: boolean
  onClose: () => void
  takings: readonly Taking[]
  workerName: string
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
 * Dirender lewat portal ke document.body agar bebas dari header app dan navigasi bawah.
 */
export function RiwayatExportModal({
  open,
  onClose,
  takings,
  workerName,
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
          className="mx-auto w-full max-w-md rounded-2xl border border-stone-200 bg-white p-5 text-stone-900 shadow-sm sm:shadow-lg"
        >
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-lg font-bold tracking-tight text-stone-900">
                Riwayat Pengambilan
              </h3>
              <span className="shrink-0 text-sm font-bold text-emerald-800">GajiART</span>
            </div>
            <p className="mt-1 break-words text-base font-semibold text-emerald-800">
              {workerName}
            </p>
            <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-xs">
              <span className="font-medium text-stone-600">Periode: {periodLabel}</span>
              <span className="text-stone-500">Dicetak {formatTanggal(printedAt)}</span>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5">
            <div>
              <p className="text-xs text-stone-500">Jumlah transaksi</p>
              <p className="text-sm font-bold text-stone-900">{summary.count} transaksi</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-stone-500">Total pengambilan</p>
              <p className="money text-sm font-bold text-emerald-800">
                {formatRupiah(summary.totalNominal)}
              </p>
            </div>
          </div>

          <div className="mt-4 divide-y divide-stone-200 border-t border-stone-200">
            {takings.map((t, index) => {
              const isPelunasan = t.jenis === 'pelunasan'
              const note = t.keterangan.trim()
              return (
                <div key={t.id} className="py-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="text-sm font-semibold text-stone-900">
                      <span className="mr-1.5 text-stone-500">{index + 1}.</span>
                      {formatTanggal(t.tanggal)}
                    </p>
                    <p className="money shrink-0 text-sm font-bold text-stone-900">
                      {formatRupiah(t.nominal)}
                    </p>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-block rounded-md px-2 py-0.5 text-xs font-semibold ${
                        isPelunasan
                          ? 'bg-emerald-50 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {JENIS_LABEL[t.jenis] ?? t.jenis}
                    </span>
                    <span className="text-xs font-medium text-stone-600">
                      {METODE_LABEL[t.metode] ?? t.metode}
                    </span>
                  </div>
                  {note && (
                    <p className="mt-1.5 break-words text-xs leading-relaxed text-stone-600">
                      {note}
                    </p>
                  )}
                </div>
              )
            })}
          </div>

          <div className="mt-2 border-t-2 border-stone-300 pt-3">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-sm font-semibold text-stone-900">
                Total ({summary.count} transaksi)
              </span>
              <span className="money text-base font-bold text-emerald-800">
                {formatRupiah(summary.totalNominal)}
              </span>
            </div>
            <p className="mt-1.5 text-[11px] text-stone-500">
              Dicetak {formatTanggal(printedAt)} · GajiART
            </p>
          </div>
        </article>
      </div>
    </div>
  )

  return createPortal(modalNode, document.body)
}
