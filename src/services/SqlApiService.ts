import axios from 'axios'
import type { ParseProgress, SalesRecord } from '@/types/sales'

const baseURL = import.meta.env.VITE_API_BASE_URL ?? '/sap/bc/zsales_reg'
const sapClient = import.meta.env.VITE_SAP_CLIENT ?? '200'

const api = axios.create({
  baseURL,
  timeout: 180_000,
  params: {
    'sap-client': sapClient,
  },
})

const sapUser = import.meta.env.VITE_SAP_USER
const sapPass = import.meta.env.VITE_SAP_PASSWORD
if (sapUser && sapPass) {
  api.defaults.auth = { username: sapUser, password: sapPass }
}

export interface SqlApiQuery {
  from?: string | null
  to?: string | null
  limit?: number
}

/** Map one API row (camelCase from /UI2/CL_JSON) → SalesRecord */
function mapRow(raw: Record<string, unknown>): SalesRecord {
  const num = (v: unknown) => {
    if (v == null || v === '') return 0
    const n = Number(v)
    return isNaN(n) ? 0 : n
  }
  const str = (v: unknown) => (v == null ? '' : String(v).trim())
  const billingDateStr = str(raw.billingDate)
  const billingDate = billingDateStr ? new Date(billingDateStr) : null

  return {
    id: str(raw.id) || str(raw.billingDocument),
    billingDate,
    billingDocument: str(raw.billingDocument),
    soldToPartyCode: str(raw.soldToPartyCode),
    soldToParty: str(raw.soldToPartyName),
    materialGroupDescription: str(raw.materialGroupDesc),
    materialGroup: str(raw.materialGroup),
    material: str(raw.material),
    materialText: str(raw.materialText),
    quantity: num(raw.quantity),
    basicAmount: num(raw.basicAmount),
    netValue: num(raw.netValue),
    salesOffice: str(raw.salesOffice),
    salesExecutive: str(raw.salesExecName),
    salesExecutiveCode: str(raw.salesExecCode),
    customerCity: str(raw.destination),
    region: '',
    plant: str(raw.plant),
    plantName: str(raw.plantName),
    division: str(raw.division),
    distributionChannel: str(raw.distributionChannel),
    denier: '',
    materialType: '',
    ratePerKg: num(raw.rateBasic),
    uom: str(raw.uom),
    year: num(raw.year) || (billingDate ? billingDate.getFullYear() : null),
    month: num(raw.month) || (billingDate ? billingDate.getMonth() + 1 : null),
    groupAgentCode: str(raw.groupAgentCode),
    groupAgentName: str(raw.groupAgentName),
    agentCode: str(raw.agentCode),
    agentName: str(raw.agentName),
    agentControllingOffice: str(raw.agentControllingOff),
    grade: str(raw.grade) || str(raw.subGrade),
  }
}

/**
 * Client for SAP SICF REST: /sap/bc/zsales_reg (ZCL_SALES_REG_HTTP)
 */
export class SqlApiService {
  async fetchAll(
    _query?: SqlApiQuery,
    onProgress?: (progress: ParseProgress) => void,
  ): Promise<{ records: SalesRecord[]; elapsedMs: number; loadedAt: string }> {
    onProgress?.({
      stage: 'reading',
      percent: 10,
      message: 'Connecting to SAP Sales Register API…',
    })

    const { data } = await api.get('', {
      params: {},
    })

    onProgress?.({
      stage: 'normalizing',
      percent: 70,
      message: `Mapping ${data.count ?? 0} rows…`,
    })

    const rows = (data.data ?? data.records ?? []) as Record<string, unknown>[]
    const records = rows.map(mapRow)

    onProgress?.({
      stage: 'done',
      percent: 100,
      message: `Loaded ${records.length.toLocaleString('en-IN')} rows from SQL Server`,
      rowCount: records.length,
    })

    return {
      records,
      elapsedMs: 0,
      loadedAt: new Date().toISOString(),
    }
  }
}

export const sqlApiService = new SqlApiService()
