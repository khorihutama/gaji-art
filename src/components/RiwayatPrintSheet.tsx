import type { Taking } from '../lib/types'
import { METODE_LABEL, formatRupiah, formatTanggal } from '../lib/format'
import type { MonthRef } from '../lib/payroll'
import { formatRiwayatPeriodLabel, summarizeRiwayat, type RiwayatPeriod } from '../lib/riwayatExport'

interface RiwayatPrintSheetProps {
  takings: readonly Taking[]
  period: RiwayatPeriod
  monthRef: MonthRef
  printedAt: string
}

/**
 * Lembar cetak khusus (hanya muncul pada @media print).
 * Hanya memuat Periode, Tanggal cetak, tabel 3 kolom (Tanggal, Metode, Nominal), dan Total.
 */
export function RiwayatPrintSheet({
  takings,
  period,
  monthRef,
  printedAt,
}: RiwayatPrintSheetProps) {
  const periodLabel = formatRiwayatPeriodLabel(period, monthRef)
  const summary = summarizeRiwayat(takings)

  return (
    <section className="print-only-sheet text-stone-900" aria-label="Lembar cetak riwayat pengambilan">
      <div className="mb-3 space-y-0.5">
        <p className="text-sm font-semibold text-stone-900">Periode: {periodLabel}</p>
        <p className="text-xs text-stone-600">Tanggal cetak: {formatTanggal(printedAt)}</p>
      </div>

      {takings.length === 0 ? (
        <p className="py-6 text-center text-sm text-stone-500">
          Belum ada transaksi pada periode ini.
        </p>
      ) : (
        <table className="w-full table-fixed text-sm">
          <colgroup>
            <col className="w-[42%]" />
            <col className="w-[24%]" />
            <col className="w-[34%]" />
          </colgroup>
          <thead>
            <tr className="border-b-2 border-stone-300 bg-stone-100 text-left">
              <th className="px-2 py-2 font-semibold text-stone-700">Tanggal</th>
              <th className="px-2 py-2 font-semibold text-stone-700">Metode</th>
              <th className="px-2 py-2 text-right font-semibold text-stone-700">Nominal</th>
            </tr>
          </thead>
          <tbody>
            {takings.map((t) => (
              <tr key={t.id} className="border-b border-stone-200">
                <td className="px-2 py-2 align-top text-stone-900">
                  {formatTanggal(t.tanggal)}
                </td>
                <td className="px-2 py-2 align-top text-stone-700">
                  {METODE_LABEL[t.metode] ?? t.metode}
                </td>
                <td className="money whitespace-nowrap px-2 py-2 text-right align-top font-semibold text-stone-900">
                  {formatRupiah(t.nominal)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-stone-300 bg-stone-50">
              <td colSpan={2} className="px-2 py-2.5 font-bold text-stone-900">
                Total
              </td>
              <td className="money whitespace-nowrap px-2 py-2.5 text-right text-base font-bold text-emerald-800">
                {formatRupiah(summary.totalNominal)}
              </td>
            </tr>
          </tfoot>
        </table>
      )}
    </section>
  )
}
