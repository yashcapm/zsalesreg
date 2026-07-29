import { DATA_SOURCE } from '@/constants'
import { ExcelRepository } from '@/repositories/ExcelRepository'
import type { ISalesRepository } from '@/repositories/ISalesRepository'
import { SAPRepository } from '@/repositories/SAPRepository'
import { SqlApiRepository } from '@/repositories/SqlApiRepository'
import type { DataSourceType } from '@/types/sales'

/**
 * Composition root — change DATA_SOURCE (or env) to switch providers.
 * excel | odata | api (MSSQL REST)
 */
export function createSalesRepository(
  source: DataSourceType = DATA_SOURCE,
): ISalesRepository {
  if (source === 'odata') return new SAPRepository()
  if (source === 'api') return new SqlApiRepository()
  return new ExcelRepository()
}

export const salesRepository: ISalesRepository = createSalesRepository()
