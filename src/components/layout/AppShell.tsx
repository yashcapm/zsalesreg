import { Link, NavLink } from 'react-router-dom'
import {
  Database,
  LayoutDashboard,
  RefreshCw,
  Sparkles,
  Table2,
  Upload,
} from 'lucide-react'
import companyLogo from '@/assets/wellknown-logo.png'
import { APP_NAME, APP_TAGLINE, COMPANY_NAME } from '@/constants'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useSalesData } from '@/context/SalesDataContext'
import { formatInteger } from '@/utils/formatters'

const nav = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/analytics', label: 'Analytics', icon: Sparkles },
  { to: '/data-grid', label: 'Reports', icon: Table2 },
  { to: '/upload', label: 'Data Source', icon: Upload },
]

export function AppShell({ children }: { children: React.ReactNode }) {
  const { filteredRecords, meta, isLoading, loadFromUrl } = useSalesData()

  return (
    <div className="min-h-screen bg-[#F5F7FA]">
      <header className="no-print sticky top-0 z-40 border-b border-[#E5E7EB] bg-white">
        <div className="mx-auto flex max-w-[1800px] items-center justify-between gap-4 px-4 py-3 lg:px-6">
          <Link to="/" className="flex min-w-0 items-center gap-3">
            <img
              src={companyLogo}
              alt={COMPANY_NAME}
              className="h-10 w-auto rounded-lg border border-[#E5E7EB]"
            />
            <div className="hidden min-w-0 border-l border-[#E5E7EB] pl-3 sm:block">
              <div className="truncate text-[15px] font-semibold text-[#1F2937]">{APP_NAME}</div>
              <div className="truncate text-[11px] text-[#6B7280]">
                {COMPANY_NAME} · {APP_TAGLINE}
              </div>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {nav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  cn(
                    'inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition-all',
                    isActive
                      ? 'bg-[#E8F3FC] text-[#0A6ED1]'
                      : 'text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#1F2937]',
                  )
                }
              >
                <item.icon className="h-3.5 w-3.5" />
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-2 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2 text-xs text-[#6B7280] sm:flex">
              <Database className="h-3.5 w-3.5 text-[#0A6ED1]" />
              {isLoading
                ? 'Loading…'
                : meta
                  ? `${formatInteger(filteredRecords.length)} rows`
                  : 'No data'}
            </div>
            <Button
              variant="outline"
              size="icon"
              title="Refresh data"
              disabled={isLoading}
              onClick={() => void loadFromUrl('/data/EXPORT.XLSX')}
            >
              <RefreshCw className={cn('h-4 w-4', isLoading && 'animate-spin')} />
            </Button>
          </div>
        </div>

        <div className="no-print flex gap-1 overflow-x-auto border-t border-[#F3F4F6] px-4 py-2 md:hidden">
          {nav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                cn(
                  'inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-medium',
                  isActive ? 'bg-[#E8F3FC] text-[#0A6ED1]' : 'text-[#6B7280]',
                )
              }
            >
              <item.icon className="h-3 w-3" />
              {item.label}
            </NavLink>
          ))}
        </div>
      </header>

      <main className="mx-auto max-w-[1800px] px-4 py-6 lg:px-6 lg:py-8">{children}</main>
    </div>
  )
}
