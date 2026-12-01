import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  Link,
  Outlet,
  RouterProvider,
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router'
import './index.css'
import {
  CalendarIcon,
  HomeIcon,
  ReceiptIcon,
  SlidersIcon,
  UsersIcon,
  WalletIcon,
} from './components/icons'
import DashboardPage from './pages/DashboardPage'
import ArtPage from './pages/ArtPage'
import KehadiranPage from './pages/KehadiranPage'
import PengambilanPage from './pages/PengambilanPage'
import RekapPage from './pages/RekapPage'
import PengaturanPage from './pages/PengaturanPage'
import AboutPage from './pages/AboutPage'

const NAV = [
  { to: '/', label: 'Dashboard', Icon: HomeIcon },
  { to: '/art', label: 'ART', Icon: UsersIcon },
  { to: '/kehadiran', label: 'Kehadiran', Icon: CalendarIcon },
  { to: '/pengambilan', label: 'Ambil Uang', Icon: WalletIcon },
  { to: '/rekap', label: 'Rekap', Icon: ReceiptIcon },
  { to: '/pengaturan', label: 'Atur', Icon: SlidersIcon },
] as const

function RootLayout() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col">
      <header className="sticky top-0 z-20 border-b border-stone-200 bg-white/95 backdrop-blur">
        <div className="flex items-center justify-between gap-2 px-4 py-3">
          <Link to="/" className="shrink-0 text-lg font-bold tracking-tight">
            Gaji<span className="text-emerald-700">ART</span>
          </Link>
          <nav className="hidden items-center gap-0.5 md:flex" aria-label="Navigasi utama">
            {NAV.map(({ to, label, Icon }) => (
              <Link
                key={to}
                to={to}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-sm font-medium transition-colors"
                inactiveProps={{ className: 'text-stone-600 hover:bg-stone-100 hover:text-stone-900' }}
                activeProps={{ className: 'bg-emerald-50 text-emerald-800' }}
                activeOptions={{ exact: to === '/' }}
              >
                {({ isActive }) => (
                  <>
                    <Icon className="h-4 w-4 shrink-0" strokeWidth={isActive ? 2 : 1.75} />
                    <span>{label}</span>
                  </>
                )}
              </Link>
            ))}
            <Link
              to="/about"
              className="whitespace-nowrap rounded-full px-2.5 py-1.5 text-sm font-medium transition-colors"
              inactiveProps={{ className: 'text-stone-600 hover:bg-stone-100 hover:text-stone-900' }}
              activeProps={{ className: 'bg-emerald-50 text-emerald-800' }}
            >
              About
            </Link>
          </nav>
          <Link
            to="/about"
            className="inline-flex min-h-[36px] shrink-0 items-center rounded-full px-3 py-1.5 text-sm font-medium md:hidden"
            inactiveProps={{ className: 'text-stone-600 hover:bg-stone-100 active:bg-stone-200' }}
            activeProps={{ className: 'bg-emerald-50 text-emerald-800' }}
          >
            About
          </Link>
        </div>
      </header>

      <main className="flex-1 px-4 pt-4 pb-24 md:pb-8">
        <Outlet />
      </main>

      {/* Navigasi bawah khusus mobile */}
      <nav
        aria-label="Navigasi bawah"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-stone-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <div className="mx-auto grid max-w-3xl grid-cols-6">
          {NAV.map(({ to, label, Icon }) => (
            <Link
              key={to}
              to={to}
              className="flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] leading-tight transition-colors"
              inactiveProps={{ className: 'font-medium text-stone-500' }}
              activeProps={{ className: 'font-semibold text-emerald-700' }}
              activeOptions={{ exact: to === '/' }}
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`inline-flex items-center justify-center rounded-full px-2.5 py-0.5 transition-colors ${
                      isActive ? 'bg-emerald-50 text-emerald-700' : 'text-stone-500'
                    }`}
                  >
                    <Icon className="h-5 w-5" strokeWidth={isActive ? 2.1 : 1.75} />
                  </span>
                  <span className="truncate">{label}</span>
                </>
              )}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  )
}

const rootRoute = createRootRoute({ component: RootLayout })

const routes = [
  createRoute({ getParentRoute: () => rootRoute, path: '/', component: DashboardPage }),
  createRoute({ getParentRoute: () => rootRoute, path: '/art', component: ArtPage }),
  createRoute({ getParentRoute: () => rootRoute, path: '/kehadiran', component: KehadiranPage }),
  createRoute({ getParentRoute: () => rootRoute, path: '/pengambilan', component: PengambilanPage }),
  createRoute({ getParentRoute: () => rootRoute, path: '/rekap', component: RekapPage }),
  createRoute({ getParentRoute: () => rootRoute, path: '/pengaturan', component: PengaturanPage }),
  createRoute({ getParentRoute: () => rootRoute, path: '/about', component: AboutPage }),
]

const routeTree = rootRoute.addChildren(routes)
const router = createRouter({ routeTree })
const queryClient = new QueryClient()

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
)
