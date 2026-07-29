import type { SalesRecord } from '@/types/sales'
import type {
  HierarchyDimensionMeta,
  HierarchyLevel,
  HierarchyMetrics,
  HierarchyNode,
  HierarchyReportMode,
} from '@/types/hierarchy'
import { safeDivide } from '@/utils/formatters'

interface AccBucket {
  quantity: number
  basicAmount: number
  netValue: number
  invoices: Set<string>
  customers: Set<string>
  children: Map<string, AccBucket>
  label: string
}

function createBucket(label: string): AccBucket {
  return {
    quantity: 0,
    basicAmount: 0,
    netValue: 0,
    invoices: new Set(),
    customers: new Set(),
    children: new Map(),
    label,
  }
}

function addRow(bucket: AccBucket, row: SalesRecord) {
  bucket.quantity += row.quantity
  bucket.basicAmount += row.basicAmount
  bucket.netValue += row.netValue
  if (row.billingDocument) bucket.invoices.add(row.billingDocument)
  if (row.soldToParty) bucket.customers.add(row.soldToParty)
}

function toMetrics(bucket: AccBucket): HierarchyMetrics {
  return {
    quantity: bucket.quantity,
    basicAmount: bucket.basicAmount,
    netValue: bucket.netValue,
    invoiceCount: bucket.invoices.size,
    customerCount: bucket.customers.size,
    averageRate: safeDivide(bucket.netValue, bucket.quantity),
  }
}

function sortNodes(nodes: HierarchyNode[]): HierarchyNode[] {
  return nodes.sort((a, b) => b.netValue - a.netValue)
}

function materialGroupKey(row: SalesRecord): string {
  return row.materialGroupDescription || row.materialGroup || row.materialType || 'Unknown'
}

function materialKey(row: SalesRecord): string {
  return row.materialText || row.material || 'Unknown'
}

/** Metadata for every selectable hierarchy dimension. */
export const HIERARCHY_DIMENSIONS: HierarchyDimensionMeta[] = [
  { id: 'groupAgent', label: 'Group Agent', description: 'Group Agent Name' },
  { id: 'agent', label: 'Agent', description: 'Agent Name' },
  {
    id: 'agentControllingOffice',
    label: 'Agent Controlling Office',
    description: 'Agent city / controlling office',
  },
  { id: 'soldToParty', label: 'Sold-to Party', description: 'Customer' },
  { id: 'division', label: 'Division', description: 'Product division' },
  { id: 'salesOffice', label: 'Sales Office', description: 'Sales office' },
  { id: 'salesExecutive', label: 'Sales Executive', description: 'Sales executive' },
  { id: 'materialGroup', label: 'Material Group', description: 'Material group' },
  { id: 'material', label: 'Material', description: 'Material / material text' },
  { id: 'grade', label: 'Grade', description: 'Product grade' },
  { id: 'denier', label: 'Denier', description: 'Denier' },
  { id: 'plant', label: 'Plant', description: 'Plant' },
  {
    id: 'distributionChannel',
    label: 'Distribution Channel',
    description: 'Distribution channel',
  },
  { id: 'region', label: 'Region', description: 'Sales district / region' },
]

export const LEVEL_LABELS: Record<HierarchyLevel, string> = Object.fromEntries(
  HIERARCHY_DIMENSIONS.map((d) => [d.id, d.label]),
) as Record<HierarchyLevel, string>

export const HIERARCHY_PRESETS: Record<
  Exclude<HierarchyReportMode, 'custom'>,
  HierarchyLevel[]
> = {
  division: ['division', 'materialGroup', 'material'],
  salesOffice: ['salesOffice', 'salesExecutive', 'materialGroup', 'material'],
  groupAgent: [
    'groupAgent',
    'agent',
    'agentControllingOffice',
    'soldToParty',
    'materialGroup',
    'material',
    'grade',
  ],
}

export const HIERARCHY_PRESET_LABELS: Record<
  Exclude<HierarchyReportMode, 'custom'>,
  string
> = {
  division: 'Division-wise',
  salesOffice: 'Sales Office-wise',
  groupAgent: 'Group Agent-wise',
}

export function getDimensionValue(row: SalesRecord, level: HierarchyLevel): string {
  switch (level) {
    case 'groupAgent':
      return row.groupAgentName || 'Unknown'
    case 'agent':
      return row.agentName || 'Unknown'
    case 'agentControllingOffice':
      return row.agentControllingOffice || 'Unknown'
    case 'soldToParty':
      return row.soldToParty || 'Unknown'
    case 'division':
      return row.division || 'Unknown'
    case 'salesOffice':
      return row.salesOffice || 'Unknown'
    case 'salesExecutive':
      return row.salesExecutive || 'Unknown'
    case 'materialGroup':
      return materialGroupKey(row)
    case 'material':
      return materialKey(row)
    case 'grade':
      return row.grade || 'Unknown'
    case 'denier':
      return row.denier || 'Unknown'
    case 'plant':
      return row.plant || 'Unknown'
    case 'distributionChannel':
      return row.distributionChannel || 'Unknown'
    case 'region':
      return row.region || 'Unknown'
    default:
      return 'Unknown'
  }
}

/**
 * Build a hierarchy tree from an ordered list of dimensions.
 * Example levels: ['division', 'materialGroup', 'material']
 */
