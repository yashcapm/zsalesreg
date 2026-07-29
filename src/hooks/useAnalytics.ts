import { useMemo } from 'react'
import type { SalesRecord } from '@/types/sales'
import { buildDashboardAnalytics } from '@/utils/analytics'

export function useAnalytics(records: SalesRecord[]) {
  return useMemo(
    () => (records.length ? buildDashboardAnalytics(records) : null),
    [records],
  )
}
