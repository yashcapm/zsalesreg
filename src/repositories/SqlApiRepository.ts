import type { ISalesRepository } from '@/repositories/ISalesRepository'
import { sqlApiService } from '@/services/SqlApiService'
import type {
  DashboardFilters,
  DataLoadResult,
  ODataQueryParams,
  ParseProgress,
  SalesRecord,
} from '@/types/sales'
import { applyFilters } from '@/utils/filters'

/**
 * Loads Sales_Register rows from the SAP SICF REST API (ZCL_SALES_REG_HTTP).
 */
export class SqlApiRepository implements ISalesRepository {
  readonly source = 'api' as const
  private cache: SalesRecord[] = []

  async loadAll(options?: {
    file?: File
    url?: string
    query?: ODataQueryParams
    onProgress?: (progress: ParseProgress) => void
  }): Promise<DataLoadResult> {
    try {
      const { records, loadedAt } = await sqlApiService.fetchAll(
        undefined,
        options?.onProgress,
      )
      this.cache = records
      return {
        records,
        source: 'api',
        loadedAt,
        fileName: 'Sales_Register (SQL Server)',
      }
    } catch (error) {
      options?.onProgress?.({
        stage: 'error',
        percent: 0,
        message: error instanceof Error ? error.message : 'Failed to load SQL API',
      })
      throw error
    }
  }

  async query(filters: DashboardFilters, records?: SalesRecord[]): Promise<SalesRecord[]> {
    if (!records && !this.cache.length) {
      const remote = await sqlApiService.fetchAll()
      this.cache = remote.records
      return applyFilters(remote.records, filters)
    }
    return applyFilters(records ?? this.cache, filters)
  }

  getCached(): SalesRecord[] {
    return this.cache
  }
}
