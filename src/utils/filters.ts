import type { DashboardFilters, FilterOptions, SalesRecord } from '@/types/sales'
import { toISODate, uniqueSorted } from '@/utils/formatters'

function matchesMulti(selected: string[], value: string): boolean {
  if (!selected.length) return true
  return selected.includes(value)
}

function matchesMaterialGroup(selected: string[], row: SalesRecord): boolean {
  if (!selected.length) return true
  return selected.some(
    (s) =>
      row.materialGroupDescription === s ||
      row.materialGroup === s ||
      row.materialType === s,
  )
}

function includesInsensitive(haystack: string, needle: string): boolean {
  if (!needle.trim()) return true
  return haystack.toLowerCase().includes(needle.trim().toLowerCase())
}

export function applyFilters(
  records: SalesRecord[],
  filters: DashboardFilters,
): SalesRecord[] {
  const from = filters.dateFrom ? new Date(filters.dateFrom) : null
  const to = filters.dateTo ? new Date(filters.dateTo) : null
  if (from) from.setHours(0, 0, 0, 0)
  if (to) to.setHours(23, 59, 59, 999)

  return records.filter((row) => {
    if (from || to) {
      if (!row.billingDate) return false
      const t = row.billingDate.getTime()
      if (from && t < from.getTime()) return false
      if (to && t > to.getTime()) return false
    }

    if (!matchesMulti(filters.salesOffices, row.salesOffice)) return false
    if (!matchesMulti(filters.salesExecutives, row.salesExecutive)) return false
    if (!matchesMulti(filters.customers, row.soldToParty)) return false
    if (!matchesMaterialGroup(filters.materialGroups, row)) return false
    if (!matchesMulti(filters.deniers, row.denier)) return false
    if (!matchesMulti(filters.materials, row.materialText || row.material)) return false
    if (!matchesMulti(filters.plants, row.plant)) return false
    if (!matchesMulti(filters.divisions, row.division)) return false
    if (!matchesMulti(filters.distributionChannels, row.distributionChannel)) return false

    if (
      filters.searchInvoice &&
      !includesInsensitive(row.billingDocument, filters.searchInvoice)
    ) {
      return false
    }

    if (
      filters.searchCustomer &&
      !includesInsensitive(row.soldToParty, filters.searchCustomer) &&
      !includesInsensitive(row.soldToPartyCode, filters.searchCustomer)
    ) {
      return false
    }

    return true
  })
}

export function getDateBounds(records: SalesRecord[]): {
  min: string | null
  max: string | null
} {
  let min: Date | null = null
  let max: Date | null = null
  for (const row of records) {
    if (!row.billingDate) continue
    if (!min || row.billingDate < min) min = row.billingDate
    if (!max || row.billingDate > max) max = row.billingDate
  }
  return { min: toISODate(min), max: toISODate(max) }
}

/** Prefer exact "DTY" division, else any division containing DTY. */
export function resolveDefaultDivisions(records: SalesRecord[]): string[] {
  const divisions = uniqueSorted(records.map((r) => r.division))
  const exact = divisions.find((d) => d.toUpperCase() === 'DTY')
  if (exact) return [exact]
  const partial = divisions.find((d) => d.toUpperCase().includes('DTY'))
  return partial ? [partial] : []
}

/** Records scoped to selected divisions (all records when none selected). */
export function recordsForDivisions(
  records: SalesRecord[],
  divisions: string[],
): SalesRecord[] {
  if (!divisions.length) return records
  return records.filter((r) => divisions.includes(r.division))
}

/** Filter value-help options scoped to selected division(s). */
export function buildScopedFilterOptions(
  records: SalesRecord[],
  divisions: string[],
): Pick<
  FilterOptions,
  | 'salesOffices'
  | 'salesExecutives'
  | 'customers'
  | 'materialGroups'
  | 'deniers'
  | 'materials'
  | 'plants'
  | 'distributionChannels'
> {
  const scoped = recordsForDivisions(records, divisions)
  return {
    salesOffices: uniqueSorted(scoped.map((r) => r.salesOffice)),
    salesExecutives: uniqueSorted(scoped.map((r) => r.salesExecutive)),
    customers: uniqueSorted(scoped.map((r) => r.soldToParty)),
    materialGroups: uniqueSorted(scoped.map(materialGroupLabel)),
    deniers: uniqueSorted(scoped.map((r) => r.denier).filter(Boolean)),
    materials: uniqueSorted(scoped.map(materialLabel)),
    plants: uniqueSorted(scoped.map((r) => r.plant)),
    distributionChannels: uniqueSorted(scoped.map((r) => r.distributionChannel)),
  }
}

/** Drop dependent filter selections that are invalid after division change. */
export function pruneFiltersForDivision(
  records: SalesRecord[],
  divisions: string[],
  filters: DashboardFilters,
): Partial<DashboardFilters> {
  const scoped = recordsForDivisions(records, divisions)
  const opts = buildScopedFilterOptions(records, divisions)
  const salesOffices = filters.salesOffices.filter((o) => opts.salesOffices.includes(o))
  const salesExecutives = filters.salesExecutives.filter((e) =>
    executivesForOffices(scoped, salesOffices).includes(e),
  )
  const materialGroups = filters.materialGroups.filter((g) => opts.materialGroups.includes(g))
  return {
    salesOffices,
    salesExecutives,
    customers: filters.customers.filter((c) => opts.customers.includes(c)),
    deniers: filters.deniers.filter((d) => opts.deniers.includes(d)),
    plants: filters.plants.filter((p) => opts.plants.includes(p)),
    distributionChannels: filters.distributionChannels.filter((dc) =>
      opts.distributionChannels.includes(dc),
    ),
    materialGroups,
    materials: filters.materials.filter((m) =>
      materialsForDivisionsAndGroups(records, divisions, materialGroups).includes(m),
    ),
  }
}

/** Sales executives belonging to the selected sales offices (cascading value help). */
export function executivesForOffices(
  records: SalesRecord[],
  salesOffices: string[],
): string[] {
  const source = salesOffices.length
    ? records.filter((r) => salesOffices.includes(r.salesOffice))
    : records
  return uniqueSorted(source.map((r) => r.salesExecutive))
}

function materialGroupLabel(row: SalesRecord): string {
  return row.materialGroupDescription || row.materialGroup || row.materialType
}

function materialLabel(row: SalesRecord): string {
  return row.materialText || row.material
}

/** Material groups available for the selected divisions (cascading value help). */
export function materialGroupsForDivisions(
  records: SalesRecord[],
  divisions: string[],
): string[] {
  return uniqueSorted(recordsForDivisions(records, divisions).map(materialGroupLabel))
}

/** Materials available for selected divisions and optional material groups (cascading value help). */
export function materialsForDivisionsAndGroups(
  records: SalesRecord[],
  divisions: string[],
  materialGroups: string[],
): string[] {
  let source = recordsForDivisions(records, divisions)
  if (materialGroups.length) {
    source = source.filter((r) => matchesMaterialGroup(materialGroups, r))
  }
  return uniqueSorted(source.map(materialLabel))
}
