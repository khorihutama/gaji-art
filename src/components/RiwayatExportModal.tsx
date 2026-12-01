import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import type { Taking } from '../lib/types'
import { METODE_LABEL, formatRupiah, formatTanggal } from '../lib/format'
import type { MonthRef } from '../lib/payroll'
import { formatRiwayatPeriodLabel, summarizeRiwayat, type RiwayatPeriod } from '../lib/riwayatExport'
import { IconTooltipButton } from './IconTooltipButton'
import {
  CheckIcon,
  CloseIcon,
  CopyIcon,
  ImageDownIcon,
  LoaderIcon,
  PrinterIcon,
  ShareIcon,
} from './icons'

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
 * Mode Rapi: pratinjau penuh khusus screenshot mobile & toolbar ikon tipis.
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
      {/* Toolbar modal 1 baris tipis (tidak ikut tercetak / tergambar di PNG) */}
      <div className="shrink-0 border-b border-stone-200 bg-white px-4 py-2.5 shadow-sm">
        <div className="mx-auto max-w-2xl">
          <div className="flex items-center justify-between gap-2">
            <h2
              id="riwayat-modal-title"
              className="whitespace-nowrap text-sm font-bold text-stone-900 sm:text-base"
            >
              Mode Rapi
            </h2>

            <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
              <IconTooltipButton
                label={exportingPng ? 'Membuat PNG...' : 'Simpan gambar PNG'}
                icon={
                  exportingPng ? (
                    <LoaderIcon className="h-4 w-4" />
                  ) : (
                    <ImageDownIcon className="h-4 w-4" />
                  )
                }
                variant="primary"
                tooltipSide="bottom"
                tooltipAlign="right"
                disabled={isEmpty || exportingPng}
                onClick={onDownloadPng}
              />

              {canSharePng && (
                <IconTooltipButton
                  label="Bagikan gambar"
                  icon={
                    sharingPng ? (
                      <LoaderIcon className="h-4 w-4" />
                    ) : (
                      <ShareIcon className="h-4 w-4" />
                    )
                  }
                  variant="subtle"
                  tooltipSide="bottom"
                  tooltipAlign="right"
                  disabled={isEmpty || sharingPng}
                  onClick={onSharePng}
                />
              )}

              <IconTooltipButton
                label={copied ? 'Tersalin' : 'Salin teks'}
                icon={
                  copied ? (
                    <CheckIcon className="h-4 w-4 text-emerald-700" strokeWidth={2.2} />
                  ) : (
                    <CopyIcon className="h-4 w-4" />
                  )
                }
                variant={copied ? 'subtle' : 'default'}
                tooltipSide="bottom"
                tooltipAlign="right"
                disabled={isEmpty}
                onClick={onCopyText}
              />

              <IconTooltipButton
                label="Cetak / PDF"
                icon={<PrinterIcon className="h-4 w-4" />}
                variant="default"
                tooltipSide="bottom"
                tooltipAlign="right"
                disabled={isEmpty}
                onClick={onPrint}
              />

              <span className="mx-0.5 h-5 w-px bg-stone-200" aria-hidden="true" />

              <IconTooltipButton
                buttonRef={closeBtnRef}
                label="Tutup"
                icon={<CloseIcon className="h-4 w-4" />}
                variant="ghost"
                tooltipSide="bottom"
                tooltipAlign="right"
                onClick={onClose}
              />
            </div>
          </div>

          {feedback && (
            <p
              role="status"
              aria-live="polite"
              className="mt-1.5 text-xs font-medium text-emerald-800"
            >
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
