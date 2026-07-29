import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Check, ChevronsUpDown, Filter, RotateCcw, Search, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input, Label } from '@/components/ui/input'
import { useSalesData } from '@/context/SalesDataContext'
import { cn } from '@/lib/utils'
import type { DashboardFilters, FilterOptions } from '@/types/sales'
import {
  buildScopedFilterOptions,
  executivesForOffices,
  materialsForDivisionsAndGroups,
  pruneFiltersForDivision,
  recordsForDivisions,
} from '@/utils/filters'

/** SAP-style Value Help: closed by default, multi-select checkboxes. */
function ValueHelpSelect({
  label,
  options,
  selected,
  onChange,
  placeholder,
}: {
  label: string
  options: string[]
  selected: string[]
  onChange: (next: string[]) => void
  placeholder?: string
}) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const rootRef = useRef<HTMLDivElement>(null)
  const listId = useId()

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const list = needle
      ? options.filter((o) => o.toLowerCase().includes(needle))
      : options
    return list.slice(0, 200)
  }, [options, q])

  const allFilteredSelected =
    filtered.length > 0 && filtered.every((o) => selected.includes(o))

  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        setOpen(false)
        setQ('')
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        setQ('')
      }
    }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const toggle = (value: string) => {
    onChange(
      selected.includes(value)
        ? selected.filter((v) => v !== value)
        : [...selected, value],
    )
  }

  const toggleAllFiltered = () => {
    if (allFilteredSelected) {
      const remove = new Set(filtered)
      onChange(selected.filter((v) => !remove.has(v)))
    } else {
      onChange(Array.from(new Set([...selected, ...filtered])))
    }
  }

  const summary =
    selected.length === 0
      ? (placeholder ?? `Select ${label.toLowerCase()}...`)
      : selected.length === 1
        ? selected[0]
        : `${selected.length} selected`

  return (
    <div className="relative space-y-1.5" ref={rootRef}>
      <div className="flex items-center justify-between gap-2">
        <Label>{label}</Label>
        {selected.length > 0 ? (
          <button
            type="button"
            className="text-[10px] font-semibold text-[#0A6ED1] hover:text-[#0854A0]"
            onClick={() => onChange([])}
          >
            Clear
          </button>
        ) : null}
      </div>

      <button
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'flex h-10 w-full items-center justify-between gap-2 rounded-xl border bg-white px-3 text-left text-sm transition-all',
          open
            ? 'border-[#0A6ED1] ring-2 ring-[#0A6ED1]/20 shadow-sm'
            : selected.length
              ? 'border-[#1F2937]/25 bg-[#1F2937]/[0.02]'
              : 'border-slate-200 hover:border-slate-300',
        )}
      >
        <span
          className={cn(
            'truncate',
            selected.length ? 'font-medium text-[#1F2937]' : 'text-slate-400',
          )}
        >
          {summary}
        </span>
        <span className="flex shrink-0 items-center gap-1.5">
          {selected.length > 0 ? (
            <span className="rounded-md bg-[#0A6ED1] px-1.5 py-0.5 text-[10px] font-bold text-white">
              {selected.length}
            </span>
          ) : null}
          <ChevronsUpDown className="h-4 w-4 text-slate-400" />
        </span>
      </button>

      {selected.length > 0 && !open ? (
        <div className="flex flex-wrap gap-1">
          {selected.slice(0, 3).map((item) => (
            <span
              key={item}
              className="inline-flex max-w-full items-center gap-1 rounded-lg bg-[#1F2937]/5 px-2 py-0.5 text-[10px] font-medium text-[#1F2937]"
            >
              <span className="truncate">{item}</span>
              <button
                type="button"
                className="text-slate-400 hover:text-[#0A6ED1]"
                onClick={() => toggle(item)}
                aria-label={`Remove ${item}`}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
          {selected.length > 3 ? (
            <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">
              +{selected.length - 3} more
            </span>
          ) : null}
        </div>
      ) : null}

      {open ? (
        <div
          id={listId}
          className="absolute z-50 mt-1 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_12px_40px_rgba(11,31,58,0.14)]"
        >
          <div className="border-b border-slate-100 bg-[#F8FBFF] p-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                autoFocus
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={`Search ${label.toLowerCase()}...`}
                className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-xs text-slate-800 outline-none focus:border-[#0A6ED1] focus:ring-2 focus:ring-[#0A6ED1]/15"
              />
            </div>
            <div className="mt-2 flex items-center justify-between px-0.5">
              <button
                type="button"
                onClick={toggleAllFiltered}
                className="text-[11px] font-semibold text-[#1F2937] hover:text-[#0A6ED1]"
              >
                {allFilteredSelected ? 'Deselect visible' : 'Select all visible'}
              </button>
              <span className="text-[10px] text-slate-400">
                {selected.length} selected  {filtered.length} shown
              </span>
            </div>
          </div>

          <div className="max-h-56 space-y-0.5 overflow-y-auto p-1.5">
            {filtered.length === 0 ? (
              <div className="px-3 py-6 text-center text-xs text-slate-400">No matches found</div>
            ) : (
              filtered.map((opt) => {
                const checked = selected.includes(opt)
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => toggle(opt)}
                    className={cn(
                      'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition-colors',
                      checked
                        ? 'bg-[#0A6ED1]/8 text-[#1F2937]'
                        : 'text-slate-700 hover:bg-slate-50',
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors',
                        checked
                          ? 'border-[#0A6ED1] bg-[#0A6ED1] text-white'
                          : 'border-slate-300 bg-white',
                      )}
                    >
                      {checked ? <Check className="h-3 w-3" strokeWidth={3} /> : null}
                    </span>
                    <span className="truncate font-medium">{opt}</span>
                  </button>
                )
              })
            )}
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-3 py-2">
            <button
              type="button"
              className="text-[11px] font-medium text-slate-500 hover:text-[#0A6ED1]"
              onClick={() => onChange([])}
            >
              Clear all
            </button>
            <Button
              size="sm"
              onClick={() => {
                setOpen(false)
                setQ('')
              }}
            >
              Done
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  )
}

function patchFilters(
  setFilters: (fn: (prev: DashboardFilters) => DashboardFilters) => void,
  patch: Partial<DashboardFilters>,
) {
  setFilters((prev) => ({ ...prev, ...patch }))
}

function ActiveFilterChips({
  filters,
  setFilters,
}: {
  filters: DashboardFilters
  setFilters: (fn: (prev: DashboardFilters) => DashboardFilters) => void
}) {
  const chips: { key: string; label: string; onRemove: () => void }[] = []

  const addMulti = (key: keyof DashboardFilters, title: string, values: string[]) => {
    values.forEach((v) => {
      chips.push({
        key: `${key}-${v}`,
        label: `${title}: ${v}`,
        onRemove: () =>
          patchFilters(setFilters, {
            [key]: values.filter((x) => x !== v),
          } as Partial<DashboardFilters>),
      })
    })
  }

  addMulti('salesOffices', 'Office', filters.salesOffices)
  addMulti('salesExecutives', 'Executive', filters.salesExecutives)
  addMulti('customers', 'Customer', filters.customers)
  addMulti('materialGroups', 'Group', filters.materialGroups)
  addMulti('deniers', 'Denier', filters.deniers)
  addMulti('materials', 'Material', filters.materials)
  addMulti('divisions', 'Division', filters.divisions)
  addMulti('distributionChannels', 'Channel', filters.distributionChannels)
  addMulti('plants', 'Plant', filters.plants)

  if (!chips.length) return null

  return (
    <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#0A6ED1]/15 bg-[#0A6ED1]/[0.04] p-2.5">
      <span className="mr-1 text-[10px] font-bold uppercase tracking-wider text-[#0A6ED1]">
        Active
      </span>
      {chips.slice(0, 14).map((chip) => (
        <button
          key={chip.key}
          type="button"
          onClick={chip.onRemove}
          className="inline-flex max-w-[220px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-[#1F2937] shadow-sm hover:border-[#0A6ED1]/40"
        >
          <span className="truncate">{chip.label}</span>
          <X className="h-3 w-3 shrink-0 text-slate-400" />
        </button>
      ))}
      {chips.length > 14 ? (
        <span className="text-[11px] text-slate-500">+{chips.length - 14} more</span>
      ) : null}
    </div>
  )
}

export function FilterPanel({ options }: { options: FilterOptions }) {
  const { filters, setFilters, clearFilters, dateBounds, filteredRecords, records } =
    useSalesData()

  const scopedRecords = useMemo(
    () => recordsForDivisions(records, filters.divisions),
    [records, filters.divisions],
  )

  const scopedOptions = useMemo(
    () => buildScopedFilterOptions(records, filters.divisions),
    [records, filters.divisions],
  )

  const executiveOptions = useMemo(
    () => executivesForOffices(scopedRecords, filters.salesOffices),
    [scopedRecords, filters.salesOffices],
  )

  const materialGroupOptions = scopedOptions.materialGroups

  const materialOptions = useMemo(
    () =>
      materialsForDivisionsAndGroups(
        records,
        filters.divisions,
        filters.materialGroups,
      ),
    [records, filters.divisions, filters.materialGroups],
  )

  useEffect(() => {
    if (!filters.salesExecutives.length) return
    const allowed = new Set(executiveOptions)
    const next = filters.salesExecutives.filter((e) => allowed.has(e))
    if (next.length !== filters.salesExecutives.length) {
      patchFilters(setFilters, { salesExecutives: next })
    }
  }, [executiveOptions, filters.salesExecutives, setFilters])

  useEffect(() => {
    if (!filters.materialGroups.length) return
    const allowed = new Set(materialGroupOptions)
    const next = filters.materialGroups.filter((g) => allowed.has(g))
    if (next.length !== filters.materialGroups.length) {
      patchFilters(setFilters, { materialGroups: next })
    }
  }, [materialGroupOptions, filters.materialGroups, setFilters])

  useEffect(() => {
    if (!filters.materials.length) return
    const allowed = new Set(materialOptions)
    const next = filters.materials.filter((m) => allowed.has(m))
    if (next.length !== filters.materials.length) {
      patchFilters(setFilters, { materials: next })
    }
  }, [materialOptions, filters.materials, setFilters])

  const onSalesOfficesChange = (salesOffices: string[]) => {
    const allowed = new Set(executivesForOffices(scopedRecords, salesOffices))
    patchFilters(setFilters, {
      salesOffices,
      salesExecutives: filters.salesExecutives.filter((e) => allowed.has(e)),
    })
  }

  const onDivisionsChange = (divisions: string[]) => {
    setFilters((prev) => ({
      ...prev,
      divisions,
      ...pruneFiltersForDivision(records, divisions, prev),
    }))
  }

  const onMaterialGroupsChange = (materialGroups: string[]) => {
    const materialOpts = materialsForDivisionsAndGroups(
      records,
      filters.divisions,
      materialGroups,
    )
    const allowed = new Set(materialOpts)
    patchFilters(setFilters, {
      materialGroups,
      materials: filters.materials.filter((m) => allowed.has(m)),
    })
  }

  return (
    <Card className="no-print overflow-visible border-[#0A6ED1]/10 shadow-[0_8px_30px_rgba(10,110,209,0.06)]">
      <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-slate-100 bg-[#EFF4F9] pb-3">
        <div>
          <CardTitle className="flex items-center gap-2 text-[#32363A]">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0A6ED1] text-white shadow-sm">
              <Filter className="h-4 w-4" />
            </span>
            Selection Criteria
          </CardTitle>
          <p className="mt-1 text-xs text-[#6B7280]">
            <span className="font-semibold text-[#32363A]">
              {filteredRecords.length.toLocaleString('en-IN')}
            </span>{' '}
            of {records.length.toLocaleString('en-IN')} line items
            {filters.divisions.length ? (
              <>
                {' '}
                ? Division:{' '}
                <span className="font-medium text-[#0A6ED1]">
                  {filters.divisions.join(', ')}
                </span>
              </>
            ) : null}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={clearFilters}>
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </Button>
      </CardHeader>
      <CardContent className="space-y-4 overflow-visible pt-4">
        <ActiveFilterChips filters={filters} setFilters={setFilters} />

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          <div className="space-y-1.5">
            <Label>Billing Date From</Label>
            <Input
              type="date"
              value={filters.dateFrom ?? ''}
              min={dateBounds.min ?? undefined}
              max={dateBounds.max ?? undefined}
              onChange={(e) =>
                patchFilters(setFilters, { dateFrom: e.target.value || null })
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label>Billing Date To</Label>
            <Input
              type="date"
              value={filters.dateTo ?? ''}
              min={dateBounds.min ?? undefined}
              max={dateBounds.max ?? undefined}
              onChange={(e) =>
                patchFilters(setFilters, { dateTo: e.target.value || null })
              }
            />
          </div>
          <ValueHelpSelect
            label="Distribution Channel"
            options={scopedOptions.distributionChannels}
            selected={filters.distributionChannels}
            onChange={(distributionChannels) =>
              patchFilters(setFilters, { distributionChannels })
            }
          />
          <ValueHelpSelect
            label="Division"
            options={options.divisions}
            selected={filters.divisions}
            onChange={onDivisionsChange}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          <ValueHelpSelect
            label="Sales Office"
            options={scopedOptions.salesOffices}
            selected={filters.salesOffices}
            onChange={onSalesOfficesChange}
          />
          <ValueHelpSelect
            label="Sales Executive"
            options={executiveOptions}
            selected={filters.salesExecutives}
            onChange={(salesExecutives) =>
              patchFilters(setFilters, { salesExecutives })
            }
            placeholder={
              filters.salesOffices.length
                ? 'Select executive for office...'
                : 'All executives (or pick office first)...'
            }
          />
          <ValueHelpSelect
            label="Customer"
            options={scopedOptions.customers}
            selected={filters.customers}
            onChange={(customers) => patchFilters(setFilters, { customers })}
          />
          <ValueHelpSelect
            label="Material Group"
            options={materialGroupOptions}
            selected={filters.materialGroups}
            onChange={onMaterialGroupsChange}
            placeholder={
              filters.divisions.length
                ? 'Select material group for division...'
                : 'All groups (or pick division first)...'
            }
          />
          <ValueHelpSelect
            label="Denier"
            options={scopedOptions.deniers}
            selected={filters.deniers}
            onChange={(deniers) => patchFilters(setFilters, { deniers })}
          />
          <ValueHelpSelect
            label="Material"
            options={materialOptions}
            selected={filters.materials}
            onChange={(materials) => patchFilters(setFilters, { materials })}
            placeholder={
              filters.divisions.length
                ? filters.materialGroups.length
                  ? 'Select material for division & group...'
                  : 'Select material for division...'
                : 'All materials (or pick division first)...'
            }
          />
          <ValueHelpSelect
            label="Plant"
            options={scopedOptions.plants}
            selected={filters.plants}
            onChange={(plants) => patchFilters(setFilters, { plants })}
          />
        </div>
      </CardContent>
    </Card>
  )
}
