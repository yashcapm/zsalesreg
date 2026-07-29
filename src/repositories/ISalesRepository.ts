import type {
  DashboardFilters,
  DataLoadResult,
  ODataQueryParams,
  ParseProgress,
  SalesRecord,
} from '@/types/sales'

/**
 * ISalesRepository — single abstraction consumed by the dashboard.
 * Swap ExcelRepository ↔ SAPRepository without touching UI components.
 */
export interface ISalesRepository {
  readonly source: 'excel' | 'odata' | 'api'

  /** Load all (or queried) sales records into memory for analytics. */
  loadAll(
    options?: {
      file?: File
      url?: string
      query?: ODataQueryParams
      onProgress?: (progress: ParseProgress) => void
    },
  ): Promise<DataLoadResult>

  /** Optional remote filter path for OData; Excel impl filters in-memory. */
  query(filters: DashboardFilters, records?: SalesRecord[]): Promise<SalesRecord[]>
}
