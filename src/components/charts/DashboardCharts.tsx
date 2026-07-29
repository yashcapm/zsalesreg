import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  Treemap,
  XAxis,
  YAxis,
} from 'recharts'
import { ChartCard, chartTooltipStyle, colorAt } from '@/components/charts/ChartCard'
import type {
  GroupedRatePoint,
  NamedMetric,
  ParetoPoint,
  TrendPoint,
  TreemapNode,
} from '@/types/sales'
import { formatIndianCurrency, formatKg, formatRate } from '@/utils/formatters'

export function MonthlySalesTrendChart({ data }: { data: TrendPoint[] }) {
  return (
    <ChartCard title="Monthly Sales Trend" description="Volume (Kg) over time">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data}>
          <defs>
            <linearGradient id="volFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0A6ED1" stopOpacity={0.45} />
              <stop offset="100%" stopColor="#0A6ED1" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#e2e8f0" vertical={false} />
          <XAxis dataKey="period" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} />
          <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
          <Tooltip
            contentStyle={chartTooltipStyle}
            formatter={(value) => [formatKg(Number(value ?? 0), 0), 'Volume']}
          />
          <Area type="monotone" dataKey="volume" stroke="#0A6ED1" fill="url(#volFill)" strokeWidth={2} />
        </AreaChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

export function RevenueTrendChart({ data }: { data: TrendPoint[] }) {
  return (
    <ChartCard title="Revenue Trend" description="Net sales over time">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <CartesianGrid stroke="#e2e8f0" vertical={false} />
          <XAxis dataKey="period" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} />
          <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickFormatter={(v) => formatIndianCurrency(Number(v), true)} />
          <Tooltip
            contentStyle={chartTooltipStyle}
            formatter={(value) => [formatIndianCurrency(Number(value ?? 0)), 'Revenue']}
          />
          <Line type="monotone" dataKey="revenue" stroke="#0b1f3a" strokeWidth={2.5} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

export function MaterialGroupDonutChart({ data }: { data: NamedMetric[] }) {
  const chartData = data.slice(0, 8)
  return (
    <ChartCard title="Material Group Distribution" description="Revenue share by group">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={chartData}
            dataKey="revenue"
            nameKey="name"
            innerRadius={68}
            outerRadius={100}
            paddingAngle={3}
          >
            {chartData.map((_, i) => (
              <Cell key={i} fill={colorAt(i)} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={chartTooltipStyle}
            formatter={(value) => formatIndianCurrency(Number(value ?? 0))}
          />
          <Legend wrapperStyle={{ fontSize: 11, color: '#64748b' }} />
        </PieChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

export function HorizontalMetricChart({
  title,
  description,
  data,
  valueKey = 'revenue',
}: {
  title: string
  description?: string
  data: NamedMetric[]
  valueKey?: 'revenue' | 'volume' | 'averageRate'
}) {
  const chartData = data.slice(0, 10).map((d) => ({
    name: d.name.length > 22 ? `${d.name.slice(0, 22)}…` : d.name,
    fullName: d.name,
    value: d[valueKey],
  }))

  const formatter = (v: number) => {
    if (valueKey === 'volume') return formatKg(v, 0)
    if (valueKey === 'averageRate') return formatRate(v)
    return formatIndianCurrency(v)
  }

  return (
    <ChartCard title={title} description={description}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} layout="vertical" margin={{ left: 8, right: 12 }}>
          <CartesianGrid stroke="#e2e8f0" horizontal={false} />
          <XAxis type="number" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} />
          <YAxis type="category" dataKey="name" width={110} tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} />
          <Tooltip
            contentStyle={chartTooltipStyle}
            formatter={(value) => formatter(Number(value ?? 0))}
            labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName ?? ''}
          />
          <Bar dataKey="value" radius={[0, 8, 8, 0]}>
            {chartData.map((_, i) => (
              <Cell key={i} fill={colorAt(i)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

export function VerticalBarChart({
  title,
  description,
  data,
}: {
  title: string
  description?: string
  data: NamedMetric[]
}) {
  const chartData = data.slice(0, 12).map((d) => ({
    name: d.name.replace(' Sales Office', '').slice(0, 14),
    revenue: d.revenue,
    volume: d.volume,
  }))

  return (
    <ChartCard title={title} description={description}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData}>
          <CartesianGrid stroke="#e2e8f0" vertical={false} />
          <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} />
          <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickFormatter={(v) => formatIndianCurrency(Number(v), true)} />
          <Tooltip contentStyle={chartTooltipStyle} formatter={(value) => formatIndianCurrency(Number(value ?? 0))} />
          <Bar dataKey="revenue" fill="#0A6ED1" radius={[8, 8, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

export function AsrGroupedBarChart({ data }: { data: GroupedRatePoint[] }) {
  const top = data.slice(0, 12).map((d) => ({
    name: `${d.group}/${d.denier}`.slice(0, 16),
    averageRate: Number(d.averageRate.toFixed(2)),
  }))

  return (
    <ChartCard title="Average Selling Rate" description="Material Group vs Denier">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={top}>
          <CartesianGrid stroke="#e2e8f0" vertical={false} />
          <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} interval={0} angle={-25} textAnchor="end" height={60} />
          <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} />
          <Tooltip contentStyle={chartTooltipStyle} formatter={(value) => formatRate(Number(value ?? 0))} />
          <Bar dataKey="averageRate" fill="#0b1f3a" radius={[8, 8, 0, 0]} />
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
  if (width < 40 || height < 28) return null
  return (
    <g>
      <rect x={x} y={y} width={width} height={height} fill={colorAt(index)} rx={8} opacity={0.85} stroke="#ffffff" />
      <text x={x + 8} y={y + 18} fill="#fff" fontSize={11}>
        {name.slice(0, Math.floor(width / 7))}
      </text>
    </g>
  )
}

export function RevenueTreemapChart({ data }: { data: TreemapNode[] }) {
  const children = data[0]?.children ?? []
  return (
    <ChartCard title="Revenue Contribution" description="Treemap by material group">
      <ResponsiveContainer width="100%" height="100%">
        <Treemap data={children} dataKey="size" stroke="#ffffff" content={<TreemapContent />}>
          <Tooltip contentStyle={chartTooltipStyle} formatter={(value) => formatIndianCurrency(Number(value ?? 0))} />
        </Treemap>
      </ResponsiveContainer>
    </ChartCard>
  )
}

export function ParetoChart({ data }: { data: ParetoPoint[] }) {
  const chartData = data.slice(0, 20)
  return (
    <ChartCard title="Pareto Analysis (80/20)" description="Customer revenue concentration">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={chartData}>
          <CartesianGrid stroke="#e2e8f0" vertical={false} />
          <XAxis dataKey="name" hide />
          <YAxis yAxisId="left" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickFormatter={(v) => formatIndianCurrency(Number(v), true)} />
          <YAxis yAxisId="right" orientation="right" domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickFormatter={(v) => `${v}%`} />
          <Tooltip
            contentStyle={chartTooltipStyle}
            formatter={(value, name) => {
              if (name === 'cumulativePct') return [`${Number(value ?? 0).toFixed(1)}%`, 'Cumulative']
              return [formatIndianCurrency(Number(value ?? 0)), 'Revenue']
            }}
          />
          <Bar yAxisId="left" dataKey="revenue" fill="#0A6ED1" radius={[6, 6, 0, 0]} />
          <Line yAxisId="right" type="monotone" dataKey="cumulativePct" stroke="#d97706" strokeWidth={2} dot={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}
