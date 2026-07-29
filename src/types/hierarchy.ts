/** Aggregated metrics shown at every hierarchy level. */
export interface HierarchyMetrics {
  quantity: number
  basicAmount: number
  netValue: number
  invoiceCount: number
  customerCount: number
  averageRate: number
}

/** All dimensions the user can place in a custom hierarchy. */
export type HierarchyLevel =
  | 'groupAgent'
  | 'agent'
  | 'agentControllingOffice'
  | 'soldToParty'
  | 'division'
  | 'salesOffice'
  | 'salesExecutive'
  | 'materialGroup'
  | 'material'
  | 'grade'
  | 'denier'
  | 'plant'
  | 'distributionChannel'
  | 'region'

export interface HierarchyNode extends HierarchyMetrics {
  id: string
  level: HierarchyLevel
  label: string
  path: string[]
  children: HierarchyNode[]
}

export type HierarchyReportMode = 'division' | 'salesOffice' | 'groupAgent' | 'custom'

export interface HierarchyDimensionMeta {
  id: HierarchyLevel
  label: string
  description: string
}
