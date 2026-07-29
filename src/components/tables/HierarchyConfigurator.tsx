import { useEffect, useRef, useState, type DragEvent } from 'react'
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  GripVertical,
  Pencil,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import type { HierarchyLevel } from '@/types/hierarchy'
import { HIERARCHY_DIMENSIONS, LEVEL_LABELS } from '@/utils/hierarchy'
import {
  deleteHierarchyVariant,
  duplicateHierarchyVariant,
  loadHierarchyVariants,
  renameHierarchyVariant,
  saveHierarchyVariant,
  touchHierarchyVariant,
  type HierarchyVariant,
} from '@/utils/hierarchyVariants'

function reorder<T>(list: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) {
    return list
  }
  const next = [...list]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item!)
  return next
}

function pathPreview(levels: HierarchyLevel[]) {
  return levels.map((l) => LEVEL_LABELS[l]).join(' → ')
}

export function HierarchyConfigurator({
  levels,
  onChange,
  activeVariantId,
  onActiveVariantChange,
  dirty,
}: {
  levels: HierarchyLevel[]
  onChange: (levels: HierarchyLevel[]) => void
  activeVariantId: string | null
  onActiveVariantChange: (id: string | null) => void
  dirty: boolean
}) {
  const [variants, setVariants] = useState<HierarchyVariant[]>([])
  const [builderOpen, setBuilderOpen] = useState(true)
  const [variantName, setVariantName] = useState('')
  const [saveError, setSaveError] = useState<string | null>(null)
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [overIndex, setOverIndex] = useState<number | null>(null)
  const dragIndexRef = useRef<number | null>(null)

  const refresh = () => setVariants(loadHierarchyVariants())

  useEffect(() => {
    refresh()
  }, [])

  useEffect(() => {
    const active = variants.find((v) => v.id === activeVariantId)
    if (active && !dirty) setVariantName(active.name)
  }, [activeVariantId, variants, dirty])

  const used = new Set(levels)
  const available = HIERARCHY_DIMENSIONS.filter((d) => !used.has(d.id))
  const activeVariant = variants.find((v) => v.id === activeVariantId) ?? null

  const startNew = () => {
    onChange([])
    onActiveVariantChange(null)
    setVariantName('')
    setSaveError(null)
    setBuilderOpen(true)
  }

  const applyVariant = (variant: HierarchyVariant) => {
    onChange([...variant.levels])
    onActiveVariantChange(variant.id)
    touchHierarchyVariant(variant.id)
    refresh()
    setVariantName(variant.name)
    setSaveError(null)
    setBuilderOpen(false)
  }

  const handleSave = () => {
    try {
      setSaveError(null)
      const name =
        variantName.trim() ||
        (activeVariant?.name ?? `My Report ${variants.length + 1}`)
      const saved = saveHierarchyVariant(name, levels, activeVariantId ?? undefined)
      refresh()
      onActiveVariantChange(saved.id)
      setVariantName(saved.name)
      setBuilderOpen(false)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save')
    }
  }

  const handleDuplicate = (id: string) => {
    const saved = duplicateHierarchyVariant(id)
    refresh()
    applyVariant(saved)
  }

  const handleRename = (id: string) => {
    try {
      renameHierarchyVariant(id, renameValue)
      refresh()
      setRenamingId(null)
      if (activeVariantId === id) setVariantName(renameValue.trim())
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Rename failed')
    }
  }

  const handleDelete = (id: string) => {
    deleteHierarchyVariant(id)
    refresh()
    if (activeVariantId === id) startNew()
  }

  const remove = (index: number) => {
    onChange(levels.filter((_, i) => i !== index))
  }

  const add = (id: HierarchyLevel) => {
    onChange([...levels, id])
    setBuilderOpen(true)
  }

  const onDragStart = (index: number) => {
    dragIndexRef.current = index
    setDragIndex(index)
  }

  const onDragOver = (e: DragEvent, index: number) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    setOverIndex(index)
  }

  const onDrop = (index: number) => {
    const from = dragIndexRef.current
    if (from === null) return
    onChange(reorder(levels, from, index))
    dragIndexRef.current = null
    setDragIndex(null)
    setOverIndex(null)
  }

  const onDragEnd = () => {
    dragIndexRef.current = null
    setDragIndex(null)
    setOverIndex(null)
  }

  return (
    <div className="space-y-3">
      {/* Variant gallery */}
      <div className="overflow-hidden rounded-2xl border border-[#D9D9D9] bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] bg-gradient-to-r from-[#F8FBFF] to-white px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0A6ED1] text-white shadow-sm">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-[#1F2937]">My Hierarchy Reports</h3>
              <p className="text-[11px] text-[#6B7280]">
                Build once · save as variant · open anytime
              </p>
            </div>
          </div>
          <Button type="button" size="sm" onClick={startNew}>
            <Plus className="h-3.5 w-3.5" />
            New Report
          </Button>
        </div>

        <div className="p-4">
          {variants.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#0A6ED1]/30 bg-[#F8FBFF] px-4 py-8 text-center">
              <p className="text-sm font-semibold text-[#1F2937]">No saved reports yet</p>
              <p className="mt-1 text-xs text-[#6B7280]">
                Add hierarchy levels below, name your report, and save it as a variant.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
              {variants.map((v) => {
                const selected = activeVariantId === v.id
                return (
                  <div
                    key={v.id}
                    className={cn(
                      'group relative rounded-xl border p-3 transition-all',
                      selected
                        ? 'border-[#0A6ED1] bg-[#E5F0FA] shadow-[0_0_0_1px_#0A6ED1]'
                        : 'border-[#E5E7EB] bg-[#FAFBFC] hover:border-[#0A6ED1]/40 hover:bg-white',
                    )}
                  >
                    {renamingId === v.id ? (
                      <div className="flex gap-1.5">
                        <Input
                          className="h-8 bg-white text-xs"
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleRename(v.id)
                            if (e.key === 'Escape') setRenamingId(null)
                          }}
                          autoFocus
                        />
                        <Button
                          type="button"
                          size="sm"
                          className="h-8 px-2"
                          onClick={() => handleRename(v.id)}
                        >
                          <Check className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => applyVariant(v)}
                          className="w-full text-left"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="truncate text-sm font-semibold text-[#1F2937]">
                                {v.name}
                              </div>
                              <div className="mt-1 line-clamp-2 text-[10px] leading-relaxed text-[#6B7280]">
                                {pathPreview(v.levels)}
                              </div>
                            </div>
                            {selected ? (
                              <span className="shrink-0 rounded-md bg-[#0A6ED1] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white">
                                Open
                              </span>
                            ) : null}
                          </div>
                          <div className="mt-2 text-[10px] text-[#9CA3AF]">
                            {v.levels.length} levels
                          </div>
                        </button>
                        <div className="mt-2 flex gap-1 opacity-80 transition-opacity group-hover:opacity-100">
                          <button
                            type="button"
                            title="Rename"
                            onClick={() => {
                              setRenamingId(v.id)
                              setRenameValue(v.name)
                            }}
                            className="rounded-md border border-[#E5E7EB] bg-white p-1 text-[#6B7280] hover:text-[#0A6ED1]"
                          >
                            <Pencil className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            title="Duplicate"
                            onClick={() => handleDuplicate(v.id)}
                            className="rounded-md border border-[#E5E7EB] bg-white p-1 text-[#6B7280] hover:text-[#0A6ED1]"
                          >
                            <Copy className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            title="Delete"
                            onClick={() => handleDelete(v.id)}
                            className="rounded-md border border-[#E5E7EB] bg-white p-1 text-[#6B7280] hover:border-[#D32F2F]/40 hover:text-[#D32F2F]"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Builder */}
      <div className="overflow-hidden rounded-2xl border border-[#D9D9D9] bg-white shadow-sm">
        <button
          type="button"
          onClick={() => setBuilderOpen((o) => !o)}
          className="flex w-full items-center justify-between gap-3 border-b border-[#E5E7EB] bg-[#FAFBFC] px-4 py-3 text-left"
        >
          <div>
            <div className="text-sm font-semibold text-[#1F2937]">
              {activeVariant ? `Edit · ${activeVariant.name}` : 'Build Hierarchy'}
              {dirty ? (
                <span className="ml-2 rounded-md bg-[#F5A623]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#B45309]">
                  Unsaved
                </span>
              ) : null}
            </div>
            <div className="mt-0.5 text-[11px] text-[#6B7280]">
              {levels.length
                ? pathPreview(levels)
                : 'Pick levels, drag to order, then save as a named report'}
            </div>
          </div>
          {builderOpen ? (
            <ChevronUp className="h-4 w-4 text-[#6B7280]" />
          ) : (
            <ChevronDown className="h-4 w-4 text-[#6B7280]" />
          )}
        </button>

        {builderOpen ? (
          <div className="space-y-4 p-4">
            <div className="flex flex-wrap items-end gap-2">
              <div className="min-w-[220px] flex-1">
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-[#6B7280]">
                  Report name
                </label>
                <Input
                  className="h-10 bg-white"
                  placeholder="e.g. Agent → Customer → Material"
                  value={variantName}
                  onChange={(e) => setVariantName(e.target.value)}
                />
              </div>
              <Button
                type="button"
                onClick={handleSave}
                disabled={!levels.length}
                title={!levels.length ? 'Add at least one level' : 'Save report variant'}
              >
                <Save className="h-3.5 w-3.5" />
                {activeVariantId ? 'Update Report' : 'Save Report'}
              </Button>
            </div>
            {saveError ? (
              <p className="text-[11px] font-medium text-[#D32F2F]">{saveError}</p>
            ) : null}

            <div>
              <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-[#9CA3AF]">
                Hierarchy levels · drag to reorder
              </div>
              {levels.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#D1D5DB] bg-[#F9FAFB] px-3 py-6 text-center text-xs text-[#6B7280]">
                  No levels yet — add from the chips below
                </div>
              ) : (
                <div className="space-y-1.5">
                  {levels.map((level, index) => (
                    <div
                      key={`${level}-${index}`}
                      draggable
                      onDragStart={() => onDragStart(index)}
                      onDragOver={(e) => onDragOver(e, index)}
                      onDrop={() => onDrop(index)}
                      onDragEnd={onDragEnd}
                      className={cn(
                        'flex cursor-grab items-center gap-2 rounded-xl border bg-[#FAFBFC] px-2.5 py-2 active:cursor-grabbing',
                        dragIndex === index && 'opacity-40',
                        overIndex === index && dragIndex !== index
                          ? 'border-[#0A6ED1] bg-[#E5F0FA]'
                          : 'border-[#E5E7EB]',
                      )}
                    >
                      <GripVertical className="h-4 w-4 shrink-0 text-[#9CA3AF]" />
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#0A6ED1] text-[10px] font-bold text-white">
                        {index + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-[#1F2937]">
                          {LEVEL_LABELS[level]}
                        </div>
                        <div className="text-[10px] text-[#9CA3AF]">
                          {index === 0
                            ? 'Top level'
                            : `Under ${LEVEL_LABELS[levels[index - 1]!]}`}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => remove(index)}
                        className="rounded-lg border border-[#E5E7EB] bg-white p-1.5 text-[#6B7280] hover:border-[#D32F2F]/40 hover:text-[#D32F2F]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {available.length > 0 ? (
              <div>
                <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-[#9CA3AF]">
                  Add level
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {available.map((dim) => (
                    <button
                      key={dim.id}
                      type="button"
                      onClick={() => add(dim.id)}
                      className="inline-flex items-center gap-1 rounded-full border border-[#D1D5DB] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#32363A] transition hover:border-[#0A6ED1] hover:bg-[#F8FBFF] hover:text-[#0A6ED1]"
                    >
                      <Plus className="h-3 w-3" />
                      {dim.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  )
}
