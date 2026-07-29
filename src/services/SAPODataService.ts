import axios, { type AxiosInstance } from 'axios'
import { ODATA_BASE_URL, ODATA_ENTITY_SET } from '@/constants'
import type { ODataQueryParams, ParseProgress, SalesRecord } from '@/types/sales'
import { mapODataEntity } from '@/utils/dataParser'

interface ODataResponse {
  d?: {
    results?: Record<string, unknown>[]
    __count?: string
  }
  value?: Record<string, unknown>[]
  '@odata.count'?: number
}

/**
 * SAP OData V2/V4 client for ZSALES_REGISTER_SRV.
 * Ready for Phase 2 — swap repository implementation only.
 */
export class SAPODataService {
  private readonly client: AxiosInstance
  private readonly entitySet: string

  constructor(baseURL = ODATA_BASE_URL, entitySet = ODATA_ENTITY_SET) {
    this.entitySet = entitySet
    this.client = axios.create({
      baseURL,
      timeout: 120_000,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
    })
  }

  async fetchSales(
    query: ODataQueryParams = {},
    onProgress?: (progress: ParseProgress) => void,
  ): Promise<{ records: SalesRecord[]; total?: number }> {
    onProgress?.({
      stage: 'reading',
      percent: 10,
      message: 'Connecting to SAP OData service…',
    })

    const params: Record<string, string | number> = {
      $format: 'json',
    }

    if (query.top !== undefined) params['$top'] = query.top
    if (query.skip !== undefined) params['$skip'] = query.skip
    if (query.filter) params['$filter'] = query.filter
    if (query.orderby) params['$orderby'] = query.orderby
    if (query.select) params['$select'] = query.select
    if (query.expand) params['$expand'] = query.expand

    // Request inline count when paginating
    if (query.top !== undefined || query.skip !== undefined) {
      params['$inlinecount'] = 'allpages'
      params['$count'] = 'true'
    }

    onProgress?.({
      stage: 'parsing',
      percent: 40,
      message: 'Fetching SalesSet…',
    })

    const { data } = await this.client.get<ODataResponse>(`/${this.entitySet}`, {
      params,
    })

    const raw = data.d?.results ?? data.value ?? []
    const total =
      (data.d?.__count ? Number(data.d.__count) : undefined) ??
      data['@odata.count']

    onProgress?.({
      stage: 'normalizing',
      percent: 70,
      message: `Mapping ${raw.length.toLocaleString('en-IN')} OData entities…`,
      rowCount: raw.length,
    })

    const records = raw.map((entity, index) => mapODataEntity(entity, index))

    onProgress?.({
      stage: 'done',
      percent: 100,
      message: `Loaded ${records.length.toLocaleString('en-IN')} records from SAP`,
      rowCount: records.length,
    })

    return { records, total }
  }

  /**
   * Fetch all pages for analytics workloads.
   * Uses $top/$skip until exhausted.
   */
  async fetchAllPages(
    pageSize = 5000,
    filter?: string,
    onProgress?: (progress: ParseProgress) => void,
  ): Promise<SalesRecord[]> {
    const all: SalesRecord[] = []
    let skip = 0
    let total = Number.POSITIVE_INFINITY

    while (skip < total) {
      const { records, total: remoteTotal } = await this.fetchSales(
        { top: pageSize, skip, filter, orderby: 'BillingDate asc' },
        onProgress,
      )

      if (remoteTotal !== undefined) total = remoteTotal
      all.push(...records)

      if (records.length < pageSize) break
      skip += pageSize

      onProgress?.({
        stage: 'parsing',
        percent: Math.min(95, Math.round((all.length / (total || all.length)) * 100)),
        message: `Fetched ${all.length.toLocaleString('en-IN')} rows…`,
        rowCount: all.length,
      })
    }

    return all
  }

  buildDateFilter(from?: string | null, to?: string | null): string | undefined {
    const parts: string[] = []
    if (from) {
      parts.push(`BillingDate ge datetime'${from}T00:00:00'`)
    }
    if (to) {
      parts.push(`BillingDate le datetime'${to}T23:59:59'`)
    }
    return parts.length ? parts.join(' and ') : undefined
  }
}

export const sapODataService = new SAPODataService()
