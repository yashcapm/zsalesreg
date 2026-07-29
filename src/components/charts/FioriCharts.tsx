import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  Treemap,
  XAxis,
  YAxis,
} from 'recharts'
import { ChartCard, chartTooltipStyle, colorAt } from '@/components/charts/ChartCard'
import { FIORI } from '@/constants'
import type {
  CustomerSegment,
  InvoiceBucket,
  NamedMetric,
  SummaryRow,
  TrendWithForecast,
  TreemapNode,
} from '@/types/sales'
import { formatIndianCurrency, formatMt, formatPercent, formatRate } from '@/utils/formatters'

const tick = { fill: FIORI.textSecondary, fontSize: 11 }
const grid = FIORI.chartGrid

export function MonthlyTrendForecastChart({ data }: { data: TrendWithForecast[] }) {
  return (
    <ChartCard
      title="Monthly Sales Trend"
      description="Revenue, Quantity (MT) and forecast"
      height={340}
    >
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data}>
          <CartesianGrid stroke={grid} vertical={false} />
          <XAxis dataKey="period" tick={tick} axisLine={false} tickLine={false} />
          <YAxis
            yAxisId="left"
            tick={tick}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => formatIndianCurrency(Number(v), true)}
          />
          <YAxis
            yAxisId="right"
            orientation="right"
            tick={tick}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => `${Math.round(Number(v) / 1000)}k`}
          />
          <Tooltip
            contentStyle={chartTooltipStyle}
            formatter={(value, name) => {
              const n = Number(value ?? 0)
              if (name === 'volume') return [formatMt(n, 0), 'Quantity (MT)']
              if (name === 'forecast') return [formatIndianCurrency(n), 'Forecast']
              return [formatIndianCurrency(n), 'Revenue']
            }}
          />
          <Legend wrapperStyle={{ fontSize: 12, color: FIORI.textSecondary }} />
          <Area
            yAxisId="left"
            type="monotone"
            dataKey="revenue"
            name="Revenue"
            stroke={FIORI.primary}
            fill={FIORI.primary}
            fillOpacity={0.08}
            strokeWidth={2}
          />
          <Line
            yAxisId="right"
            type="monotone"
            dataKey="volume"
            name="Quantity (MT)"
            stroke={FIORI.success}
            strokeWidth={2}
            dot={false}
          />
          <Line
            yAxisId="left"
            type="monotone"
            dataKey="forecast"
            name="Forecast"
            stroke={FIORI.warning}
            strokeDasharray="5 5"
            strokeWidth={2}
            dot={false}
            connectNulls
          />
        </ComposedChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

