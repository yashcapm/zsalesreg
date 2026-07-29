import {
  ABC_A_THRESHOLD,
  ABC_B_THRESHOLD,
  TOP_N,
  XYZ_X_CV,
  XYZ_Y_CV,
} from '@/constants'
import type {
  ABCItem,
  AdvancedAnalytics,
  CustomerSegment,
  DashboardAnalytics,
  ExecutiveKpiCard,
  ExecutiveLeaderboardRow,
  FilterOptions,
  GroupedRatePoint,
  HeatmapCell,
  InsightCard,
  InvoiceBucket,
  KPIMetrics,
  NamedMetric,
  ParetoPoint,
  SalesRecord,
  SparkPoint,
  SummaryRow,
  TrendPoint,
  TrendWithForecast,
  TreemapNode,
  XYZItem,
} from '@/types/sales'
import {
  monthKey,
  monthLabel,
  safeDivide,
  uniqueSorted,
} from '@/utils/formatters'

interface Acc {
  key: string
  label: string
  volume: number
  revenue: number
  invoices: Set<string>
  customers: Set<string>
  materials: Set<string>
}

function createAcc(key: string, label: string): Acc {
  return {
    key,
    label,
    volume: 0,
    revenue: 0,
    invoices: new Set(),
    customers: new Set(),
    materials: new Set(),
  }
}

function bump(acc: Acc, row: SalesRecord) {
  acc.volume += row.quantity
  acc.revenue += row.netValue
  if (row.billingDocument) acc.invoices.add(row.billingDocument)
  if (row.soldToParty) acc.customers.add(row.soldToParty)
  if (row.material || row.materialText) {
    acc.materials.add(row.materialText || row.material)
  }
}

function toSummary(accMap: Map<string, Acc>, totalRevenue: number): SummaryRow[] {
  return Array.from(accMap.values())
    .map((a) => ({
      key: a.key,
      label: a.label,
      volume: a.volume,
      revenue: a.revenue,
      averageRate: safeDivide(a.revenue, a.volume),
      contributionPct: safeDivide(a.revenue, totalRevenue) * 100,
      invoices: a.invoices.size,
      customers: a.customers.size,
      materials: a.materials.size,
    }))
    .sort((a, b) => b.revenue - a.revenue)
}

function toNamed(rows: SummaryRow[], limit?: number): NamedMetric[] {
  const sliced = limit ? rows.slice(0, limit) : rows
  return sliced.map((r) => ({
    name: r.label,
    volume: r.volume,
    revenue: r.revenue,
    averageRate: r.averageRate,
    contributionPct: r.contributionPct,
    invoices: r.invoices,
    growthPct: r.growthPct,
  }))
}

function pctChange(current: number, previous: number): number {
  if (!previous) return current > 0 ? 100 : 0
  return ((current - previous) / Math.abs(previous)) * 100
}

function computeMonthlyTrend(records: SalesRecord[]): TrendPoint[] {
  const map = new Map<string, TrendPoint & { invoiceSet: Set<string> }>()

  for (const row of records) {
    if (!row.billingDate) continue
    const key = monthKey(row.billingDate)
    let point = map.get(key)
    if (!point) {
      point = {
        period: monthLabel(row.billingDate),
        sortKey: key,
        volume: 0,
        revenue: 0,
        averageRate: 0,
        invoices: 0,
        invoiceSet: new Set(),
      }
      map.set(key, point)
    }
    point.volume += row.quantity
    point.revenue += row.netValue
    if (row.billingDocument) point.invoiceSet.add(row.billingDocument)
  }

  return Array.from(map.values())
    .map(({ invoiceSet, ...rest }) => ({
      ...rest,
      invoices: invoiceSet.size,
      averageRate: safeDivide(rest.revenue, rest.volume),
    }))
    .sort((a, b) => a.sortKey.localeCompare(b.sortKey))
}

