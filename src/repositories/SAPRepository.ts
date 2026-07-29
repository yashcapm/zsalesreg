import type { ISalesRepository } from '@/repositories/ISalesRepository'
import { sapODataService } from '@/services/SAPODataService'
import type {
  DashboardFilters,
  DataLoadResult,
  ODataQueryParams,
  ParseProgress,
  SalesRecord,
} from '@/types/sales'
import { applyFilters } from '@/utils/filters'

/**
 * Phase 2 repository — drop-in replacement for ExcelRepository.
 * Dashboard components continue to consume ISalesRepository only.
 */
export class SAPRepository implements ISalesRepository {
  readonly source = 'odata' as const
  private cache: SalesRecord[] = []

  async loadAll(options?: {
    file?: File
    url?: string
    query?: ODataQueryParams
    onProgress?: (progress: ParseProgress) => void
  }): Promise<DataLoadResult> {
    try {
      const filter = options?.query?.filter
      const records = await sapODataService.fetchAllPages(
        options?.query?.top ?? 5000,
        filter,
        options?.onProgress,
      )

      this.cache = records

      return {
        records,
        source: 'odata',
        loadedAt: new Date().toISOString(),
      }
    } catch (error) {
      options?.onProgress?.({
        stage: 'error',
        percent: 0,
        message: error instanceof Error ? error.message : 'Failed to load SAP OData',
      })
      throw error
    }
  }

  async query(filters: DashboardFilters, records?: SalesRecord[]): Promise<SalesRecord[]> {
    // For large SAP datasets, push date filters to OData when cache is empty
    if (!records && !this.cache.length) {
      const odataFilter = sapODataService.buildDateFilter(filters.dateFrom, filters.dateTo)
      const remote = await sapODataService.fetchAllPages(5000, odataFilter)
      this.cache = remote
      return applyFilters(remote, filters)
    }

    return applyFilters(records ?? this.cache, filters)
  }

  getCached(): SalesRecord[] {
    return this.cache
  }
}
