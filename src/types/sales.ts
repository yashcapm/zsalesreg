/** Canonical sales register row used across the entire dashboard. */
export interface SalesRecord {
  id: string
  billingDate: Date | null
  billingDocument: string
  soldToPartyCode: string
  soldToParty: string
  materialGroupDescription: string
  materialGroup: string
  material: string
  materialText: string
  /** Quantity in Metric Tons (MT). Converted from Kg at parse time. */
  quantity: number
  basicAmount: number
  netValue: number
  salesOffice: string
  salesExecutive: string
  salesExecutiveCode: string
  customerCity: string
  region: string
  plant: string
  plantName: string
  division: string
  distributionChannel: string
  denier: string
  materialType: string
  /** Selling rate ₹ per MT */
  ratePerKg: number
  uom: string
  year: number | null
  month: number | null
  groupAgentCode: string
  groupAgentName: string
  agentCode: string
  agentName: string
  agentControllingOffice: string
  grade: string
}

export interface DashboardFilters {
  dateFrom: string | null
  dateTo: string | null
  salesOffices: string[]
  salesExecutives: string[]
  customers: string[]
  materialGroups: string[]
  deniers: string[]
  materials: string[]
  plants: string[]
  divisions: string[]
  distributionChannels: string[]
  searchInvoice: string
  searchCustomer: string
  globalSearch: string
}

export interface FilterOptions {
  salesOffices: string[]
  salesExecutives: string[]
  customers: string[]
  materialGroups: string[]
  deniers: string[]
  materials: string[]
  plants: string[]
  divisions: string[]
  distributionChannels: string[]
}

export interface KPIMetrics {
  totalVolume: number
  netSales: number
  grossSales: number
  averageSellingRate: number
  totalBillingDocuments: number
  totalCustomers: number
  totalMaterials: number
  highestRate: number
  lowestRate: number
  averageInvoiceValue: number
  growthPct: number
  volumeGrowthPct: number
  previousNetSales: number
  previousVolume: number
  previousInvoices: number
  previousCustomers: number
  previousAvgInvoice: number
}

export interface SparkPoint {
  label: string
  value: number
}

export interface SummaryRow {
  key: string
  label: string
  volume: number
  revenue: number
  averageRate: number
  contributionPct: number
  invoices: number
  customers?: number
  materials?: number
  growthPct?: number
}

export interface TrendPoint {
  period: string
  sortKey: string
  volume: number
  revenue: number
  averageRate: number
  invoices: number
}

export interface NamedMetric {
  name: string
  volume: number
  revenue: number
  averageRate: number
  contributionPct: number
  invoices?: number
  growthPct?: number
}

export interface GroupedRatePoint {
  group: string
  denier: string
  averageRate: number
  volume: number
  revenue: number
}

export interface TreemapNode {
  name: string
  size: number
  children?: TreemapNode[]
  [key: string]: string | number | TreemapNode[] | undefined
}

export interface ParetoPoint {
  name: string
  revenue: number
  cumulativePct: number
  contributionPct: number
}

export interface ABCItem {
  name: string
  revenue: number
  contributionPct: number
  cumulativePct: number
  class: 'A' | 'B' | 'C'
}

export interface XYZItem {
  name: string
  volume: number
  mean: number
  stdDev: number
  cv: number
  class: 'X' | 'Y' | 'Z'
}

export interface HeatmapCell {
  x: string
  y: string
  value: number
}

export interface AdvancedAnalytics {
  abc: ABCItem[]
  xyz: XYZItem[]
  topCustomers: NamedMetric[]
  bottomCustomers: NamedMetric[]
  highestSellingMaterials: NamedMetric[]
  slowMovingMaterials: NamedMetric[]
  topRevenueMaterials: NamedMetric[]
  averageInvoiceValue: number
  revenueHeatmap: HeatmapCell[]
}

export interface ExecutiveKpiCard {
  id: string
  title: string
  value: number
  format: 'currency' | 'volume' | 'integer' | 'percent' | 'currency_full'
  description: string
  deltaPct: number
  sparkline: SparkPoint[]
  tone: 'primary' | 'success' | 'warning' | 'purple' | 'teal' | 'neutral'
}

export interface InsightCard {
  id: string
  severity: 'positive' | 'warning' | 'critical' | 'info'
  message: string
}

export interface CustomerSegment {
  name: string
  value: number
  revenue: number
}

export interface InvoiceBucket {
  bucket: string
  count: number
  revenue: number
}

export interface ExecutiveLeaderboardRow {
  rank: number
  name: string
  initials: string
  sales: number
  target: number
  achievementPct: number
  volume: number
}

export interface TrendWithForecast extends TrendPoint {
  forecast?: number | null
  isForecast?: boolean
}

export interface DashboardAnalytics {
  kpis: KPIMetrics
  executiveKpis: ExecutiveKpiCard[]
  monthlyTrend: TrendPoint[]
  trendWithForecast: TrendWithForecast[]
  materialGroupDistribution: NamedMetric[]
  denierSummary: SummaryRow[]
  materialGroupSummary: SummaryRow[]
  customerSummary: SummaryRow[]
  salesOfficeSummary: SummaryRow[]
  salesExecutiveSummary: SummaryRow[]
  regionSummary: SummaryRow[]
  topCustomers: NamedMetric[]
  topProducts: NamedMetric[]
  salesOfficePerformance: NamedMetric[]
  executivePerformance: NamedMetric[]
  executiveLeaderboard: ExecutiveLeaderboardRow[]
  asrByGroupDenier: GroupedRatePoint[]
  revenueContribution: TreemapNode[]
  pareto: ParetoPoint[]
  customerSegments: CustomerSegment[]
  invoiceDistribution: InvoiceBucket[]
  insights: InsightCard[]
  advanced: AdvancedAnalytics
  filterOptions: FilterOptions
}

export interface ParseProgress {
  stage: 'reading' | 'parsing' | 'normalizing' | 'done' | 'error'
  percent: number
  message: string
  rowCount?: number
}

export interface DataLoadResult {
  records: SalesRecord[]
  source: 'excel' | 'odata' | 'api'
  loadedAt: string
  fileName?: string
}

export type DataSourceType = 'excel' | 'odata' | 'api'

export interface ODataQueryParams {
  top?: number
  skip?: number
  filter?: string
  orderby?: string
  select?: string
  expand?: string
}
