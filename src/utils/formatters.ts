import dayjs from 'dayjs'
import customParseFormat from 'dayjs/plugin/customParseFormat'
import { DENIER_PATTERN, MATERIAL_TYPES } from '@/constants'

dayjs.extend(customParseFormat)

const DATE_FORMATS = [
  'M/D/YY',
  'M/D/YYYY',
  'D/M/YY',
  'D/M/YYYY',
  'YYYY-MM-DD',
  'DD.MM.YYYY',
  'DD-MM-YYYY',
  'MM-DD-YYYY',
]

/** Parse Excel/SAP numeric strings like "1,336,052.00" safely. */
export function parseNumber(value: unknown): number {
  if (value === null || value === undefined || value === '') return 0
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0
  if (typeof value === 'boolean') return value ? 1 : 0
  if (value instanceof Date) return value.getTime()

  const cleaned = String(value)
    .replace(/[^\d.-]/g, '')
    .trim()

  if (!cleaned || cleaned === '-' || cleaned === '.') return 0
  const num = Number(cleaned)
  return Number.isFinite(num) ? num : 0
}

export function parseDate(value: unknown): Date | null {
  if (value === null || value === undefined || value === '') return null
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value

  if (typeof value === 'number') {
    // Excel serial date
    const excelEpoch = new Date(Date.UTC(1899, 11, 30))
    const date = new Date(excelEpoch.getTime() + value * 86400000)
    return Number.isNaN(date.getTime()) ? null : date
  }

  const raw = String(value).trim()
  for (const format of DATE_FORMATS) {
    const parsed = dayjs(raw, format, true)
    if (parsed.isValid()) return parsed.toDate()
  }

  const fallback = dayjs(raw)
  return fallback.isValid() ? fallback.toDate() : null
}

export function cleanString(value: unknown): string {
  if (value === null || value === undefined) return ''
  return String(value).replace(/\s+/g, ' ').trim()
}

/**
 * Extract denier from material text / description.
 * Supports: 50D, 75D, 100D, or patterns like 100/048/SUPER BRT
 */
export function extractDenier(...sources: Array<string | undefined | null>): string {
  for (const source of sources) {
    if (!source) continue
    const match = source.match(DENIER_PATTERN)
    if (match) {
      const value = match[1] ?? match[2]
      if (value) return `${value}D`
    }
  }
  return 'Unknown'
}

export function extractMaterialType(
  ...sources: Array<string | undefined | null>
): string {
  const joined = sources.filter(Boolean).join(' ').toUpperCase()
  for (const type of MATERIAL_TYPES) {
    if (type === 'Others') continue
    if (joined.includes(type)) return type
  }
  return 'Others'
}

export function formatKg(value: number, digits = 2): string {
  // Legacy alias — all quantities are MT
  return formatMt(value, digits)
}

/** Format quantity in Metric Tons. */
export function formatMt(value: number, digits = 2): string {
  return `${value.toLocaleString('en-IN', {
    maximumFractionDigits: digits,
    minimumFractionDigits: 0,
  })} MT`
}

/** Indian currency display with Crores / Lakhs preference for executives. */
export function formatIndianCurrency(value: number, compact = true): string {
  const abs = Math.abs(value)
  const sign = value < 0 ? '-' : ''

  if (compact) {
    if (abs >= 1_00_00_000) {
      return `${sign}₹${(abs / 1_00_00_000).toLocaleString('en-IN', {
        maximumFractionDigits: 2,
        minimumFractionDigits: 2,
      })} Cr`
    }
    if (abs >= 1_00_000) {
      return `${sign}₹${(abs / 1_00_000).toLocaleString('en-IN', {
        maximumFractionDigits: 2,
        minimumFractionDigits: 2,
      })} L`
    }
  }

  return `${sign}₹${abs.toLocaleString('en-IN', {
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  })}`
}

export function formatRate(value: number): string {
  if (!Number.isFinite(value) || value === 0) return '₹0.00/MT'
  return `₹${value.toLocaleString('en-IN', {
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  })}/MT`
}

export function formatPercent(value: number, digits = 1): string {
  return `${value.toLocaleString('en-IN', {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  })}%`
}

export function formatInteger(value: number): string {
  return value.toLocaleString('en-IN', { maximumFractionDigits: 0 })
}

export function toISODate(date: Date | null): string | null {
  if (!date) return null
  return dayjs(date).format('YYYY-MM-DD')
}

export function monthKey(date: Date): string {
  return dayjs(date).format('YYYY-MM')
}

export function monthLabel(date: Date): string {
  return dayjs(date).format('MMM YYYY')
}

export function safeDivide(numerator: number, denominator: number): number {
  if (!denominator || !Number.isFinite(denominator)) return 0
  const result = numerator / denominator
  return Number.isFinite(result) ? result : 0
}

export function uniqueSorted(values: Iterable<string>): string[] {
  return Array.from(new Set(Array.from(values).filter(Boolean))).sort((a, b) =>
    a.localeCompare(b, undefined, { sensitivity: 'base' }),
  )
}

export function debounce<T extends (...args: never[]) => void>(fn: T, wait: number) {
  let timer: ReturnType<typeof setTimeout> | undefined
  return (...args: Parameters<T>) => {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => fn(...args), wait)
  }
}
