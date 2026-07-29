import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/input'
import { HorizontalMetricChart } from '@/components/charts/DashboardCharts'
import type { AdvancedAnalytics, HeatmapCell } from '@/types/sales'
import {
  formatIndianCurrency,
  formatKg,
  formatPercent,
  formatRate,
} from '@/utils/formatters'

function MetricList({
  title,
  items,
}: {
  title: string
  items: { name: string; volume: number; revenue: number; averageRate: number }[]
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {items.slice(0, 10).map((item, i) => (
          <div
            key={`${item.name}-${i}`}
            className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2"
          >
            <div className="min-w-0">
              <div className="truncate text-sm text-[#0b1f3a]">{item.name}</div>
              <div className="text-[11px] text-slate-500">
                {formatKg(item.volume, 0)} · {formatRate(item.averageRate)}
              </div>
            </div>
            <div className="shrink-0 text-sm font-medium text-[#0A6ED1]">
              {formatIndianCurrency(item.revenue)}
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

function Heatmap({ cells }: { cells: HeatmapCell[] }) {
  const xs = Array.from(new Set(cells.map((c) => c.x)))
  const ys = Array.from(new Set(cells.map((c) => c.y)))
  const max = Math.max(...cells.map((c) => c.value), 1)
  const lookup = new Map(cells.map((c) => [`${c.x}||${c.y}`, c.value]))

  return (
    <Card>
      <CardHeader>
        <CardTitle>Revenue Heatmap</CardTitle>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        <table className="min-w-full border-separate border-spacing-1 text-xs">
          <thead>
            <tr>
              <th className="p-2 text-left text-slate-500">Office / Month</th>
              {xs.map((x) => (
                <th key={x} className="p-2 text-slate-500 font-medium">
                  {x}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ys.map((y) => (
              <tr key={y}>
                <td className="whitespace-nowrap p-2 text-slate-600">{y}</td>
                {xs.map((x) => {
                  const value = lookup.get(`${x}||${y}`) ?? 0
                  const intensity = value / max
                  return (
                    <td
                      key={`${x}-${y}`}
                      title={formatIndianCurrency(value)}
                      className="rounded-lg p-2 text-center text-[10px] text-white"
                      style={{
                        backgroundColor: `rgba(225, 29, 46, ${0.08 + intensity * 0.7})`,
                        minWidth: 64,
                        color: intensity > 0.55 ? '#ffffff' : '#0b1f3a',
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

export function AdvancedAnalyticsPanel({ data }: { data: AdvancedAnalytics }) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>ABC Analysis — Customers</CardTitle>
          </CardHeader>
          <CardContent className="max-h-80 space-y-2 overflow-y-auto">
            {data.abc.slice(0, 30).map((item) => (
              <div
                key={item.name}
                className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-2 text-sm"
              >
                <div className="min-w-0 truncate text-slate-800">{item.name}</div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500">
                    {formatPercent(item.cumulativePct)}
                  </span>
                  <Badge
                    className={
                      item.class === 'A'
                        ? 'bg-emerald-50 text-emerald-700'
                        : item.class === 'B'
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-rose-50 text-rose-700'
                    }
                  >
                    {item.class}
                  </Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>XYZ Analysis — Demand Variability</CardTitle>
          </CardHeader>
          <CardContent className="max-h-80 space-y-2 overflow-y-auto">
            {data.xyz.slice(0, 30).map((item) => (
              <div
                key={item.name}
                className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-2 text-sm"
              >
                <div className="min-w-0">
                  <div className="truncate text-slate-800">{item.name}</div>
                  <div className="text-[11px] text-slate-500">
                    CV {item.cv.toFixed(2)} · {formatKg(item.volume, 0)}
                  </div>
                </div>
                <Badge
                  className={
                    item.class === 'X'
                      ? 'bg-emerald-50 text-emerald-700'
                      : item.class === 'Y'
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-rose-50 text-rose-700'
                  }
                >
                  {item.class}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <HorizontalMetricChart title="Top 10 Customers" data={data.topCustomers} />
        <HorizontalMetricChart title="Bottom Customers" data={data.bottomCustomers} />
        <MetricList title="Highest Selling Materials" items={data.highestSellingMaterials} />
        <MetricList title="Slow Moving Materials" items={data.slowMovingMaterials} />
        <MetricList title="Top Revenue Materials" items={data.topRevenueMaterials} />
        <Card>
          <CardHeader>
            <CardTitle>Average Invoice Value</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold text-gradient">
              {formatIndianCurrency(data.averageInvoiceValue)}
            </div>
            <p className="mt-2 text-sm text-slate-500">
              Net sales divided by unique billing documents in the filtered set.
            </p>
          </CardContent>
        </Card>
      </div>

      <Heatmap cells={data.revenueHeatmap} />
    </div>
  )
}
