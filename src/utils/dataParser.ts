import { COLUMN_ALIASES, KG_PER_MT } from '@/constants'
import type { SalesRecord } from '@/types/sales'
import {
  cleanString,
  extractDenier,
  extractMaterialType,
  parseDate,
  parseNumber,
  safeDivide,
} from '@/utils/formatters'

type RawRow = Record<string, unknown>

function normalizeHeader(header: string): string {
  return header.replace(/\s+/g, ' ').trim().toLowerCase()
}

function buildHeaderMap(sample: RawRow): Map<string, string> {
  const map = new Map<string, string>()
  for (const key of Object.keys(sample)) {
    map.set(normalizeHeader(key), key)
  }
  return map
}

function pickField(row: RawRow, headerMap: Map<string, string>, canonical: string): unknown {
  const aliases = COLUMN_ALIASES[canonical] ?? [canonical]
  for (const alias of aliases) {
    const original = headerMap.get(normalizeHeader(alias))
    if (original && row[original] !== undefined && row[original] !== null && row[original] !== '') {
      return row[original]
    }
  }
  return undefined
}

/** Convert Excel quantity to Metric Tons. Source UoM is typically KG. */
function toMetricTons(qty: number, uom: string): number {
  const unit = uom.toUpperCase()
  if (unit.includes('MT') || unit.includes('TO')) return qty
  return qty / KG_PER_MT
}

function buildRecord(row: RawRow, headerMap: Map<string, string>, index: number): SalesRecord {
  const billingDate = parseDate(pickField(row, headerMap, 'billingDate'))
  const materialText = cleanString(pickField(row, headerMap, 'materialText'))
  const materialGroupDescription = cleanString(
    pickField(row, headerMap, 'materialGroupDescription'),
  )
  const materialGroup = cleanString(pickField(row, headerMap, 'materialGroup'))
  const division = cleanString(pickField(row, headerMap, 'division'))
  const material = cleanString(pickField(row, headerMap, 'material'))
  const uom = cleanString(pickField(row, headerMap, 'uom')) || 'KG'
  const quantityRaw = parseNumber(pickField(row, headerMap, 'quantity'))
  const quantity = toMetricTons(quantityRaw, uom)
  const basicAmount = parseNumber(pickField(row, headerMap, 'basicAmount'))
  const netValue = parseNumber(pickField(row, headerMap, 'netValue'))
  const billingDocument = cleanString(pickField(row, headerMap, 'billingDocument'))
  const distributionChannel =
    cleanString(pickField(row, headerMap, 'distributionChannel')) || 'Unknown'

  const denier = extractDenier(materialText, material, materialGroupDescription)
  const materialType = extractMaterialType(
    materialGroupDescription,
    materialGroup,
    division,
    materialText,
  )

  const yearRaw = parseNumber(pickField(row, headerMap, 'year'))
  const monthRaw = parseNumber(pickField(row, headerMap, 'month'))
  const net = netValue || basicAmount

  return {
    id: `${billingDocument || 'INV'}-${index}`,
    billingDate,
    billingDocument,
    soldToPartyCode: cleanString(pickField(row, headerMap, 'soldToPartyCode')),
    soldToParty: cleanString(pickField(row, headerMap, 'soldToParty')),
    materialGroupDescription: materialGroupDescription || materialGroup || 'Unknown',
    materialGroup: materialGroup || materialGroupDescription || 'Unknown',
    material,
    materialText,
    quantity,
    basicAmount,
    netValue: net,
    salesOffice: cleanString(pickField(row, headerMap, 'salesOffice')) || 'Unknown',
    salesExecutive: cleanString(pickField(row, headerMap, 'salesExecutive')) || 'Unknown',
    salesExecutiveCode: cleanString(pickField(row, headerMap, 'salesExecutiveCode')),
    customerCity: cleanString(pickField(row, headerMap, 'customerCity')),
    region: cleanString(pickField(row, headerMap, 'region')),
    plant: cleanString(pickField(row, headerMap, 'plant')),
    plantName: cleanString(pickField(row, headerMap, 'plantName')),
    division: division || materialType,
    distributionChannel,
    denier,
    materialType,
    ratePerKg: safeDivide(net, quantity),
    uom: 'MT',
    year: yearRaw || (billingDate ? billingDate.getFullYear() : null),
    month: monthRaw || (billingDate ? billingDate.getMonth() + 1 : null),
    groupAgentCode: cleanString(pickField(row, headerMap, 'groupAgentCode')),
    groupAgentName:
      cleanString(pickField(row, headerMap, 'groupAgentName')) || 'Unknown',
    agentCode: cleanString(pickField(row, headerMap, 'agentCode')),
    agentName: cleanString(pickField(row, headerMap, 'agentName')) || 'Unknown',
    agentControllingOffice:
      cleanString(pickField(row, headerMap, 'agentControllingOffice')) || 'Unknown',
    grade: cleanString(pickField(row, headerMap, 'grade')) || 'Unknown',
  }
}

export function normalizeSalesRows(
  rows: RawRow[],
  onProgress?: (percent: number, processed: number) => void,
): SalesRecord[] {
  if (!rows.length) return []

  const headerMap = buildHeaderMap(rows[0]!)
  const records: SalesRecord[] = []
  const total = rows.length
  const reportEvery = Math.max(1, Math.floor(total / 50))

  for (let i = 0; i < total; i++) {
    const row = rows[i]!
    const hasContent = Object.values(row).some(
      (v) => v !== null && v !== undefined && String(v).trim() !== '',
    )
    if (!hasContent) continue

    records.push(buildRecord(row, headerMap, i))

    if (onProgress && (i % reportEvery === 0 || i === total - 1)) {
      onProgress(Math.round(((i + 1) / total) * 100), i + 1)
    }
  }

  return records
}

export function mapODataEntity(entity: RawRow, index: number): SalesRecord {
  const headerMap = buildHeaderMap(entity)
  return buildRecord(entity, headerMap, index)
}
