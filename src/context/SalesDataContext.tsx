import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { DATA_SOURCE, EMPTY_FILTERS } from '@/constants'
import { salesRepository } from '@/repositories/SalesRepository'
import type {
  DashboardAnalytics,
  DashboardFilters,
  DataLoadResult,
  ParseProgress,
  SalesRecord,
} from '@/types/sales'
import { buildDashboardAnalytics } from '@/utils/analytics'
import { applyFilters, getDateBounds, resolveDefaultDivisions } from '@/utils/filters'

const BUNDLED_EXCEL_URL = '/data/EXPORT.XLSX'

function buildInitialFilters(records: SalesRecord[]): DashboardFilters {
  const bounds = getDateBounds(records)
  return {
    ...EMPTY_FILTERS,
    dateFrom: bounds.min,
    dateTo: bounds.max,
    divisions: resolveDefaultDivisions(records),
  }
}

interface SalesDataContextValue {
  records: SalesRecord[]
  filteredRecords: SalesRecord[]
  analytics: DashboardAnalytics | null
  filterOptions: import('@/types/sales').FilterOptions
  filters: DashboardFilters
  setFilters: (next: DashboardFilters | ((prev: DashboardFilters) => DashboardFilters)) => void
  clearFilters: () => void
  isLoading: boolean
  progress: ParseProgress | null
  error: string | null
  meta: DataLoadResult | null
  loadFromFile: (file: File) => Promise<void>
  loadFromUrl: (url: string) => Promise<void>
  loadFromOData: () => Promise<void>
  loadFromApi: () => Promise<void>
  dateBounds: { min: string | null; max: string | null }
}

const SalesDataContext = createContext<SalesDataContextValue | null>(null)

export function SalesDataProvider({ children }: { children: ReactNode }) {
  const [records, setRecords] = useState<SalesRecord[]>([])
  const [filters, setFilters] = useState<DashboardFilters>(EMPTY_FILTERS)
  const [isLoading, setIsLoading] = useState(false)
  const [progress, setProgress] = useState<ParseProgress | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [meta, setMeta] = useState<DataLoadResult | null>(null)
  const autoLoaded = useRef(false)

  const load = useCallback(async (loader: () => Promise<DataLoadResult>) => {
    setIsLoading(true)
    setError(null)
    setProgress({ stage: 'reading', percent: 0, message: 'Starting…' })
    try {
      const result = await loader()
      setRecords(result.records)
      setMeta(result)
      setFilters(buildInitialFilters(result.records))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data')
      setRecords([])
      setMeta(null)
    } finally {
      setIsLoading(false)
    }
  }, [])

  const loadFromFile = useCallback(
    (file: File) =>
      load(() =>
        salesRepository.loadAll({
          file,
          onProgress: setProgress,
        }),
      ),
    [load],
  )

  const loadFromUrl = useCallback(
    (url: string) =>
      load(() =>
        salesRepository.loadAll({
          url,
          onProgress: setProgress,
        }),
      ),
    [load],
  )

  const loadFromOData = useCallback(
    () =>
      load(async () => {
        const { createSalesRepository } = await import('@/repositories/SalesRepository')
        const repo = createSalesRepository('odata')
        return repo.loadAll({ onProgress: setProgress })
      }),
    [load],
  )

  const loadFromApi = useCallback(
    () =>
      load(async () => {
        const { createSalesRepository } = await import('@/repositories/SalesRepository')
        const repo = createSalesRepository('api')
        return repo.loadAll({ onProgress: setProgress })
      }),
    [load],
  )

  useEffect(() => {
    if (autoLoaded.current) return
    autoLoaded.current = true
    if (DATA_SOURCE === 'api') {
      void loadFromApi()
    } else if (DATA_SOURCE === 'odata') {
      void loadFromOData()
    } else {
      void loadFromUrl(BUNDLED_EXCEL_URL)
    }
  }, [loadFromUrl, loadFromApi, loadFromOData])

  const clearFilters = useCallback(() => {
    setFilters(buildInitialFilters(records))
  }, [records])

  const filteredRecords = useMemo(
    () => applyFilters(records, filters),
    [records, filters],
  )

  const analytics = useMemo(
    () => (filteredRecords.length ? buildDashboardAnalytics(filteredRecords) : null),
    [filteredRecords],
  )

  const filterOptions = useMemo(() => {
    if (!records.length) {
      return {
        salesOffices: [],
        salesExecutives: [],
        customers: [],
        materialGroups: [],
        deniers: [],
        materials: [],
        plants: [],
        divisions: [],
        distributionChannels: [],
      }
    }
    return buildDashboardAnalytics(records).filterOptions
  }, [records])

  const dateBounds = useMemo(() => getDateBounds(records), [records])

  const value = useMemo(
    () => ({
      records,
      filteredRecords,
      analytics,
      filterOptions,
      filters,
      setFilters,
      clearFilters,
      isLoading,
      progress,
      error,
      meta,
      loadFromFile,
      loadFromUrl,
      loadFromOData,
      loadFromApi,
      dateBounds,
    }),
    [
      records,
      filteredRecords,
      analytics,
      filterOptions,
      filters,
      clearFilters,
      isLoading,
      progress,
      error,
      meta,
      loadFromFile,
      loadFromUrl,
      loadFromOData,
      loadFromApi,
      dateBounds,
    ],
  )

  return <SalesDataContext.Provider value={value}>{children}</SalesDataContext.Provider>
}

export function useSalesData() {
  const ctx = useContext(SalesDataContext)
  if (!ctx) throw new Error('useSalesData must be used within SalesDataProvider')
  return ctx
}
