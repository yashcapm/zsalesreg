import { useEffect, useMemo, useState } from 'react'
import {
  ChevronDown,
  ChevronRight,
  Download,
  FolderTree,
  Search,
  UnfoldVertical,
  FoldVertical,
  X,
} from 'lucide-react'
import { HierarchyConfigurator } from '@/components/tables/HierarchyConfigurator'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import type { HierarchyLevel, HierarchyNode } from '@/types/hierarchy'
import type { SalesRecord } from '@/types/sales'
import {
  aggregateRootTotals,
  buildDynamicHierarchy,
  expandPathToNode,
  expandToLevel,
  filterHierarchyTree,
  findNodePath,
  flattenVisibleNodes,
  LEVEL_LABELS,
  levelsToBreadcrumb,
} from '@/utils/hierarchy'
import {
  getHierarchyVariant,
  getLastVariantId,
  loadHierarchyVariants,
  touchHierarchyVariant,
} from '@/utils/hierarchyVariants'
import { exportHierarchyToExcel } from '@/utils/export'
import {
  formatIndianCurrency,
  formatMt,
  formatRate,
} from '@/utils/formatters'

type SortKey = 'label' | 'quantity' | 'basicAmount' | 'netValue' | 'invoiceCount' | 'averageRate'

function sortTree(
  nodes: HierarchyNode[],
  sortKey: SortKey,
  sortDir: 'asc' | 'desc',
): HierarchyNode[] {
  const mul = sortDir === 'asc' ? 1 : -1
  const sorted = [...nodes].sort((a, b) => {
    if (sortKey === 'label') {
      return mul * a.label.localeCompare(b.label)
    }
    return mul * ((a[sortKey] as number) - (b[sortKey] as number))
  })
  return sorted.map((n) => ({
    ...n,
    children: sortTree(n.children, sortKey, sortDir),
  }))
}

const LEVEL_TONE: Record<string, string> = {
  groupAgent: 'text-[#0A6ED1]',
  agent: 'text-[#0854A0]',
  agentControllingOffice: 'text-[#0A6ED1]',
  soldToParty: 'text-[#32363A]',
  division: 'text-[#0A6ED1]',
  salesOffice: 'text-[#0A6ED1]',
  salesExecutive: 'text-[#0854A0]',
  materialGroup: 'text-[#32363A]',
  material: 'text-[#6B7280]',
  grade: 'text-[#6B7280]',
  denier: 'text-[#6B7280]',
  plant: 'text-[#32363A]',
  distributionChannel: 'text-[#0854A0]',
  region: 'text-[#32363A]',
}

function loadInitialHierarchy(): {
  levels: HierarchyLevel[]
  variantId: string | null
  reportName: string
} {
  const lastId = getLastVariantId()
  const last = lastId ? getHierarchyVariant(lastId) : null
  if (last) {
    touchHierarchyVariant(last.id)
    return { levels: [...last.levels], variantId: last.id, reportName: last.name }
  }
  const first = loadHierarchyVariants()[0]
  if (first) {
    touchHierarchyVariant(first.id)
    return { levels: [...first.levels], variantId: first.id, reportName: first.name }
  }
  return { levels: [], variantId: null, reportName: 'Untitled Report' }
}

