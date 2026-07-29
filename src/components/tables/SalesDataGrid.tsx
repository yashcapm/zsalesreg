import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type ColumnFiltersState,
  type SortingState,
  type VisibilityState,
} from '@tanstack/react-table'
import { useVirtualizer } from '@tanstack/react-virtual'
import { Download, Eye, EyeOff } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { DEFAULT_PAGE_SIZE, VIRTUAL_ROW_HEIGHT } from '@/constants'
import type { SalesRecord } from '@/types/sales'
import { exportToCsv, exportToExcel } from '@/utils/export'
import {
  formatIndianCurrency,
  formatMt,
  formatRate,
} from '@/utils/formatters'

const reportColumns: ColumnDef<SalesRecord>[] = [
  {
    accessorKey: 'billingDate',
    header: 'Billing Date',
    cell: ({ getValue }) => {
      const v = getValue() as Date | null
      return v ? v.toLocaleDateString('en-IN') : '—'
    },
    size: 108,
  },
  { accessorKey: 'billingDocument', header: 'Billing Document', size: 128 },
  { accessorKey: 'soldToParty', header: 'Customer', size: 200 },
  { accessorKey: 'materialText', header: 'Material', size: 160 },
  { accessorKey: 'materialGroupDescription', header: 'Material Group', size: 110 },
  { accessorKey: 'salesOffice', header: 'Sales Office', size: 130 },
  { accessorKey: 'salesExecutive', header: 'Sales Executive', size: 130 },
  {
    accessorKey: 'quantity',
    header: 'Quantity (MT)',
    cell: ({ getValue }) => formatMt(Number(getValue() ?? 0), 3),
    size: 110,
    meta: { align: 'right' },
  },
  {
    accessorKey: 'basicAmount',
    header: 'Basic Amount',
    cell: ({ getValue }) => formatIndianCurrency(Number(getValue() ?? 0), false),
    size: 120,
    meta: { align: 'right' },
  },
  {
    accessorKey: 'netValue',
    header: 'Net Value',
    cell: ({ getValue }) => formatIndianCurrency(Number(getValue() ?? 0), false),
    size: 120,
    meta: { align: 'right' },
  },
  { accessorKey: 'division', header: 'Division', size: 80 },
]

const baseColumns: ColumnDef<SalesRecord>[] = [
  ...reportColumns.slice(0, 2),
  { accessorKey: 'soldToParty', header: 'Sold-to Party', size: 200 },
  { accessorKey: 'materialGroupDescription', header: 'Material Group', size: 120 },
  { accessorKey: 'materialText', header: 'Material Text', size: 160 },
  { accessorKey: 'denier', header: 'Denier', size: 80 },
  { accessorKey: 'materialType', header: 'Type', size: 80 },
  {
    accessorKey: 'quantity',
    header: 'Quantity (MT)',
    cell: ({ getValue }) => formatMt(Number(getValue() ?? 0), 3),
    size: 120,
    meta: { align: 'right' },
  },
  {
    accessorKey: 'basicAmount',
    header: 'Basic Amount',
    cell: ({ getValue }) => formatIndianCurrency(Number(getValue() ?? 0), false),
    size: 130,
    meta: { align: 'right' },
  },
  {
    accessorKey: 'netValue',
    header: 'Net Value',
    cell: ({ getValue }) => formatIndianCurrency(Number(getValue() ?? 0), false),
    size: 130,
    meta: { align: 'right' },
  },
  {
    accessorKey: 'ratePerKg',
    header: 'Rate/MT',
    cell: ({ getValue }) => formatRate(Number(getValue() ?? 0)),
    size: 110,
    meta: { align: 'right' },
  },
  { accessorKey: 'distributionChannel', header: 'Dist. Channel', size: 130 },
  { accessorKey: 'salesOffice', header: 'Sales Office', size: 150 },
  { accessorKey: 'salesExecutive', header: 'Sales Executive', size: 140 },
  { accessorKey: 'customerCity', header: 'City', size: 120 },
  { accessorKey: 'region', header: 'Region', size: 110 },
  { accessorKey: 'plant', header: 'Plant', size: 80 },
  { accessorKey: 'division', header: 'Division', size: 90 },
]

