import type { DashboardFilters } from '@/types/sales'

export const COMPANY_NAME = 'Wellknown Polyesters Ltd.'
export const APP_NAME = 'Sales Register Dashboard'
export const APP_TAGLINE = 'Enterprise Analytics'

export const DATA_SOURCE: 'excel' | 'odata' | 'api' =
  (import.meta.env.VITE_DATA_SOURCE as 'excel' | 'odata' | 'api' | undefined) ?? 'excel'

export const ODATA_BASE_URL =
  import.meta.env.VITE_ODATA_BASE_URL ?? '/sap/opu/odata/sap/ZSALES_REGISTER_SRV'
export const ODATA_ENTITY_SET = import.meta.env.VITE_ODATA_ENTITY_SET ?? 'SalesSet'

/** REST API base (proxied to zsales_db/api in vite.config) */
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api'

export const DEFAULT_PAGE_SIZE = 50
export const VIRTUAL_ROW_HEIGHT = 44
export const DEBOUNCE_MS = 300
export const TOP_N = 10
export const ABC_A_THRESHOLD = 0.8
export const ABC_B_THRESHOLD = 0.95
export const XYZ_X_CV = 0.5
export const XYZ_Y_CV = 1.0

export const CHART_COLORS = [
  '#0A6ED1',
  '#4CAF50',
  '#F5A623',
  '#7B61FF',
  '#13A4B4',
  '#5B738B',
  '#BB0000',
  '#2B78C5',
  '#36A41D',
  '#E76500',
] as const

/** SAP Fiori Horizon semantic tokens */
export const FIORI = {
  primary: '#0A6ED1',
  primaryHover: '#0854A0',
  success: '#4CAF50',
  warning: '#F5A623',
  error: '#D32F2F',
  background: '#F5F7FA',
  card: '#FFFFFF',
  border: '#E5E7EB',
  text: '#1F2937',
  textSecondary: '#6B7280',
  chartGrid: '#EEF2F6',
} as const

export const MATERIAL_TYPES = ['FDY', 'DTY', 'POY', 'ATY', 'PSF', 'IDY', 'Others'] as const

export const DENIER_PATTERN = /(\d+)\s*[Dd]\b|(?:^|[^\d])(\d{2,4})(?=\s*\/)/

export const EMPTY_FILTERS: DashboardFilters = {
  dateFrom: null,
  dateTo: null,
  salesOffices: [],
  salesExecutives: [],
  customers: [],
  materialGroups: [],
  deniers: [],
  materials: [],
  plants: [],
  divisions: [],
  distributionChannels: [],
  searchInvoice: '',
  searchCustomer: '',
  globalSearch: '',
}

/** 1 Metric Ton = 1000 Kg */
export const KG_PER_MT = 1000

/** Maps SAP / Excel header variants to canonical field keys. */
export const COLUMN_ALIASES: Record<string, string[]> = {
  billingDate: ['Billing Date', 'BillingDate', 'FKDAT'],
  billingDocument: ['Billing Document', 'BillingDocument', 'VBELN', 'Invoice'],
  soldToPartyCode: ['Sold-to Party Code', 'SoldToPartyCode', 'KUNAG'],
  soldToParty: ['Sold-to Party Name', 'Sold-to Party', 'SoldToParty', 'Customer'],
  materialGroupDescription: [
    'Material Group Desc.',
    'Material Group Description',
    'MaterialGroupDescription',
  ],
  materialGroup: ['Material Group', 'MaterialGroup', 'MATKL'],
  material: ['Material', 'MATNR', 'Material Code'],
  materialText: ['Material Text', 'MaterialText', 'MAKTX'],
  quantity: ['Quantity', 'FKIMG', 'Qty', 'Net Weight'],
  basicAmount: ['Basic Amount', 'BasicAmount', 'NETWR_BASIC'],
  netValue: ['Net Value', 'NetValue', 'NETWR'],
  salesOffice: ['Sales Office', 'SalesOffice', 'VKBUR'],
  salesExecutive: ['Sales Exec. Name', 'Sales Executive', 'SalesExecutive'],
  salesExecutiveCode: ['Sales Exec. Code', 'SalesExecutiveCode'],
  customerCity: ['Destination', 'Customer City', 'City', 'ORT01'],
  region: ['Sales District', 'Region', 'Place of Supply Desc', 'REGIO'],
  plant: ['Plant', 'WERKS'],
  plantName: ['Plant Name', 'PlantName'],
  division: ['Division', 'SPART'],
  distributionChannel: [
    'Distribution Channel',
    'DistributionChannel',
    'VTWEG',
    'Dist. Channel',
  ],
  groupAgentCode: ['Group Agent Code', 'GroupAgentCode'],
  groupAgentName: ['Group Agent Name', 'GroupAgentName'],
  agentCode: ['Agent Code', 'AgentCode'],
  agentName: ['Agent Name', 'AgentName'],
  agentControllingOffice: [
    'Agent Controlling Office',
    'AgentControllingOffice',
    'Agent City',
  ],
  grade: ['Grade', 'Sub Grade'],
  uom: ['UoM', 'VRKME', 'Unit'],
  year: ['Year'],
  month: ['Month'],
}
