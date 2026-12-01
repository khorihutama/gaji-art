import { useEffect, useMemo, useRef, useState } from 'react'
import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table'
import { Link } from '@tanstack/react-router'
import type { Taking, Worker } from '../lib/types'
import {
  absentDateSet,
  monthKey,
  monthlySummary,
  parseDate,
  parseMonthKey,
  todayStr,
} from '../lib/payroll'
import { useAppData, usePersistentState } from '../lib/store'
import {
  JENIS_LABEL,
  METODE_LABEL,
  formatBulan,
  formatRupiah,
  formatTanggal,
} from '../lib/format'
import {
  buildRiwayatPngFilename,
  copyTextToClipboard,
  filterRiwayatByPeriod,
  formatRiwayatPeriodLabel,
  formatRiwayatWhatsAppText,
  summarizeRiwayat,
  type RiwayatPeriod,
} from '../lib/riwayatExport'
import {
  canSharePngFiles,
  downloadPngBlob,
  renderRiwayatPngBlob,
  sharePngBlob,
} from '../lib/riwayatCanvas'
import {
  EmptyState,
  MonthNav,
  StatusChip,
  SummaryRow,
  WorkerSelect,
  ghostBtn,
} from '../components/ui'
import { RiwayatExportModal } from '../components/RiwayatExportModal'
import { RiwayatPrintSheet } from '../components/RiwayatPrintSheet'

const columns: ColumnDef<Taking>[] = [
  {
    accessorKey: 'tanggal',
    header: 'Tanggal',
    cell: (info) => formatTanggal(info.getValue<string>()),
  },
  {
    accessorKey: 'metode',
    header: 'Metode',
    cell: (info) => METODE_LABEL[info.getValue<string>()] ?? info.getValue<string>(),
  },
  {
    accessorKey: 'nominal',
    header: () => <span className="block text-right">Nominal</span>,
    cell: (info) => (
      <span className="money block text-right font-semibold">
        {formatRupiah(info.getValue<number>())}
      </span>
    ),
  },
  {
    accessorKey: 'jenis',
    header: 'Jenis',
    cell: (info) => JENIS_LABEL[info.getValue<string>()] ?? info.getValue<string>(),
  },
  {
    accessorKey: 'keterangan',
    header: 'Keterangan',
    cell: (info) => info.getValue<string>() || '-',
  },
]

const COLUMN_CLASS: Record<string, string> = {
  tanggal: 'whitespace-nowrap',
  metode: 'whitespace-nowrap',
  nominal: 'whitespace-nowrap md:pr-5',
  jenis: 'whitespace-nowrap',
  keterangan: 'break-words [overflow-wrap:anywhere]',
}