function ReportTotals({ records }: { records: SalesRecord[] }) {
  const totals = useMemo(
    () =>
      records.reduce(
        (acc, r) => ({
          quantity: acc.quantity + r.quantity,
          basicAmount: acc.basicAmount + r.basicAmount,
          netValue: acc.netValue + r.netValue,
        }),
        { quantity: 0, basicAmount: 0, netValue: 0 },
      ),
    [records],
  )

  return (
    <tfoot className="sap-alv-tfoot">
      <tr>
        <td colSpan={7} className="px-3 py-2.5 text-right text-xs font-semibold text-[#32363A]">
          Total ({records.length.toLocaleString('en-IN')} rows)
        </td>
        <td className="sap-alv-num px-3 py-2.5 text-xs font-semibold text-[#32363A]">
          {formatMt(totals.quantity, 3)}
        </td>
        <td className="sap-alv-num px-3 py-2.5 text-xs font-semibold text-[#32363A]">
          {formatIndianCurrency(totals.basicAmount, false)}
        </td>
        <td className="sap-alv-num px-3 py-2.5 text-xs font-semibold text-[#32363A]">
          {formatIndianCurrency(totals.netValue, false)}
        </td>
        <td />
      </tr>
    </tfoot>
  )
}

export function SalesDataGrid({
  records,
  variant = 'default',
}: {
  records: SalesRecord[]
  variant?: 'default' | 'report'
}) {
  const isReport = variant === 'report'
  const columns = isReport ? reportColumns : baseColumns
  const [sorting, setSorting] = useState<SortingState>([])
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({})
  const [globalFilter, setGlobalFilter] = useState('')
  const [useVirtual, setUseVirtual] = useState(!isReport && records.length > 5000)
  const parentRef = useRef<HTMLDivElement>(null)

  const data = useMemo(() => records, [records])

  const table = useReactTable({
    data,
    columns,
    state: { sorting, columnFilters, columnVisibility, globalFilter },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    ...(useVirtual ? {} : { getPaginationRowModel: getPaginationRowModel() }),
    initialState: { pagination: { pageSize: DEFAULT_PAGE_SIZE } },
  })

  const rows = table.getRowModel().rows

  const virtualizer = useVirtualizer({
    count: useVirtual ? rows.length : 0,
    getScrollElement: () => parentRef.current,
    estimateSize: () => VIRTUAL_ROW_HEIGHT,
    overscan: 12,
  })

  const tableBody = useVirtual ? (
    <tbody style={{ height: `${virtualizer.getTotalSize()}px`, position: 'relative' }}>
      {virtualizer.getVirtualItems().map((virtualRow) => {
        const row = rows[virtualRow.index]!
        return (
          <tr
            key={row.id}
            className="absolute left-0 w-full"
            style={{
              height: `${virtualRow.size}px`,
              transform: `translateY(${virtualRow.start}px)`,
            }}
          >
            {row.getVisibleCells().map((cell) => (
              <td
                key={cell.id}
                className={cellAlign(cell)}
                style={{ width: cell.column.getSize() }}
              >
                {flexRender(cell.column.columnDef.cell, cell.getContext())}
              </td>
            ))}
          </tr>
        )
      })}
    </tbody>
  ) : (
    <tbody>
      {rows.map((row, i) => (
        <tr key={row.id} className={isReport && i % 2 === 1 ? 'sap-alv-row-alt' : undefined}>
          {row.getVisibleCells().map((cell) => (
            <td key={cell.id} className={cellAlign(cell)}>
              {flexRender(cell.column.columnDef.cell, cell.getContext())}
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  )

  if (isReport) {
    return (
      <div className="sap-alv-report overflow-hidden rounded-xl border border-[#D9D9D9] bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D9D9D9] bg-[#EFF4F9] px-4 py-3">
          <div>
            <h3 className="text-sm font-semibold text-[#32363A]">Sales Register</h3>
            <p className="text-[11px] text-[#6B7280]">
              {records.length.toLocaleString('en-IN')} line items · quantities in MT
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => exportToCsv(records)}>
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </Button>
            <Button variant="secondary" size="sm" onClick={() => exportToExcel(records)}>
              <Download className="h-3.5 w-3.5" />
              Export Excel
            </Button>
          </div>
        </div>
        <div
          ref={parentRef}
          className="max-h-[520px] overflow-auto"
        >
          <table className="sap-alv-table w-full min-w-[1200px] text-left">
            <thead>
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id}>
                  {hg.headers.map((header) => (
                    <th
                      key={header.id}
                      style={{ width: header.getSize() }}
                      className={headerAlign(header)}
                      onClick={header.column.getToggleSortingHandler()}
                    >
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      {{
                        asc: ' ↑',
                        desc: ' ↓',
                      }[header.column.getIsSorted() as string] ?? null}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            {tableBody}
            <ReportTotals records={records} />
          </table>
        </div>
      </div>
    )
  }

  return (
    <Card>
      <CardHeader className="gap-3 space-y-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle>Sales Register Data Grid</CardTitle>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => setUseVirtual((v) => !v)}>
              {useVirtual ? 'Paged Mode' : 'Virtual Scroll'}
            </Button>
            <Button variant="outline" size="sm" onClick={() => exportToCsv(records)}>
              <Download className="h-3.5 w-3.5" />
              CSV
            </Button>
            <Button variant="secondary" size="sm" onClick={() => exportToExcel(records)}>
              <Download className="h-3.5 w-3.5" />
              Excel
            </Button>
          </div>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[220px] flex-1">
            <Input
              placeholder="Filter all columns…"
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
            />
          </div>
          <div className="flex max-w-full flex-wrap gap-1">
            {table.getAllLeafColumns().map((col) => (
              <button
                key={col.id}
                type="button"
                onClick={col.getToggleVisibilityHandler()}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-[10px] text-slate-500 hover:bg-slate-200"
              >
                {col.getIsVisible() ? (
                  <Eye className="h-3 w-3 text-emerald-300" />
                ) : (
                  <EyeOff className="h-3 w-3 text-rose-300" />
                )}
                {String(col.columnDef.header)}
              </button>
            ))}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div
          ref={parentRef}
          className="overflow-auto rounded-xl border border-slate-200"
          style={{ height: useVirtual ? 560 : undefined, maxHeight: useVirtual ? 560 : 560 }}
        >
          <table className="w-full min-w-[1600px] text-left text-sm">
            <thead className="sticky top-0 z-10 bg-white text-xs uppercase tracking-wider text-slate-500 backdrop-blur">
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id}>
                  {hg.headers.map((header) => (
                    <th
                      key={header.id}
                      style={{ width: header.getSize() }}
                      className="cursor-pointer select-none border-b border-slate-200 px-3 py-2.5 font-medium"
                      onClick={header.column.getToggleSortingHandler()}
                    >
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      {{
                        asc: ' ↑',
                        desc: ' ↓',
                      }[header.column.getIsSorted() as string] ?? null}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            {tableBody}
          </table>
        </div>

        {!useVirtual ? (
          <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
            <span>
              {table.getFilteredRowModel().rows.length.toLocaleString('en-IN')} rows · Page{' '}
              {table.getState().pagination.pageIndex + 1} of {table.getPageCount() || 1}
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={!table.getCanPreviousPage()}
                onClick={() => table.previousPage()}
              >
                Prev
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={!table.getCanNextPage()}
                onClick={() => table.nextPage()}
              >
                Next
              </Button>
            </div>
          </div>
        ) : (
          <div className="mt-3 text-xs text-slate-500">
            Virtual scroll · {rows.length.toLocaleString('en-IN')} filtered rows
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function headerAlign(header: { column: { columnDef: ColumnDef<SalesRecord> } }) {
  const align = (header.column.columnDef.meta as { align?: string } | undefined)?.align
  return align === 'right'
    ? 'sap-alv-th sap-alv-num cursor-pointer select-none'
    : 'sap-alv-th cursor-pointer select-none'
}

function cellAlign(cell: { column: { columnDef: ColumnDef<SalesRecord> } }) {
  const align = (cell.column.columnDef.meta as { align?: string } | undefined)?.align
  return align === 'right' ? 'sap-alv-td sap-alv-num' : 'sap-alv-td'
}
