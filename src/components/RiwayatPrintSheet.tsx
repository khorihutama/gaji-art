import type { Taking } from '../lib/types'
import { JENIS_LABEL, METODE_LABEL, formatRupiah, formatTanggal } from '../lib/format'
import type { MonthRef } from '../lib/payroll'
import { formatRiwayatPeriodLabel, summarizeRiwayat, type RiwayatPeriod } from '../lib/riwayatExport'

interface RiwayatPrintSheetProps {
  takings: readonly Taking[]
  workerName: string
  period: RiwayatPeriod
  monthRef: MonthRef
  printedAt: string
}

/**
 * Lembar cetak khusus (hanya muncul pada @media print).
 * Merender seluruh baris Riwayat Pengambilan periode aktif dengan semua kolom, tanpa pagination.
 */
export function RiwayatPrintSheet({
  takings,
  workerName,
  period,
  monthRef,
  printedAt,
}: RiwayatPrintSheetProps) {
  const periodLabel = formatRiwayatPeriodLabel(period, monthRef)
  const summary = summarizeRiwayat(takings)

  return (
    <section className="print-only-sheet text-stone-900" aria-label="Lembar cetak riwayat pengambilan">
      <div className="mb-4 flex items-start justify-between gap-4 border-b border-stone-300 pb-3">
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-stone-900">Riwayat Pengambilan</h1>
          <p className="mt-0.5 break-words [overflow-wrap:anywhere] text-base font-semibold text-emerald-800">
            {workerName}
          </p>
          <p className="mt-0.5 text-sm text-stone-600">Periode: {periodLabel}</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-sm font-bold text-emerald-800">GajiART</p>
          <p className="mt-0.5 text-xs text-stone-500">Dicetak: {formatTanggal(printedAt)}</p>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-sm">
        <span>
          Jumlah transaksi: <strong>{summary.count}</strong>
        </span>
        <span>
          Total pengambilan:{' '}
          <strong className="money text-emerald-800">{formatRupiah(summary.totalNominal)}</strong>
        </span>
      </div>

      {takings.length === 0 ? (
        <p className="py-6 text-center text-sm text-stone-500">
          Belum ada transaksi pengambilan pada periode ini.
        </p>
      ) : (
        <table className="w-full table-fixed text-xs sm:text-sm">
          <colgroup>
            <col className="w-[6%]" />
            <col className="w-[18%]" />
            <col className="w-[12%]" />
            <col className="w-[11%]" />
            <col className="w-[35%]" />
            <col className="w-[18%]" />
          </colgroup>
          <thead>
            <tr className="border-b-2 border-stone-300 bg-stone-100 text-left">
              <th className="px-1.5 py-2 font-semibold text-stone-700 [overflow-wrap:anywhere] sm:px-2">
                No
              </th>
              <th className="px-1.5 py-2 font-semibold text-stone-700 [overflow-wrap:anywhere] sm:px-2">
                Tanggal
              </th>
              <th className="px-1.5 py-2 font-semibold text-stone-700 [overflow-wrap:anywhere] sm:px-2">
                Jenis
              </th>
              <th className="px-1.5 py-2 font-semibold text-stone-700 [overflow-wrap:anywhere] sm:px-2">
                Metode
              </th>
              <th className="px-1.5 py-2 font-semibold text-stone-700 [overflow-wrap:anywhere] sm:px-2">
                Keterangan
              </th>
              <th className="px-1.5 py-2 text-right font-semibold text-stone-700 [overflow-wrap:anywhere] sm:px-2">
                Nominal
              </th>
            </tr>
          </thead>
          <tbody>
            {takings.map((t, index) => (
              <tr key={t.id} className="border-b border-stone-200">
                <td className="px-1.5 py-2 align-top text-stone-500 [overflow-wrap:anywhere] sm:px-2">
                  {index + 1}
                </td>
                <td className="px-1.5 py-2 align-top [overflow-wrap:anywhere] sm:px-2">
                  {formatTanggal(t.tanggal)}
                </td>
                <td className="px-1.5 py-2 align-top [overflow-wrap:anywhere] sm:px-2">
                  {JENIS_LABEL[t.jenis] ?? t.jenis}
                </td>
                <td className="px-1.5 py-2 align-top [overflow-wrap:anywhere] sm:px-2">
                  {METODE_LABEL[t.metode] ?? t.metode}
                </td>
                <td className="break-words px-1.5 py-2 align-top text-stone-700 [overflow-wrap:anywhere] sm:px-2">
                  {t.keterangan.trim() || '-'}
                </td>
                <td className="money px-1.5 py-2 text-right align-top font-semibold [overflow-wrap:anywhere] sm:px-2">
                  {formatRupiah(t.nominal)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-stone-300 bg-stone-50">
              <td colSpan={5} className="px-1.5 py-2.5 font-semibold text-stone-900 sm:px-2">
                Total ({summary.count} transaksi)
              </td>
              <td className="money px-1.5 py-2.5 text-right text-sm font-bold text-emerald-800 [overflow-wrap:anywhere] sm:px-2 sm:text-base">
                {formatRupiah(summary.totalNominal)}
              </td>
            </tr>
          </tfoot>
        </table>
      )}
    </section>
  )
}