function RiwayatTable({
  takings,
  totalWorkerTakings,
  period,
  monthLabel,
  onShowAllMonths,
}: {
  takings: Taking[]
  totalWorkerTakings: number
  period: RiwayatPeriod
  monthLabel: string
  onShowAllMonths: () => void
}) {
  const [sorting, setSorting] = useState<SortingState>([{ id: 'tanggal', desc: true }])
  const table = useReactTable({
    data: takings,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 10 } },
  })

  if (totalWorkerTakings === 0) {
    return (
      <EmptyState title="Belum ada riwayat pengambilan">
        Riwayat kasbon & pelunasan ART ini akan tampil di sini.
      </EmptyState>
    )
  }

  if (takings.length === 0 && period === 'month') {
    return (
      <EmptyState title={`Belum ada pengambilan di ${monthLabel}`}>
        <p>ART ini memiliki {totalWorkerTakings} riwayat pengambilan di bulan lain.</p>
        <button
          type="button"
          onClick={onShowAllMonths}
          className="mt-3 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 active:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
        >
          Lihat semua bulan
        </button>
      </EmptyState>
    )
  }

  const pageRows = table.getRowModel().rows

  return (
    <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
      {/* Tampilan mobile (< md): semua 5 info terbaca jelas tanpa horizontal scroll */}
      <ul className="divide-y divide-stone-100 md:hidden" aria-label="Daftar riwayat pengambilan">
        {pageRows.map((row) => {
          const item = row.original
          const isPelunasan = item.jenis === 'pelunasan'
          const note = item.keterangan.trim()
          return (
            <li key={row.id} className="px-4 py-3">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-sm font-semibold text-stone-900">
                  {formatTanggal(item.tanggal)}
                </span>
                <span className="money shrink-0 text-base font-bold text-stone-900">
                  {formatRupiah(item.nominal)}
                </span>
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <span
                  className={`inline-block rounded-md px-2 py-0.5 text-xs font-semibold ${
                    isPelunasan
                      ? 'bg-emerald-50 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {JENIS_LABEL[item.jenis] ?? item.jenis}
                </span>
                <span className="text-xs font-medium text-stone-600">
                  {METODE_LABEL[item.metode] ?? item.metode}
                </span>
              </div>
              {note && (
                <p className="mt-1.5 break-words [overflow-wrap:anywhere] text-sm text-stone-600">
                  {note}
                </p>
              )}
            </li>
          )
        })}
      </ul>

      {/* Tampilan tablet & desktop (>= md): tabel 5 kolom lengkap */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full table-fixed text-sm">
          <colgroup>
            <col className="w-[21%]" />
            <col className="w-[13%]" />
            <col className="w-[19%]" />
            <col className="w-[13%]" />
            <col className="w-[34%]" />
          </colgroup>
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id} className="border-b border-stone-200 bg-stone-50 text-left">
                {hg.headers.map((header) => (
                  <th
                    key={header.id}
                    className={`px-3 py-2.5 font-semibold text-stone-600 ${COLUMN_CLASS[header.column.id] ?? ''}`}
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {pageRows.map((row) => (
              <tr key={row.id} className="border-b border-stone-100 last:border-0">
                {row.getVisibleCells().map((cell) => (
                  <td
                    key={cell.id}
                    className={`px-3 py-2.5 align-top ${COLUMN_CLASS[cell.column.id] ?? ''}`}
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {table.getPageCount() > 1 && (
        <div className="border-t border-stone-100 px-3 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              className={`${ghostBtn} min-h-[44px] disabled:opacity-50`}
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
            >
              ‹ Sebelumnya
            </button>
            <span className="text-center text-xs text-stone-500 sm:text-sm">
              Halaman {table.getState().pagination.pageIndex + 1} dari {table.getPageCount()}
            </span>
            <button
              type="button"
              className={`${ghostBtn} min-h-[44px] disabled:opacity-50`}
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
            >
              Berikutnya ›
            </button>
          </div>
          <p className="mt-1.5 text-center text-xs text-stone-500">
            Seluruh {takings.length} transaksi periode aktif tetap disertakan saat salin, simpan
            PNG, Mode Rapi, atau cetak.
          </p>
        </div>
      )}
    </div>
  )
}

export default function RekapPage() {
  const data = useAppData()
  const today = todayStr()
  const [workerId, setWorkerId] = usePersistentState('gaji-art:workerId', '')
  const [bulanKey, setBulanKey] = usePersistentState(
    'gaji-art:month',
    monthKey(parseDate(today)),
  )
  const [period, setPeriod] = useState<RiwayatPeriod>('month')
  const [modalOpen, setModalOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const [exportingPng, setExportingPng] = useState(false)
  const [sharingPng, setSharingPng] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)
  const copyTimerRef = useRef<number | null>(null)
  const feedbackTimerRef = useRef<number | null>(null)

  const canSharePng = useMemo(() => canSharePngFiles(), [])
  const ref = parseMonthKey(bulanKey)

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current)
      if (feedbackTimerRef.current !== null) window.clearTimeout(feedbackTimerRef.current)
    }
  }, [])

  const worker: Worker | undefined =
    data.workers.find((w) => w.id === workerId) ?? data.workers[0]

  const workerTakings = useMemo(
    () => (worker ? data.takings.filter((t) => t.workerId === worker.id) : []),
    [data.takings, worker],
  )

  const filteredTakings = useMemo(
    () => filterRiwayatByPeriod(workerTakings, period, ref),
    [workerTakings, period, ref],
  )

  const riwayatSummary = useMemo(() => summarizeRiwayat(filteredTakings), [filteredTakings])

  const showTransientFeedback = (message: string) => {
    setFeedback(message)
    if (feedbackTimerRef.current !== null) window.clearTimeout(feedbackTimerRef.current)
    feedbackTimerRef.current = window.setTimeout(() => {
      setFeedback(null)
    }, 3500)
  }

  if (data.workers.length === 0 || !worker) {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-bold">Rekap</h1>
        <EmptyState title="Belum ada data ART">
          Tambahkan data ART dulu untuk melihat rekap gajinya.{' '}
          <Link to="/art" className="font-semibold text-emerald-700 underline">
            Ke halaman ART →
          </Link>
        </EmptyState>
      </div>
    )
  }

  const absentSet = absentDateSet(data.absences, worker.id)
  const s = monthlySummary(worker, absentSet, data.takings, ref, today)
  const monthLabel = formatBulan(ref)
  const periodLabel = formatRiwayatPeriodLabel(period, ref)
  const isPeriodEmpty = filteredTakings.length === 0

  const exportMeta = {
    workerName: worker.nama,
    period,
    monthRef: ref,
    printedAt: today,
  }

  const handleCopyText = async () => {
    if (isPeriodEmpty) return
    const text = formatRiwayatWhatsAppText(filteredTakings, exportMeta)
    const ok = await copyTextToClipboard(text)
    if (ok) {
      setCopied(true)
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current)
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 2200)
      showTransientFeedback(`Teks ${filteredTakings.length} transaksi siap tempel di WhatsApp.`)
    } else {
      showTransientFeedback('Gagal menyalin teks. Coba buka Mode Rapi atau Cetak / PDF.')
    }
  }

  const handleDownloadPng = async () => {
    if (isPeriodEmpty || exportingPng) return
    setExportingPng(true)
    try {
      const blob = await renderRiwayatPngBlob(filteredTakings, exportMeta)
      const filename = buildRiwayatPngFilename(worker.nama, period, ref)
      downloadPngBlob(blob, filename)
      showTransientFeedback(`Gambar disimpan: ${filename}`)
    } catch {
      showTransientFeedback('Gagal membuat gambar PNG di browser ini.')
    } finally {
      setExportingPng(false)
    }
  }

  const handleSharePng = async () => {
    if (isPeriodEmpty || sharingPng) return
    setSharingPng(true)
    try {
      const blob = await renderRiwayatPngBlob(filteredTakings, exportMeta)
      const filename = buildRiwayatPngFilename(worker.nama, period, ref)
      const title = `Riwayat Pengambilan ${worker.nama} (${periodLabel})`
      const result = await sharePngBlob(blob, filename, title)
      if (result === 'shared') {
        showTransientFeedback('Gambar riwayat berhasil dibagikan.')
      } else if (result === 'unsupported') {
        downloadPngBlob(blob, filename)
        showTransientFeedback(`Berbagi langsung tidak didukung. Gambar disimpan: ${filename}`)
      }
    } catch {
      showTransientFeedback('Gagal membagikan gambar. Coba gunakan Simpan PNG.')
    } finally {
      setSharingPng(false)
    }
  }

  const handlePrint = () => {
    if (isPeriodEmpty) return
    window.print()
  }

  return (
    <div className="space-y-4">
      <h1 className="no-print text-xl font-bold">Rekap Gaji</h1>

      <div className="no-print space-y-4">
        <WorkerSelect workers={data.workers} value={worker.id} onChange={setWorkerId} />
        <MonthNav value={ref} onChange={(r) => setBulanKey(monthKey(r))} />
      </div>

      <section className="no-print rounded-2xl bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="font-bold">Ringkasan {worker.nama}</h2>
          <StatusChip balance={s.closingBalance} />
        </div>
        <div className="mt-1 divide-y divide-stone-100">
          <SummaryRow
            label="Saldo awal bulan (terbawa)"
            value={formatRupiah(s.openingBalance)}
            valueClass={s.openingBalance < 0 ? 'text-red-600' : undefined}
          />
          <SummaryRow
            label={`Hak gaji bulan ini (${s.presentDays} hari hadir, ${s.absentDays} tidak hadir)`}
            value={formatRupiah(s.accrued)}
          />
          <SummaryRow label="Diambil bulan ini" value={formatRupiah(s.taken)} />
          <SummaryRow
            label="Saldo akhir bulan"
            value={formatRupiah(s.closingBalance)}
            strong
            valueClass={s.closingBalance < 0 ? 'text-red-600' : 'text-emerald-700'}
          />
        </div>
        {s.closingBalance < 0 && (
          <p className="mt-2 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
            Saldo negatif: hutang {formatRupiah(-s.closingBalance)} otomatis terbawa
            dan mengurangi hak gaji bulan berikutnya.
          </p>
        )}
      </section>

      <section className="no-print space-y-3">
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-bold text-stone-900">Riwayat Pengambilan</h2>
              <p className="mt-0.5 text-sm text-stone-600">
                {worker.nama} · {periodLabel}
              </p>
            </div>

            <div
              role="group"
              aria-label="Filter periode riwayat pengambilan"
              className="grid grid-cols-2 gap-1 rounded-xl bg-stone-100 p-1 sm:inline-flex"
            >
              <button
                type="button"
                aria-pressed={period === 'month'}
                onClick={() => setPeriod('month')}
                className={`min-h-[44px] rounded-lg px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
                  period === 'month'
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'text-stone-700 hover:bg-stone-200/70'
                }`}
              >
                Bulan terpilih
              </button>
              <button
                type="button"
                aria-pressed={period === 'all'}
                onClick={() => setPeriod('all')}
                className={`min-h-[44px] rounded-lg px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
                  period === 'all'
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'text-stone-700 hover:bg-stone-200/70'
                }`}
              >
                Semua bulan
              </button>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm">
            <span className="text-stone-600">
              Periode aktif: <strong className="text-stone-900">{riwayatSummary.count} transaksi</strong>
            </span>
            <span className="text-stone-600">
              Total:{' '}
              <strong className="money text-emerald-800">
                {formatRupiah(riwayatSummary.totalNominal)}
              </strong>
            </span>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              disabled={isPeriodEmpty}
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-emerald-700 px-3.5 py-2 text-sm font-semibold text-white hover:bg-emerald-800 active:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:opacity-50"
            >
              Mode Rapi
            </button>
            <button
              type="button"
              onClick={handleCopyText}
              disabled={isPeriodEmpty}
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm font-semibold text-stone-800 hover:bg-stone-100 active:bg-stone-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:opacity-50"
            >
              {copied ? 'Tersalin ✓' : 'Salin Teks'}
            </button>
            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={isPeriodEmpty || exportingPng}
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm font-semibold text-stone-800 hover:bg-stone-100 active:bg-stone-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:opacity-50"
            >
              {exportingPng ? 'Membuat PNG...' : 'Simpan PNG'}
            </button>
            <button
              type="button"
              onClick={handlePrint}
              disabled={isPeriodEmpty}
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm font-semibold text-stone-800 hover:bg-stone-100 active:bg-stone-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:opacity-50"
            >
              Cetak / PDF
            </button>
          </div>

          {feedback && (
            <p
              role="status"
              aria-live="polite"
              className="mt-2.5 text-xs font-medium text-emerald-800"
            >
              {feedback}
            </p>
          )}
        </div>

        <RiwayatTable
          key={`${worker.id}:${period}:${bulanKey}`}
          takings={filteredTakings}
          totalWorkerTakings={workerTakings.length}
          period={period}
          monthLabel={monthLabel}
          onShowAllMonths={() => setPeriod('all')}
        />
      </section>

      <RiwayatExportModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        takings={filteredTakings}
        workerName={worker.nama}
        period={period}
        monthRef={ref}
        printedAt={today}
        copied={copied}
        exportingPng={exportingPng}
        sharingPng={sharingPng}
        canSharePng={canSharePng}
        feedback={feedback}
        onCopyText={handleCopyText}
        onDownloadPng={handleDownloadPng}
        onSharePng={handleSharePng}
        onPrint={handlePrint}
      />

      <RiwayatPrintSheet
        takings={filteredTakings}
        workerName={worker.nama}
        period={period}
        monthRef={ref}
        printedAt={today}
      />
    </div>
  )
}
