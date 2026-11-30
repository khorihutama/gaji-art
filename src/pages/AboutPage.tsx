import { Link } from '@tanstack/react-router'

const TECH_STACK = [
  { name: 'React 19 + TypeScript + Vite', role: 'Antarmuka dan build aplikasi web' },
  { name: 'TanStack Router', role: 'Routing halaman SPA' },
  { name: 'TanStack Query', role: 'Pengelolaan state dan sinkronisasi data lokal' },
  { name: 'TanStack Form', role: 'Pengelolaan formulir ART dan pengambilan uang' },
  { name: 'TanStack Table', role: 'Tabel riwayat rekap dengan sorting dan pagination' },
  { name: 'Tailwind CSS v4', role: 'Styling responsif mobile-first' },
  { name: 'Zod', role: 'Validasi formulir dan file backup JSON' },
  { name: 'Vitest', role: 'Unit test mesin hitung gaji' },
  { name: 'localStorage', role: 'Penyimpanan data lokal langsung di browser' },
] as const

export default function AboutPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Tentang GajiART</h1>

      <section className="space-y-2 rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="font-bold">Ringkasan aplikasi</h2>
        <p className="text-sm leading-relaxed text-stone-600">
          GajiART adalah kalkulator gaji dan kasbon untuk Asisten Rumah Tangga (ART)
          yang bekerja harian. Aplikasi ini membantu mencatat kehadiran, pengambilan
          kasbon di muka (termasuk sebelum hak gaji terbentuk), serta pelunasan sisa
          gaji secara terpisah.
        </p>
        <p className="text-sm leading-relaxed text-stone-600">
          Bila total pengambilan melebihi hak gaji pada akhir bulan, saldo negatif akan
          otomatis terbawa sebagai hutang ke bulan berikutnya sehingga potongan tetap
          tercatat rapi tanpa perlu dihitung ulang.
        </p>
      </section>

      <section className="space-y-3 rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="font-bold">Cara hitung (ringkas)</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed text-stone-600">
          <li>Tarif harian = gaji bulanan ÷ jumlah hari kalender bulan itu.</li>
          <li>Hari sejak mulai kerja dianggap hadir, kecuali yang ditandai tidak hadir.</li>
          <li>Saldo = total hak gaji − total uang yang sudah diambil (kasbon + pelunasan).</li>
          <li>Saldo negatif di akhir bulan otomatis menjadi hutang di bulan berikutnya.</li>
        </ul>
      </section>

      <section className="space-y-2 rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="font-bold">Privasi & penyimpanan lokal</h2>
        <p className="text-sm leading-relaxed text-stone-600">
          Aplikasi ini berjalan sepenuhnya di perangkat yang dipakai: tanpa login,
          tanpa server, tanpa analitik, dan tanpa pelacak. Seluruh data ART, kehadiran,
          dan pengambilan uang tersimpan lokal di penyimpanan browser (localStorage).
        </p>
        <p className="text-sm leading-relaxed text-stone-600">
          Untuk mencadangkan atau memindahkan data ke perangkat lain, gunakan fitur
          Backup JSON di{' '}
          <Link
            to="/pengaturan"
            className="font-semibold text-emerald-700 underline hover:text-emerald-800"
          >
            halaman Pengaturan
          </Link>
          .
        </p>
      </section>

      <section className="space-y-3 rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="font-bold">Tech stack</h2>
        <dl className="divide-y divide-stone-100 text-sm">
          {TECH_STACK.map((item) => (
            <div
              key={item.name}
              className="flex flex-col gap-0.5 py-2 first:pt-0 last:pb-0 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
            >
              <dt className="font-semibold text-stone-800">{item.name}</dt>
              <dd className="text-stone-600 sm:text-right">{item.role}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="space-y-3 rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="font-bold">Kode sumber & pengembang</h2>
        <div className="flex flex-wrap gap-2">
          <a
            href="https://github.com/khorihutama/gaji-art"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm font-semibold text-stone-800 hover:bg-stone-50 active:bg-stone-100"
          >
            Repositori GitHub (gaji-art)
          </a>
          <a
            href="https://github.com/khorihutama"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50 active:bg-emerald-100"
          >
            Profil GitHub (@khorihutama)
          </a>
        </div>
      </section>
    </div>
  )
}
