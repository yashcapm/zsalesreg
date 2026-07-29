import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Download } from 'lucide-react'
import { FioriKpiGrid } from '@/components/cards/FioriKpiCard'
import {
  ContributionBarChart,
  CustomerSegmentChart,
  InvoiceHistogramChart,
  MaterialTreemapChart,
  MonthlyTrendForecastChart,
  RegionPerformancePanel,
  TopProductsChart,
} from '@/components/charts/FioriCharts'
import { ExecutiveLeaderboard } from '@/components/dashboard/ExecutiveLeaderboard'
import { InsightsPanel } from '@/components/dashboard/InsightsPanel'
import { ExportToolbar } from '@/components/export/ExportToolbar'
import { FilterPanel } from '@/components/filters/FilterPanel'
import { HierarchicalReport } from '@/components/tables/HierarchicalReport'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useSalesData } from '@/context/SalesDataContext'
import { colorAt } from '@/components/charts/ChartCard'
import { formatIndianCurrency } from '@/utils/formatters'

function HeatmapPanel({
  cells,
}: {
  cells: { x: string; y: string; value: number }[]
}) {
  const xs = Array.from(new Set(cells.map((c) => c.x))).slice(-6)
  const ys = Array.from(new Set(cells.map((c) => c.y))).slice(0, 8)
  const max = Math.max(...cells.map((c) => c.value), 1)
  const lookup = new Map(cells.map((c) => [`${c.x}||${c.y}`, c.value]))

  return (
    <Card className="rounded-[18px]">
      <CardHeader>
        <CardTitle>Sales Trend Heatmap</CardTitle>
        <p className="text-xs text-[#6B7280]">Office × Month revenue intensity</p>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        <table className="min-w-full border-separate border-spacing-1 text-xs">
          <thead>
            <tr>
              <th className="p-2 text-left font-medium text-[#6B7280]">Office</th>
              {xs.map((x) => (
                <th key={x} className="p-2 font-medium text-[#6B7280]">
                  {x}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ys.map((y) => (
              <tr key={y}>
                <td className="whitespace-nowrap p-2 text-[#1F2937]">{y}</td>
                {xs.map((x) => {
                  const value = lookup.get(`${x}||${y}`) ?? 0
                  const intensity = value / max
                  return (
                    <td
                      key={`${x}-${y}`}
                      title={formatIndianCurrency(value)}
                      className="rounded-lg p-2 text-center text-[10px] font-medium"
                      style={{
                        backgroundColor: `rgba(10, 110, 209, ${0.08 + intensity * 0.72})`,
                        color: intensity > 0.55 ? '#fff' : '#1F2937',
                        minWidth: 72,
                      }}
                    >
                      {value ? formatIndianCurrency(value, true) : '—'}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  )
}

export function ExecutiveDashboard() {
  const {
    analytics,
    filteredRecords,
    isLoading,
    records,
    progress,
    error,
    filterOptions,
  } = useSalesData()

  if (isLoading && !records.length) {
    return (
      <div className="sap-card-elevated mx-auto max-w-lg p-8">
        <div className="mb-3 h-3 w-28 animate-pulse rounded bg-[#E5E7EB]" />
        <div className="mb-2 h-6 w-56 animate-pulse rounded bg-[#E5E7EB]" />
        <p className="text-sm text-[#6B7280]">
          {progress?.message ?? 'Loading Sales Register…'}
        </p>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-[#E5E7EB]">
          <div
            className="h-full rounded-full bg-[#0A6ED1] transition-all"
            style={{ width: `${progress?.percent ?? 8}%` }}
          />
        </div>
      </div>
    )
  }

  if (error && !records.length) {
    return (
      <div className="sap-card-elevated mx-auto max-w-xl p-10 text-center">
        <h1 className="text-2xl font-semibold text-[#D32F2F]">Failed to load data</h1>
        <p className="mt-2 text-sm text-[#6B7280]">{error}</p>
        <Link to="/upload" className="mt-6 inline-block">
          <Button size="lg">Open Data Source</Button>
        </Link>
      </div>
    )
  }

  if (!records.length && !isLoading) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="sap-card-elevated mx-auto max-w-2xl p-10 text-center"
      >
        <h1 className="text-3xl font-semibold tracking-tight text-[#1F2937]">
          Sales Register Dashboard
        </h1>
        <p className="mt-3 text-sm text-[#6B7280]">
          Load Excel or connect SAP OData to open the executive analytics workspace.
        </p>
        <Link to="/upload" className="mt-6 inline-block">
          <Button size="lg">Open Data Source</Button>
        </Link>
      </motion.div>
    )
  }

  if (!analytics) {
    return (
      <div className="space-y-4">
        <FilterPanel options={filterOptions} />
        <div className="sap-card-elevated p-10 text-center text-[#6B7280]">
          {isLoading
            ? 'Preparing analytics…'
            : 'No rows match the current filters. Adjust Selection Criteria or reset to Division DTY.'}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="sap-card-elevated flex flex-wrap items-end justify-between gap-4 p-5">
        <div>
          <p className="text-[12px] font-medium text-[#0A6ED1]">Wellknown Polyesters Ltd.</p>
          <h1 className="mt-1 text-[22px] font-semibold tracking-tight text-[#1F2937] sm:text-[26px]">
            Sales Register Dashboard
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Executive summary · {filteredRecords.length.toLocaleString('en-IN')} filtered line items
            · quantity in MT
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ExportToolbar />
          <Link to="/data-grid">
            <Button variant="outline" size="sm">
              <Download className="h-3.5 w-3.5" />
              Open Full Reports
            </Button>
          </Link>
        </div>
      </div>

      {/* Filters */}
      <FilterPanel options={filterOptions} />

      {/* Row 1 — KPIs */}
      <FioriKpiGrid cards={analytics.executiveKpis} />

      {/* Row 2 */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <MonthlyTrendForecastChart data={analytics.trendWithForecast} />
        <ContributionBarChart
          title="Sales Contribution by Office"
          description="Top sales offices · contribution %"
          data={analytics.salesOfficePerformance}
        />
      </div>

      {/* Row 3 */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <ContributionBarChart
          title="Top 10 Customers"
          description="Customer · revenue · contribution"
          data={analytics.topCustomers}
        />
        <TopProductsChart data={analytics.topProducts} />
      </div>

      {/* Row 4 */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <ExecutiveLeaderboard rows={analytics.executiveLeaderboard} />
        <MaterialTreemapChart data={analytics.revenueContribution} />
      </div>

      {/* Row 5 */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <CustomerSegmentChart data={analytics.customerSegments} />
        <InvoiceHistogramChart data={analytics.invoiceDistribution} />
      </div>

      {/* Row 6 */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <HeatmapPanel cells={analytics.advanced.revenueHeatmap} />
        <RegionPerformancePanel data={analytics.regionSummary} />
      </div>

      {/* Row 7 — Insights */}
      <InsightsPanel insights={analytics.insights} />

      {/* Quick metric strip */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { label: 'Top Customer', value: analytics.topCustomers[0]?.name ?? '—' },
          { label: 'Top Product', value: analytics.topProducts[0]?.name ?? '—' },
          { label: 'Top Office', value: analytics.salesOfficePerformance[0]?.name ?? '—' },
          { label: 'Top Executive', value: analytics.executiveLeaderboard[0]?.name ?? '—' },
        ].map((item, i) => (
          <Card key={item.label} className="rounded-2xl">
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ background: colorAt(i) }}
                />
                <span className="text-[11px] font-medium uppercase tracking-wide text-[#6B7280]">
                  {item.label}
                </span>
              </div>
              <div className="mt-2 truncate text-sm font-semibold text-[#1F2937]">
                {item.value}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Bottom — user variants */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-[18px] font-semibold text-[#1F2937]">
              My Hierarchy Reports
            </h2>
            <p className="text-sm text-[#6B7280]">
              Build · save as variant · reopen anytime — no fixed reports
            </p>
          </div>
          <Link to="/data-grid">
            <Button variant="outline" size="sm">
              Open Full Reports
            </Button>
          </Link>
        </div>
        <HierarchicalReport records={filteredRecords} showConfigurator />
      </div>
    </div>
  )
}