export function buildDynamicHierarchy(
  records: SalesRecord[],
  levels: HierarchyLevel[],
): HierarchyNode[] {
  if (!levels.length) return []

  const root = new Map<string, AccBucket>()

  for (const row of records) {
    let map = root
    for (const level of levels) {
      const label = getDimensionValue(row, level) || 'Unknown'
      let bucket = map.get(label)
      if (!bucket) {
        bucket = createBucket(label)
        map.set(label, bucket)
      }
      addRow(bucket, row)
      map = bucket.children
    }
  }

  const toNodes = (
    map: Map<string, AccBucket>,
    depth: number,
    pathPrefix: string[],
    idPrefix: string,
  ): HierarchyNode[] => {
    const level = levels[depth]!
    return sortNodes(
      Array.from(map.entries()).map(([key, bucket]) => {
        const path = [...pathPrefix, key]
        const id = `${idPrefix}/${level}=${encodeURIComponent(key)}`
        const isLeaf = depth >= levels.length - 1
        return {
          id,
          level,
          label: bucket.label,
          path,
          ...toMetrics(bucket),
          children: isLeaf ? [] : toNodes(bucket.children, depth + 1, path, id),
        }
      }),
    )
  }

  return toNodes(root, 0, [], 'h')
}

export function buildHierarchy(
  records: SalesRecord[],
  mode: HierarchyReportMode,
  customLevels?: HierarchyLevel[],
): HierarchyNode[] {
  if (mode === 'custom' && customLevels?.length) {
    return buildDynamicHierarchy(records, customLevels)
  }
  if (mode === 'custom') {
    return buildDynamicHierarchy(records, HIERARCHY_PRESETS.division)
  }
  return buildDynamicHierarchy(records, HIERARCHY_PRESETS[mode])
}

export function flattenVisibleNodes(
  nodes: HierarchyNode[],
  expanded: Set<string>,
  depth = 0,
): { node: HierarchyNode; depth: number }[] {
  const result: { node: HierarchyNode; depth: number }[] = []
  for (const node of nodes) {
    result.push({ node, depth })
    if (node.children.length && expanded.has(node.id)) {
      result.push(...flattenVisibleNodes(node.children, expanded, depth + 1))
    }
  }
  return result
}

/** Ancestor chain (root → … → target), or null if not found. */
export function findNodePath(
  nodes: HierarchyNode[],
  targetId: string,
): HierarchyNode[] | null {
  for (const node of nodes) {
    if (node.id === targetId) return [node]
    const childPath = findNodePath(node.children, targetId)
    if (childPath) return [node, ...childPath]
  }
  return null
}

/** Expand only the selected branch path. */
export function expandPathToNode(
  nodes: HierarchyNode[],
  targetId: string,
): Set<string> {
  const path = findNodePath(nodes, targetId)
  if (!path?.length) return new Set()

  const ids = new Set<string>()
  for (let i = 0; i < path.length; i++) {
    const node = path[i]!
    const isTarget = i === path.length - 1
    if (!isTarget || node.children.length > 0) {
      ids.add(node.id)
    }
  }
  return ids
}

/**
 * Expand the tree so rows at `targetLevel` (0-based) become visible.
 */
export function expandToLevel(nodes: HierarchyNode[], targetLevel: number): Set<string> {
  const ids = new Set<string>()
  if (targetLevel <= 0) return ids

  const walk = (list: HierarchyNode[], depth: number) => {
    for (const node of list) {
      if (depth < targetLevel && node.children.length > 0) {
        ids.add(node.id)
        walk(node.children, depth + 1)
      }
    }
  }
  walk(nodes, 0)
  return ids
}

export function filterHierarchyTree(
  nodes: HierarchyNode[],
  query: string,
): HierarchyNode[] {
  const needle = query.trim().toLowerCase()
  if (!needle) return nodes

  const filterNode = (node: HierarchyNode): HierarchyNode | null => {
    const children = node.children
      .map(filterNode)
      .filter((c): c is HierarchyNode => c !== null)
    const selfMatch = node.label.toLowerCase().includes(needle)
    if (selfMatch || children.length) {
      return { ...node, children: selfMatch ? node.children : children }
    }
    return null
  }

  return nodes.map(filterNode).filter((n): n is HierarchyNode => n !== null)
}

export function aggregateRootTotals(nodes: HierarchyNode[]): HierarchyMetrics {
  let quantity = 0
  let basicAmount = 0
  let netValue = 0
  let invoiceCount = 0
  let customerCount = 0

  for (const n of nodes) {
    quantity += n.quantity
    basicAmount += n.basicAmount
    netValue += n.netValue
    invoiceCount += n.invoiceCount
    customerCount += n.customerCount
  }

  return {
    quantity,
    basicAmount,
    netValue,
    invoiceCount,
    customerCount,
    averageRate: safeDivide(netValue, quantity),
  }
}

export function levelsToBreadcrumb(levels: HierarchyLevel[]): string[] {
  return levels.map((l) => LEVEL_LABELS[l] ?? l)
}

/** @deprecated use levelsToBreadcrumb with presets */
export const HIERARCHY_BREADCRUMB: Record<
  Exclude<HierarchyReportMode, 'custom'>,
  string[]
> = {
  division: levelsToBreadcrumb(HIERARCHY_PRESETS.division),
  salesOffice: levelsToBreadcrumb(HIERARCHY_PRESETS.salesOffice),
  groupAgent: levelsToBreadcrumb(HIERARCHY_PRESETS.groupAgent),
}
