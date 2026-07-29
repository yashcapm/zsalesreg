import type { HierarchyLevel } from '@/types/hierarchy'

export interface HierarchyVariant {
  id: string
  name: string
  levels: HierarchyLevel[]
  createdAt: string
  updatedAt: string
  lastOpenedAt?: string
}

const STORAGE_KEY = 'salesreg.hierarchy.variants.v1'
const LAST_ID_KEY = 'salesreg.hierarchy.lastVariantId'

function readRaw(): HierarchyVariant[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as HierarchyVariant[]
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (v) =>
        v &&
        typeof v.id === 'string' &&
        typeof v.name === 'string' &&
        Array.isArray(v.levels) &&
        v.levels.length > 0,
    )
  } catch {
    return []
  }
}

function writeRaw(variants: HierarchyVariant[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(variants))
}

export function loadHierarchyVariants(): HierarchyVariant[] {
  return readRaw().sort((a, b) => {
    const ta = new Date(a.lastOpenedAt ?? a.updatedAt).getTime()
    const tb = new Date(b.lastOpenedAt ?? b.updatedAt).getTime()
    return tb - ta
  })
}

export function getLastVariantId(): string | null {
  return localStorage.getItem(LAST_ID_KEY)
}

export function setLastVariantId(id: string | null) {
  if (id) localStorage.setItem(LAST_ID_KEY, id)
  else localStorage.removeItem(LAST_ID_KEY)
}

export function touchHierarchyVariant(id: string): void {
  const list = readRaw()
  const idx = list.findIndex((v) => v.id === id)
  if (idx < 0) return
  list[idx] = { ...list[idx]!, lastOpenedAt: new Date().toISOString() }
  writeRaw(list)
  setLastVariantId(id)
}

export function saveHierarchyVariant(
  name: string,
  levels: HierarchyLevel[],
  existingId?: string,
): HierarchyVariant {
  const trimmed = name.trim()
  if (!trimmed) throw new Error('Variant name is required')
  if (!levels.length) throw new Error('Add at least one hierarchy level')

  const now = new Date().toISOString()
  const list = readRaw()
  const duplicate = list.find(
    (v) => v.name.toLowerCase() === trimmed.toLowerCase() && v.id !== existingId,
  )
  if (duplicate) throw new Error('A report with this name already exists')

  let saved: HierarchyVariant
  if (existingId) {
    const idx = list.findIndex((v) => v.id === existingId)
    if (idx >= 0) {
      saved = {
        ...list[idx]!,
        name: trimmed,
        levels: [...levels],
        updatedAt: now,
        lastOpenedAt: now,
      }
      list[idx] = saved
    } else {
      saved = {
        id: existingId,
        name: trimmed,
        levels: [...levels],
        createdAt: now,
        updatedAt: now,
        lastOpenedAt: now,
      }
      list.unshift(saved)
    }
  } else {
    saved = {
      id: `var_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      name: trimmed,
      levels: [...levels],
      createdAt: now,
      updatedAt: now,
      lastOpenedAt: now,
    }
    list.unshift(saved)
  }

  writeRaw(list)
  setLastVariantId(saved.id)
  return saved
}

export function renameHierarchyVariant(id: string, name: string): HierarchyVariant {
  const trimmed = name.trim()
  if (!trimmed) throw new Error('Name is required')
  const list = readRaw()
  const duplicate = list.find(
    (v) => v.name.toLowerCase() === trimmed.toLowerCase() && v.id !== id,
  )
  if (duplicate) throw new Error('A report with this name already exists')
  const idx = list.findIndex((v) => v.id === id)
  if (idx < 0) throw new Error('Variant not found')
  const saved: HierarchyVariant = {
    ...list[idx]!,
    name: trimmed,
    updatedAt: new Date().toISOString(),
  }
  list[idx] = saved
  writeRaw(list)
  return saved
}

export function duplicateHierarchyVariant(id: string): HierarchyVariant {
  const source = readRaw().find((v) => v.id === id)
  if (!source) throw new Error('Variant not found')
  const base = `${source.name} (Copy)`
  let name = base
  let n = 2
  const names = new Set(readRaw().map((v) => v.name.toLowerCase()))
  while (names.has(name.toLowerCase())) {
    name = `${source.name} (Copy ${n})`
    n += 1
  }
  return saveHierarchyVariant(name, source.levels)
}

export function deleteHierarchyVariant(id: string): void {
  writeRaw(readRaw().filter((v) => v.id !== id))
  if (getLastVariantId() === id) setLastVariantId(null)
}

export function getHierarchyVariant(id: string): HierarchyVariant | null {
  return readRaw().find((v) => v.id === id) ?? null
}