export function ContributionBarChart({
  title,
  description,
  data,
}: {
  title: string
  description?: string
  data: NamedMetric[] | SummaryRow[]
}) {
  const chartData = data.slice(0, 8).map((d) => {
    const name = 'name' in d ? d.name : d.label
    return {
      name: name.length > 20 ? `${name.slice(0, 20)}…` : name,
      fullName: name,
      revenue: d.revenue,
      contributionPct: d.contributionPct,
      volume: d.volume,
      averageRate: d.averageRate,
    }
  })

  return (
    <ChartCard title={title} description={description} height={340}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} layout="vertical" margin={{ left: 4, right: 16 }}>
          <CartesianGrid stroke={grid} horizontal={false} />
          <XAxis type="number" tick={tick} axisLine={false} tickLine={false} />
          <YAxis
            type="category"
            dataKey="name"
            width={118}
            tick={tick}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={chartTooltipStyle}
            formatter={(value, name) => {
              if (name === 'contributionPct') return [formatPercent(Number(value ?? 0)), 'Contribution']
              return [formatIndianCurrency(Number(value ?? 0)), 'Revenue']
            }}
            labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName ?? ''}
          />
          <Bar dataKey="revenue" name="Revenue" radius={[0, 8, 8, 0]} barSize={16}>
            {chartData.map((_, i) => (
              <Cell key={i} fill={colorAt(i)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

export function TopProductsChart({ data }: { data: NamedMetric[] }) {
  const chartData = data.slice(0, 8).map((d) => ({
    name: d.name.length > 18 ? `${d.name.slice(0, 18)}…` : d.name,
    fullName: d.name,
    volume: d.volume,
    revenue: d.revenue,
    averageRate: d.averageRate,
  }))

  return (
    <ChartCard title="Top Products" description="Quantity (MT), revenue & ASP" height={340}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} layout="vertical" margin={{ left: 4, right: 12 }}>
          <CartesianGrid stroke={grid} horizontal={false} />
          <XAxis type="number" tick={tick} axisLine={false} tickLine={false} />
          <YAxis type="category" dataKey="name" width={110} tick={tick} axisLine={false} tickLine={false} />
          <Tooltip
            contentStyle={chartTooltipStyle}
            formatter={(value, name) => {
              const n = Number(value ?? 0)
              if (name === 'volume') return [formatMt(n, 0), 'Quantity (MT)']
              if (name === 'averageRate') return [formatRate(n), 'ASP']
              return [formatIndianCurrency(n), 'Revenue']
            }}
            labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName ?? ''}
          />
          <Bar dataKey="revenue" name="Revenue" fill={FIORI.primary} radius={[0, 8, 8, 0]} barSize={14} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

function TreemapContent(props: {
  x?: number
  y?: number
  width?: number
  height?: number
  name?: string
  index?: number
}) {
  const { x = 0, y = 0, width = 0, height = 0, name = '', index = 0 } = props
  if (width < 48 || height < 28) return null
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        fill={colorAt(index)}
        rx={10}
        opacity={0.88}
        stroke="#fff"
        strokeWidth={3}
      />
      <text x={x + 10} y={y + 20} fill="#fff" fontSize={11} fontWeight={600}>
        {name.slice(0, Math.floor(width / 8))}
      </text>
    </g>
  )
}

export function MaterialTreemapChart({ data }: { data: TreemapNode[] }) {
  const children = data[0]?.children ?? []
  return (
    <ChartCard title="Material Group Analysis" description="Revenue contribution treemap" height={340}>
      <ResponsiveContainer width="100%" height="100%">
        <Treemap data={children} dataKey="size" content={<TreemapContent />}>
          <Tooltip
            contentStyle={chartTooltipStyle}
            formatter={(value) => formatIndianCurrency(Number(value ?? 0))}
          />
        </Treemap>
      </ResponsiveContainer>
    </ChartCard>
  )
}

export function CustomerSegmentChart({ data }: { data: CustomerSegment[] }) {
  return (
    <ChartCard title="Customer Segmentation" description="New · Repeat · Low frequency" height={320}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius={62}
            outerRadius={96}
            paddingAngle={3}
          >
            {data.map((_, i) => (
              <Cell key={i} fill={colorAt(i)} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={chartTooltipStyle}
            formatter={(value, _n, item) => [
              `${Number(value ?? 0).toLocaleString('en-IN')} customers`,
              item?.payload?.name,
            ]}
          />
          <Legend wrapperStyle={{ fontSize: 12, color: FIORI.textSecondary }} />
        </PieChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

export function InvoiceHistogramChart({ data }: { data: InvoiceBucket[] }) {
  return (
    <ChartCard title="Invoice Distribution" description="Invoice value bands" height={320}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <CartesianGrid stroke={grid} vertical={false} />
          <XAxis dataKey="bucket" tick={tick} axisLine={false} tickLine={false} />
          <YAxis tick={tick} axisLine={false} tickLine={false} />
          <Tooltip
            contentStyle={chartTooltipStyle}
            formatter={(value, name) => {
              if (name === 'revenue') return [formatIndianCurrency(Number(value ?? 0)), 'Revenue']
              return [Number(value ?? 0).toLocaleString('en-IN'), 'Invoices']
            }}
          />
          <Bar dataKey="count" name="Invoices" fill={FIORI.primary} radius={[8, 8, 0, 0]} barSize={36} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

export function RegionPerformancePanel({ data }: { data: SummaryRow[] }) {
  const max = data[0]?.revenue || 1
  return (
    <ChartCard title="Regional Performance" description="Sales by region / district" height={340}>
      <div className="flex h-full flex-col gap-2.5 overflow-y-auto pr-1">
        {data.slice(0, 10).map((r, i) => (
          <div key={r.key} className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className="flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold text-white"
                  style={{ background: colorAt(i) }}
                >
                  {i + 1}
                </span>
                <span className="text-sm font-medium text-[#1F2937]">{r.label}</span>
              </div>
              <span className="text-sm font-semibold text-[#1F2937]">
                {formatIndianCurrency(r.revenue, true)}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[#E5E7EB]">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${Math.max(6, (r.revenue / max) * 100)}%`,
                  background: colorAt(i),
                }}
              />
            </div>
            <div className="mt-1 flex justify-between text-[11px] text-[#6B7280]">
              <span>{formatPercent(r.contributionPct)} contribution</span>
              <span>{formatMt(r.volume, 0)}</span>
            </div>
          </div>
        ))}
      </div>
    </ChartCard>
  )
}