export function HierarchicalReport({
  records,
  showConfigurator = true,
}: {
  records: SalesRecord[]
  showConfigurator?: boolean
}) {
  const initial = useMemo(() => loadInitialHierarchy(), [])
  const [levels, setLevels] = useState<HierarchyLevel[]>(initial.levels)
  const [baselineLevels, setBaselineLevels] = useState<HierarchyLevel[]>(initial.levels)
  const [activeVariantId, setActiveVariantId] = useState<string | null>(initial.variantId)
  const [reportName, setReportName] = useState(initial.reportName)
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set())
  const [focusedId, setFocusedId] = useState<string | null>(null)
  const [activeLevel, setActiveLevel] = useState(0)
  const [search, setSearch] = useState('')
  const [sortKey, setSortKey] = useState<SortKey>('netValue')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')

  const dirty =
    JSON.stringify(levels) !== JSON.stringify(baselineLevels) ||
    (!activeVariantId && levels.length > 0)

  const handleLevelsChange = (next: HierarchyLevel[]) => {
    setLevels(next)
  }

  const handleVariantChange = (id: string | null) => {
    setActiveVariantId(id)
    if (!id) {
      setBaselineLevels([])
      setReportName('Untitled Report')
      return
    }
    const v = getHierarchyVariant(id)
    if (v) {
      setBaselineLevels([...v.levels])
      setReportName(v.name)
    }
  }

  // Keep baseline in sync after external save (variant list refresh via id + levels match)
  useEffect(() => {
    if (!activeVariantId) return
    const v = getHierarchyVariant(activeVariantId)
    if (v && JSON.stringify(v.levels) === JSON.stringify(levels)) {
      setBaselineLevels([...v.levels])
      setReportName(v.name)
    }
  }, [activeVariantId, levels])

  // Reset expansion when hierarchy definition changes
  useEffect(() => {
    setExpanded(new Set())
    setFocusedId(null)
    setActiveLevel(0)
  }, [levels])

  const tree = useMemo(() => buildDynamicHierarchy(records, levels), [records, levels])
  const filtered = useMemo(() => filterHierarchyTree(tree, search), [tree, search])
  const sorted = useMemo(
    () => sortTree(filtered, sortKey, sortDir),
    [filtered, sortKey, sortDir],
  )
  const visible = useMemo(
    () => flattenVisibleNodes(sorted, expanded),
    [sorted, expanded],
  )
  const totals = useMemo(() => aggregateRootTotals(sorted), [sorted])
  const crumbs = levelsToBreadcrumb(levels)
  const description = crumbs.length ? crumbs.join(' → ') : 'Add levels to build your report'

  const focusedPath = useMemo(
    () => (focusedId ? findNodePath(sorted, focusedId) : null),
    [sorted, focusedId],
  )

  const drillToLevel = (levelIndex: number) => {
    setActiveLevel(levelIndex)
    setFocusedId(null)
    setExpanded(expandToLevel(sorted, levelIndex))
  }

  const drillInto = (node: HierarchyNode) => {
    setFocusedId(node.id)
    const path = findNodePath(sorted, node.id)
    setActiveLevel(path ? path.length - 1 : 0)
    setExpanded(expandPathToNode(sorted, node.id))
  }

  const toggleChevron = (node: HierarchyNode) => {
    if (expanded.has(node.id)) {
      setExpanded((prev) => {
        const next = new Set(prev)
        next.delete(node.id)
        const walk = (n: HierarchyNode) => {
          next.delete(n.id)
          n.children.forEach(walk)
        }
        node.children.forEach(walk)
        return next
      })
      if (focusedId === node.id) {
        const path = findNodePath(sorted, node.id)
        const parent = path && path.length > 1 ? path[path.length - 2]! : null
        setFocusedId(parent?.id ?? null)
        setActiveLevel(parent ? (findNodePath(sorted, parent.id)?.length ?? 1) - 1 : 0)
      }
    } else {
      drillInto(node)
    }
  }

  const expandAll = () => {
    const ids = new Set<string>()
    const walk = (nodes: HierarchyNode[]) => {
      for (const n of nodes) {
        if (n.children.length) {
          ids.add(n.id)
          walk(n.children)
        }
      }
    }
    walk(sorted)
    setExpanded(ids)
    setFocusedId(null)
    setActiveLevel(Math.max(0, levels.length - 1))
  }

  const collapseAll = () => {
    setExpanded(new Set())
    setFocusedId(null)
    setActiveLevel(0)
  }

  const clearFocus = () => {
    setFocusedId(null)
    setExpanded(new Set())
    setActiveLevel(0)
  }

  const onSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDir(key === 'label' ? 'asc' : 'desc')
    }
  }

  const sortMark = (key: SortKey) => {
    if (sortKey !== key) return null
    return sortDir === 'asc' ? ' ↑' : ' ↓'
  }

  const focusedDepth = focusedPath ? focusedPath.length - 1 : -1
  const highlightLevel = focusedDepth >= 0 ? focusedDepth : activeLevel

  return (
    <div className="space-y-3">
      {showConfigurator ? (
        <HierarchyConfigurator
          levels={levels}
          onChange={handleLevelsChange}
          activeVariantId={activeVariantId}
          onActiveVariantChange={handleVariantChange}
          dirty={dirty}
        />
      ) : null}

      {!levels.length ? (
        <div className="rounded-2xl border border-dashed border-[#0A6ED1]/25 bg-[#F8FBFF] px-6 py-12 text-center">
          <FolderTree className="mx-auto h-8 w-8 text-[#0A6ED1]" />
          <h3 className="mt-3 text-base font-semibold text-[#1F2937]">
            Your report will appear here
          </h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-[#6B7280]">
            Open a saved variant above, or add hierarchy levels and click{' '}
            <span className="font-semibold text-[#0A6ED1]">Save Report</span>.
          </p>
        </div>
      ) : (
      <div className="sap-alv-report overflow-hidden rounded-xl border border-[#D9D9D9] bg-white shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#D9D9D9] bg-[#EFF4F9] px-4 py-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0A6ED1] text-white">
                <FolderTree className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-[#32363A]">
                  {reportName}
                  {dirty ? (
                    <span className="ml-2 text-[10px] font-bold text-[#B45309]">· Unsaved</span>
                  ) : null}
                </h3>
                <p className="text-[11px] text-[#6B7280]">{description}</p>
              </div>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
              {crumbs.map((c, i) => {
                const pathNode = focusedPath?.[i]
                const isActive = highlightLevel === i
                const isReached = highlightLevel >= i
                return (
                  <span key={`${c}-${i}`} className="inline-flex items-center gap-1.5">
                    {i > 0 ? <span className="text-[#9CA3AF]">→</span> : null}
                    <button
                      type="button"
                      onClick={() => drillToLevel(i)}
                      title={`Show hierarchy down to ${c}`}
                      className={cn(
                        'rounded-md px-2.5 py-1.5 font-semibold transition-all cursor-pointer hover:shadow-sm',
                        isActive
                          ? 'bg-[#0A6ED1] text-white shadow-sm hover:bg-[#0854A0]'
                          : isReached
                            ? 'bg-[#0A6ED1]/15 text-[#0A6ED1] hover:bg-[#0A6ED1]/25'
                            : 'bg-white text-[#32363A] ring-1 ring-[#D1D5DB] hover:bg-[#F8FBFF] hover:text-[#0A6ED1]',
                      )}
                    >
                      {c}
                      {pathNode ? (
                        <span className="ml-1 font-medium opacity-90">
                          · {pathNode.label}
                        </span>
                      ) : null}
                    </button>
                  </span>
                )
              })}
            </div>
            {focusedPath?.length ? (
              <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-[#6B7280]">
                <span>
                  Focused path:{' '}
                  <span className="font-medium text-[#32363A]">
                    {focusedPath.map((n) => n.label).join(' → ')}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={clearFocus}
                  className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 font-medium text-[#0A6ED1] ring-1 ring-[#E5E7EB] hover:bg-[#0A6ED1]/5"
                >
                  <X className="h-3 w-3" />
                  Clear focus
                </button>
              </div>
            ) : (
              <p className="mt-2 text-[11px] text-[#6B7280]">
                Click a level pill above to drill to that level · or click a row to focus one
                branch
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={expandAll}>
              <UnfoldVertical className="h-3.5 w-3.5" />
              Expand All
            </Button>
            <Button variant="outline" size="sm" onClick={collapseAll}>
              <FoldVertical className="h-3.5 w-3.5" />
              Collapse
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => exportHierarchyToExcel(sorted, 'custom', reportName)}
            >
              <Download className="h-3.5 w-3.5" />
              Export Excel
            </Button>
          </div>
        </div>

        <div className="border-b border-[#E5E7EB] px-4 py-2.5">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <Input
              className="h-9 pl-8 text-xs"
              placeholder="Search hierarchy labels…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="max-h-[620px] overflow-auto">
          <table className="sap-alv-table w-full min-w-[980px] text-left">
            <thead>
              <tr>
                <th
                  className="sap-alv-th sticky left-0 z-[3] min-w-[280px] cursor-pointer"
                  onClick={() => onSort('label')}
                >
                  Hierarchy{sortMark('label')}
                </th>
                <th
                  className="sap-alv-th sap-alv-num cursor-pointer"
                  onClick={() => onSort('quantity')}
                >
                  Quantity (MT){sortMark('quantity')}
                </th>
                <th
                  className="sap-alv-th sap-alv-num cursor-pointer"
                  onClick={() => onSort('basicAmount')}
                >
                  Basic Amount{sortMark('basicAmount')}
                </th>
                <th
                  className="sap-alv-th sap-alv-num cursor-pointer"
                  onClick={() => onSort('netValue')}
                >
                  Net Value{sortMark('netValue')}
                </th>
                <th
                  className="sap-alv-th sap-alv-num cursor-pointer"
                  onClick={() => onSort('invoiceCount')}
                >
                  Doc Count{sortMark('invoiceCount')}
                </th>
                <th
                  className="sap-alv-th sap-alv-num cursor-pointer"
                  onClick={() => onSort('averageRate')}
                >
                  Avg Rate{sortMark('averageRate')}
                </th>
              </tr>
            </thead>
            <tbody>
              {visible.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-sm text-[#6B7280]">
                    No hierarchy rows match the current filters.
                  </td>
                </tr>
              ) : (
                visible.map(({ node, depth }, idx) => {
                  const hasChildren = node.children.length > 0
                  const isOpen = expanded.has(node.id)
                  const isFocused = focusedId === node.id
                  const onPath = focusedPath?.some((n) => n.id === node.id) ?? false
                  return (
                    <tr
                      key={node.id}
                      className={cn(
                        idx % 2 === 1 && depth === 0 ? 'sap-alv-row-alt' : undefined,
                        depth === 0 && 'font-medium',
                        isFocused && 'bg-[#E5F0FA]',
                        onPath && !isFocused && 'bg-[#F8FBFF]',
                      )}
                    >
                      <td
                        className={cn(
                          'sap-alv-td sticky left-0 z-[1]',
                          isFocused
                            ? 'bg-[#E5F0FA]'
                            : onPath
                              ? 'bg-[#F8FBFF]'
                              : depth === 0
                                ? 'bg-[#FAFBFC]'
                                : 'bg-white',
                        )}
                        style={{ paddingLeft: 12 + depth * 22 }}
                      >
                        <div className="flex items-center gap-1.5">
                          {hasChildren ? (
                            <button
                              type="button"
                              aria-expanded={isOpen}
                              onClick={(e) => {
                                e.stopPropagation()
                                toggleChevron(node)
                              }}
                              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[#E5E7EB] bg-white text-[#0A6ED1] hover:border-[#0A6ED1]/40 hover:bg-[#0A6ED1]/5"
                            >
                              {isOpen ? (
                                <ChevronDown className="h-3.5 w-3.5" />
                              ) : (
                                <ChevronRight className="h-3.5 w-3.5" />
                              )}
                            </button>
                          ) : (
                            <span className="inline-block h-6 w-6 shrink-0" />
                          )}
                          <button
                            type="button"
                            onClick={() => drillInto(node)}
                            className="min-w-0 flex-1 rounded-md px-1 py-0.5 text-left hover:bg-[#0A6ED1]/5"
                          >
                            <div
                              className={cn(
                                'truncate text-[12px]',
                                LEVEL_TONE[node.level],
                                isFocused && 'font-semibold underline decoration-[#0A6ED1]/40',
                              )}
                            >
                              {node.label}
                            </div>
                            <div className="text-[10px] font-normal text-[#9CA3AF]">
                              {LEVEL_LABELS[node.level]}
                              {hasChildren
                                ? ` · ${node.children.length} items`
                                : ' · leaf'}
                            </div>
                          </button>
                        </div>
                      </td>
                      <td className="sap-alv-td sap-alv-num tabular-nums">
                        {formatMt(node.quantity, 3)}
                      </td>
                      <td className="sap-alv-td sap-alv-num tabular-nums">
                        {formatIndianCurrency(node.basicAmount, false)}
                      </td>
                      <td className="sap-alv-td sap-alv-num tabular-nums font-medium text-[#32363A]">
                        {formatIndianCurrency(node.netValue, false)}
                      </td>
                      <td className="sap-alv-td sap-alv-num tabular-nums">
                        {node.invoiceCount.toLocaleString('en-IN')}
                      </td>
                      <td className="sap-alv-td sap-alv-num tabular-nums">
                        {formatRate(node.averageRate)}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
            <tfoot className="sap-alv-tfoot">
              <tr>
                <td className="px-3 py-2.5 text-xs font-semibold text-[#32363A]">
                  Grand Total · {sorted.length.toLocaleString('en-IN')} top-level groups
                </td>
                <td className="sap-alv-num px-3 py-2.5 text-xs font-semibold">
                  {formatMt(totals.quantity, 3)}
                </td>
                <td className="sap-alv-num px-3 py-2.5 text-xs font-semibold">
                  {formatIndianCurrency(totals.basicAmount, false)}
                </td>
                <td className="sap-alv-num px-3 py-2.5 text-xs font-semibold">
                  {formatIndianCurrency(totals.netValue, false)}
                </td>
                <td className="sap-alv-num px-3 py-2.5 text-xs font-semibold">
                  {totals.invoiceCount.toLocaleString('en-IN')}
                </td>
                <td className="sap-alv-num px-3 py-2.5 text-xs font-semibold">
                  {formatRate(totals.averageRate)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
      )}
    </div>
  )
}
