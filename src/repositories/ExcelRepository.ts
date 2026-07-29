import type { ISalesRepository } from '@/repositories/ISalesRepository'
import { excelDataService } from '@/services/ExcelDataService'
import type {
  DashboardFilters,
  DataLoadResult,
  ODataQueryParams,
  ParseProgress,
  SalesRecord,
} from '@/types/sales'
import { applyFilters } from '@/utils/filters'

export class ExcelRepository implements ISalesRepository {
  readonly source = 'excel' as const
  private cache: SalesRecord[] = []

  async loadAll(options?: {
    file?: File
    url?: string
    query?: ODataQueryParams
    onProgress?: (progress: ParseProgress) => void
  }): Promise<DataLoadResult> {
    try {
      let result: { records: SalesRecord[]; fileName: string }

      if (options?.file) {
        result = await excelDataService.parseFile(options.file, options.onProgress)
      } else if (options?.url) {
        result = await excelDataService.parseUrl(options.url, options.onProgress)
      } else {
        throw new Error('ExcelRepository requires a File or URL to load data.')
      }

      this.cache = result.records

      return {
        records: result.records,
        source: 'excel',
        loadedAt: new Date().toISOString(),
        fileName: result.fileName,
      }
    } catch (error) {
      options?.onProgress?.({
        stage: 'error',
        percent: 0,
        message: error instanceof Error ? error.message : 'Failed to load Excel file',
      })
      throw error
    }
  }

  async query(filters: DashboardFilters, records?: SalesRecord[]): Promise<SalesRecord[]> {
    const source = records ?? this.cache
    return applyFilters(source, filters)
  }

  getCached(): SalesRecord[] {
    return this.cache
  }
}