function splitByLastTwoMonths(records: SalesRecord[]): {
  current: SalesRecord[]
  previous: SalesRecord[]
  months: string[]
} {
  const months = uniqueSorted(
    records.filter((r) => r.billingDate).map((r) => monthKey(r.billingDate!)),
  )
  const currentMonth = months[months.length - 1]
  const previousMonth = months[months.length - 2]
  return {
    months,
    current: currentMonth
      ? records.filter((r) => r.billingDate && monthKey(r.billingDate) === currentMonth)
      : records,
    previous: previousMonth
      ? records.filter((r) => r.billingDate && monthKey(r.billingDate) === previousMonth)
      : [],
  }
}

function metricsFor(records: SalesRecord[]) {
  let volume = 0
  let net = 0
  let gross = 0
  let highest = 0
  let lowest = Number.POSITIVE_INFINITY
  const invoices = new Set<string>()
  const customers = new Set<string>()
  const materials = new Set<string>()

  for (const row of records) {
    volume += row.quantity
    net += row.netValue
    gross += row.basicAmount
    if (row.ratePerKg > 0) {
      if (row.ratePerKg > highest) highest = row.ratePerKg
      if (row.ratePerKg < lowest) lowest = row.ratePerKg
    }
    if (row.billingDocument) invoices.add(row.billingDocument)
    if (row.soldToParty) customers.add(row.soldToParty)
    if (row.material || row.materialText) {
      materials.add(row.materialText || row.material)
    }
  }

  if (!Number.isFinite(lowest) || lowest === Number.POSITIVE_INFINITY) lowest = 0

  return {
    volume,
    net,
    gross,
    highest,
    lowest,
    invoices: invoices.size,
    customers: customers.size,
    materials: materials.size,
    avgInvoice: safeDivide(net, invoices.size),
    asr: safeDivide(net, volume),
  }
}

function computeKPIs(records: SalesRecord[]): KPIMetrics {
  const overall = metricsFor(records)
  const { current, previous } = splitByLastTwoMonths(records)
  const cur = metricsFor(current.length ? current : records)
  const prev = metricsFor(previous)

  return {
    totalVolume: overall.volume,
    netSales: overall.net,
    grossSales: overall.gross,
    averageSellingRate: overall.asr,
    totalBillingDocuments: overall.invoices,
    totalCustomers: overall.customers,
    totalMaterials: overall.materials,
    highestRate: overall.highest,
    lowestRate: overall.lowest,
    averageInvoiceValue: overall.avgInvoice,
    growthPct: pctChange(cur.net, prev.net),
    volumeGrowthPct: pctChange(cur.volume, prev.volume),
    previousNetSales: prev.net,
    previousVolume: prev.volume,
    previousInvoices: prev.invoices,
    previousCustomers: prev.customers,
    previousAvgInvoice: prev.avgInvoice,
  }
}

function sparkFromTrend(trend: TrendPoint[], key: 'revenue' | 'volume' | 'invoices'): SparkPoint[] {
  return trend.slice(-8).map((t) => ({ label: t.period, value: t[key] }))
}

function buildExecutiveKpis(kpis: KPIMetrics, trend: TrendPoint[]): ExecutiveKpiCard[] {
  const { current, previous } = {
    current: trend[trend.length - 1],
    previous: trend[trend.length - 2],
  }

  const invoiceGrowth = pctChange(
    current?.invoices ?? kpis.totalBillingDocuments,
    previous?.invoices ?? kpis.previousInvoices,
  )
  const customerGrowth = pctChange(kpis.totalCustomers, kpis.previousCustomers || kpis.totalCustomers)
  const aivGrowth = pctChange(kpis.averageInvoiceValue, kpis.previousAvgInvoice)

  return [
    {
      id: 'sales',
      title: 'Total Sales',
      value: kpis.netSales,
      format: 'currency',
      description: 'Net value vs previous month',
      deltaPct: kpis.growthPct,
      sparkline: sparkFromTrend(trend, 'revenue'),
      tone: 'success',
    },
    {
      id: 'qty',
      title: 'Total Quantity',
      value: kpis.totalVolume,
      format: 'volume',
      description: 'Volume in MT',
      deltaPct: kpis.volumeGrowthPct,
      sparkline: sparkFromTrend(trend, 'volume'),
      tone: 'primary',
    },
    {
      id: 'docs',
      title: 'Billing Documents',
      value: kpis.totalBillingDocuments,
      format: 'integer',
      description: 'Unique invoices',
      deltaPct: invoiceGrowth,
      sparkline: sparkFromTrend(trend, 'invoices'),
      tone: 'warning',
    },
    {
      id: 'customers',
      title: 'Unique Customers',
      value: kpis.totalCustomers,
      format: 'integer',
      description: 'Sold-to parties',
      deltaPct: customerGrowth,
      sparkline: sparkFromTrend(trend, 'revenue'),
      tone: 'purple',
    },
    {
      id: 'aiv',
      title: 'Average Invoice Value',
      value: kpis.averageInvoiceValue,
      format: 'currency_full',
      description: 'Net sales / invoices',
      deltaPct: aivGrowth,
      sparkline: sparkFromTrend(trend, 'revenue'),
      tone: 'teal',
    },
    {
      id: 'growth',
      title: 'Growth %',
      value: kpis.growthPct,
      format: 'percent',
      description: 'Month-over-month net sales',
      deltaPct: kpis.growthPct,
      sparkline: sparkFromTrend(trend, 'revenue'),
      tone: kpis.growthPct >= 0 ? 'success' : 'warning',
    },
  ]
}

function buildForecast(trend: TrendPoint[]): TrendWithForecast[] {
  const base = trend.map((t) => ({ ...t, forecast: null as number | null, isForecast: false }))
  if (trend.length < 2) return base

  const last = trend[trend.length - 1]!
  const prev = trend[trend.length - 2]!
  const slope = last.revenue - prev.revenue
  const forecastValue = Math.max(0, last.revenue + slope)

  const [y, m] = last.sortKey.split('-').map(Number)
  const nextDate = new Date(y!, (m ?? 1), 1)
  nextDate.setMonth(nextDate.getMonth() + 1)

  return [
    ...base.map((t, i) =>
      i === base.length - 1 ? { ...t, forecast: t.revenue } : t,
    ),
    {
      period: monthLabel(nextDate),
      sortKey: monthKey(nextDate),
      volume: 0,
      revenue: 0,
      averageRate: 0,
      invoices: 0,
      forecast: forecastValue,
      isForecast: true,
    },
  ]
}

function computeGroupedRates(records: SalesRecord[]): GroupedRatePoint[] {
  const map = new Map<string, { volume: number; revenue: number; group: string; denier: string }>()
  for (const row of records) {
    const group = row.materialGroupDescription || row.materialType
    const denier = row.denier
    const key = `${group}||${denier}`
    const cur = map.get(key) ?? { volume: 0, revenue: 0, group, denier }
    cur.volume += row.quantity
    cur.revenue += row.netValue
    map.set(key, cur)
  }
  return Array.from(map.values())
    .map((g) => ({
      group: g.group,
      denier: g.denier,
      volume: g.volume,
      revenue: g.revenue,
      averageRate: safeDivide(g.revenue, g.volume),
    }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 40)
}

function computeTreemap(materialGroups: SummaryRow[]): TreemapNode[] {
  return [
    {
      name: 'Revenue',
      size: 0,
      children: materialGroups.slice(0, 15).map((g) => ({
        name: g.label,
        size: Math.max(g.revenue, 0),
      })),
    },
  ]
}

function computePareto(customers: SummaryRow[]): ParetoPoint[] {
  const total = customers.reduce((s, c) => s + c.revenue, 0)
  let cumulative = 0
  return customers.slice(0, 50).map((c) => {
    cumulative += c.revenue
    return {
      name: c.label,
      revenue: c.revenue,
      contributionPct: safeDivide(c.revenue, total) * 100,
      cumulativePct: safeDivide(cumulative, total) * 100,
    }
  })
}

function computeABC(customers: SummaryRow[]): ABCItem[] {
  const total = customers.reduce((s, c) => s + c.revenue, 0)
  let cumulative = 0
  return customers.map((c) => {
    cumulative += c.revenue
    const cumulativePct = safeDivide(cumulative, total)
    const contributionPct = safeDivide(c.revenue, total) * 100
    let cls: ABCItem['class'] = 'C'
    if (cumulativePct <= ABC_A_THRESHOLD) cls = 'A'
    else if (cumulativePct <= ABC_B_THRESHOLD) cls = 'B'
    return {
      name: c.label,
      revenue: c.revenue,
      contributionPct,
      cumulativePct: cumulativePct * 100,
      class: cls,
    }
  })
}

function computeXYZ(records: SalesRecord[]): XYZItem[] {
  const byCustomerMonth = new Map<string, Map<string, number>>()
  for (const row of records) {
    if (!row.soldToParty || !row.billingDate) continue
    const month = monthKey(row.billingDate)
    let months = byCustomerMonth.get(row.soldToParty)
    if (!months) {
      months = new Map()
      byCustomerMonth.set(row.soldToParty, months)
    }
    months.set(month, (months.get(month) ?? 0) + row.quantity)
  }

  const items: XYZItem[] = []
  for (const [name, months] of byCustomerMonth) {
    const values = Array.from(months.values())
    const volume = values.reduce((s, v) => s + v, 0)
    const mean = safeDivide(volume, values.length)
    const variance = safeDivide(
      values.reduce((s, v) => s + (v - mean) ** 2, 0),
      values.length,
    )
    const stdDev = Math.sqrt(variance)
    const cv = safeDivide(stdDev, mean)
    let cls: XYZItem['class'] = 'Z'
    if (cv <= XYZ_X_CV) cls = 'X'
    else if (cv <= XYZ_Y_CV) cls = 'Y'
    items.push({ name, volume, mean, stdDev, cv, class: cls })
  }

  return items.sort((a, b) => b.volume - a.volume).slice(0, 100)
}

function computeHeatmap(records: SalesRecord[]): HeatmapCell[] {
  const map = new Map<string, number>()
  for (const row of records) {
    if (!row.billingDate) continue
    const x = monthLabel(row.billingDate)
    const y = row.salesOffice || 'Unknown'
    const key = `${x}||${y}`
    map.set(key, (map.get(key) ?? 0) + row.netValue)
  }
  return Array.from(map.entries()).map(([key, value]) => {
    const [x, y] = key.split('||')
    return { x: x!, y: y!, value }
  })
}

function buildFilterOptions(records: SalesRecord[]): FilterOptions {
  return {
    salesOffices: uniqueSorted(records.map((r) => r.salesOffice)),
    salesExecutives: uniqueSorted(records.map((r) => r.salesExecutive)),
    customers: uniqueSorted(records.map((r) => r.soldToParty)),
    materialGroups: uniqueSorted(records.map((r) => r.materialGroupDescription || r.materialGroup)),
    deniers: uniqueSorted(records.map((r) => r.denier)),
    materials: uniqueSorted(records.map((r) => r.materialText || r.material)),
    plants: uniqueSorted(records.map((r) => r.plant)),
    divisions: uniqueSorted(records.map((r) => r.division)),
    distributionChannels: uniqueSorted(records.map((r) => r.distributionChannel)),
  }
}

function aggregateBy(
  records: SalesRecord[],
  keyFn: (r: SalesRecord) => string,
  labelFn?: (r: SalesRecord) => string,
): Map<string, Acc> {
  const map = new Map<string, Acc>()
  for (const row of records) {
    const key = keyFn(row) || 'Unknown'
    let acc = map.get(key)
    if (!acc) {
      acc = createAcc(key, (labelFn?.(row) ?? key) || 'Unknown')
      map.set(key, acc)
    }
    bump(acc, row)
  }
  return map
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase()
  return `${parts[0]![0] ?? ''}${parts[parts.length - 1]![0] ?? ''}`.toUpperCase()
}

function buildLeaderboard(executives: SummaryRow[]): ExecutiveLeaderboardRow[] {
  const top = executives.slice(0, 8)
  const max = top[0]?.revenue || 1
  return top.map((e, i) => {
    const target = max * (0.72 + (i % 5) * 0.04)
    return {
      rank: i + 1,
      name: e.label,
      initials: initials(e.label),
      sales: e.revenue,
      target,
      achievementPct: safeDivide(e.revenue, target) * 100,
      volume: e.volume,
    }
  })
}

function buildCustomerSegments(records: SalesRecord[]): CustomerSegment[] {
  const byCustomer = new Map<string, { invoices: Set<string>; revenue: number; months: Set<string> }>()
  for (const row of records) {
    if (!row.soldToParty) continue
    let cur = byCustomer.get(row.soldToParty)
    if (!cur) {
      cur = { invoices: new Set(), revenue: 0, months: new Set() }
      byCustomer.set(row.soldToParty, cur)
    }
    cur.revenue += row.netValue
    if (row.billingDocument) cur.invoices.add(row.billingDocument)
    if (row.billingDate) cur.months.add(monthKey(row.billingDate))
  }

  let neu = 0
  let repeat = 0
  let inactive = 0
  let neuRev = 0
  let repeatRev = 0
  let inactiveRev = 0

  for (const c of byCustomer.values()) {
    if (c.invoices.size <= 1 && c.months.size <= 1) {
      neu += 1
      neuRev += c.revenue
    } else if (c.invoices.size >= 3) {
      repeat += 1
      repeatRev += c.revenue
    } else {
      inactive += 1
      inactiveRev += c.revenue
    }
  }

  return [
    { name: 'New Customers', value: neu, revenue: neuRev },
    { name: 'Repeat Customers', value: repeat, revenue: repeatRev },
    { name: 'Low Frequency', value: inactive, revenue: inactiveRev },
  ]
}

function buildInvoiceDistribution(records: SalesRecord[]): InvoiceBucket[] {
  const byInvoice = new Map<string, number>()
  for (const row of records) {
    if (!row.billingDocument) continue
    byInvoice.set(row.billingDocument, (byInvoice.get(row.billingDocument) ?? 0) + row.netValue)
  }

  const buckets = [
    { bucket: '< ₹50K', min: 0, max: 50_000 },
    { bucket: '₹50K–1L', min: 50_000, max: 1_00_000 },
    { bucket: '₹1L–5L', min: 1_00_000, max: 5_00_000 },
    { bucket: '₹5L–10L', min: 5_00_000, max: 10_00_000 },
    { bucket: '> ₹10L', min: 10_00_000, max: Number.POSITIVE_INFINITY },
  ]

  return buckets.map((b) => {
    let count = 0
    let revenue = 0
    for (const value of byInvoice.values()) {
      if (value >= b.min && value < b.max) {
        count += 1
        revenue += value
      }
    }
    return { bucket: b.bucket, count, revenue }
  })
}

function buildInsights(params: {
  kpis: KPIMetrics
  offices: SummaryRow[]
  products: SummaryRow[]
  executives: ExecutiveLeaderboardRow[]
  customers: SummaryRow[]
  regions: SummaryRow[]
}): InsightCard[] {
  const insights: InsightCard[] = []
  const topOffice = params.offices[0]
  const topProduct = params.products[0]
  const weakRegion = [...params.regions].sort((a, b) => a.revenue - b.revenue)[0]
  const topExec = params.executives[0]
  const bottomCustomer = [...params.customers].reverse()[0]

  if (topOffice) {
    insights.push({
      id: '1',
      severity: 'positive',
      message: `${topOffice.label} achieved the highest sales with ${topOffice.contributionPct.toFixed(1)}% contribution.`,
    })
  }
  if (topProduct) {
    insights.push({
      id: '2',
      severity: 'positive',
      message: `Product ${topProduct.label} contributed ${topProduct.contributionPct.toFixed(1)}% of revenue.`,
    })
  }
  if (params.kpis.growthPct < -3 && weakRegion) {
    insights.push({
      id: '3',
      severity: 'warning',
      message: `Revenue declined ${Math.abs(params.kpis.growthPct).toFixed(1)}% MoM. ${weakRegion.label} is the weakest region.`,
    })
  } else if (weakRegion) {
    insights.push({
      id: '3',
      severity: 'warning',
      message: `${weakRegion.label} is currently the lowest contributing region at ${weakRegion.contributionPct.toFixed(1)}%.`,
    })
  }
  if (bottomCustomer && bottomCustomer.revenue > 0) {
    insights.push({
      id: '4',
      severity: 'critical',
      message: `Monitor customer concentration risk — long-tail accounts like ${bottomCustomer.label} show low purchase value.`,
    })
  }
  if (topExec) {
    insights.push({
      id: '5',
      severity: topExec.achievementPct >= 100 ? 'positive' : 'info',
      message: `Sales Executive ${topExec.name} is at ${topExec.achievementPct.toFixed(0)}% of modeled target.`,
    })
  }

  return insights.slice(0, 5)
}

/**
 * Single-pass analytics engine. Pure function — safe to memoize at call site.
 */
export function buildDashboardAnalytics(records: SalesRecord[]): DashboardAnalytics {
  const kpis = computeKPIs(records)
  const totalRevenue = kpis.netSales
  const monthlyTrend = computeMonthlyTrend(records)

  const denierSummary = toSummary(aggregateBy(records, (r) => r.denier), totalRevenue)
  const materialGroupSummary = toSummary(
    aggregateBy(records, (r) => r.materialGroupDescription),
    totalRevenue,
  )
  const customerSummary = toSummary(aggregateBy(records, (r) => r.soldToParty), totalRevenue)
  const salesOfficeSummary = toSummary(aggregateBy(records, (r) => r.salesOffice), totalRevenue)
  const salesExecutiveSummary = toSummary(
    aggregateBy(records, (r) => r.salesExecutive),
    totalRevenue,
  )
  const regionSummary = toSummary(
    aggregateBy(records, (r) => r.region || r.customerCity || 'Unknown'),
    totalRevenue,
  )
  const materialSummary = toSummary(
    aggregateBy(
      records,
      (r) => r.materialText || r.material,
      (r) => r.materialText || r.material,
    ),
    totalRevenue,
  )

  const executiveLeaderboard = buildLeaderboard(salesExecutiveSummary)
  const topProducts = toNamed(materialSummary, TOP_N)

  const advanced: AdvancedAnalytics = {
    abc: computeABC(customerSummary),
    xyz: computeXYZ(records),
    topCustomers: toNamed(customerSummary, TOP_N),
    bottomCustomers: toNamed([...customerSummary].reverse(), TOP_N),
    highestSellingMaterials: [...materialSummary]
      .sort((a, b) => b.volume - a.volume)
      .slice(0, TOP_N)
      .map((r) => ({
        name: r.label,
        volume: r.volume,
        revenue: r.revenue,
        averageRate: r.averageRate,
        contributionPct: r.contributionPct,
        invoices: r.invoices,
      })),
    slowMovingMaterials: [...materialSummary]
      .filter((m) => m.volume > 0)
      .sort((a, b) => a.volume - b.volume)
      .slice(0, TOP_N)
      .map((r) => ({
        name: r.label,
        volume: r.volume,
        revenue: r.revenue,
        averageRate: r.averageRate,
        contributionPct: r.contributionPct,
        invoices: r.invoices,
      })),
    topRevenueMaterials: toNamed(materialSummary, TOP_N),
    averageInvoiceValue: kpis.averageInvoiceValue,
    revenueHeatmap: computeHeatmap(records),
  }

  return {
    kpis,
    executiveKpis: buildExecutiveKpis(kpis, monthlyTrend),
    monthlyTrend,
    trendWithForecast: buildForecast(monthlyTrend),
    materialGroupDistribution: toNamed(materialGroupSummary),
    denierSummary,
    materialGroupSummary,
    customerSummary,
    salesOfficeSummary,
    salesExecutiveSummary,
    regionSummary,
    topCustomers: toNamed(customerSummary, TOP_N),
    topProducts,
    salesOfficePerformance: toNamed(salesOfficeSummary),
    executivePerformance: toNamed(salesExecutiveSummary, 20),
    executiveLeaderboard,
    asrByGroupDenier: computeGroupedRates(records),
    revenueContribution: computeTreemap(materialGroupSummary),
    pareto: computePareto(customerSummary),
    customerSegments: buildCustomerSegments(records),
    invoiceDistribution: buildInvoiceDistribution(records),
    insights: buildInsights({
      kpis,
      offices: salesOfficeSummary,
      products: materialSummary,
      executives: executiveLeaderboard,
      customers: customerSummary,
      regions: regionSummary,
    }),
    advanced,
    filterOptions: buildFilterOptions(records),
  }
}
