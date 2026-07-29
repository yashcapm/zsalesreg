import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table'
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { SummaryRow } from '@/types/sales'
import {
  formatIndianCurrency,
  formatInteger,
  formatMt,
  formatPercent,
  formatRate,
} from '@/utils/formatters'

const columns: ColumnDef<SummaryRow>[] = [
  {
    accessorKey: 'label',
    header: 'Name',
    cell: ({ getValue }) => (
      <span className="font-semibold text-[#0b1f3a]">{String(getValue() ?? '')}</span>
    ),
  },
  {
    accessorKey: 'volume',
    header: 'Volume',
    cell: ({ getValue }) => formatMt(Number(getValue() ?? 0), 0),
  },
  {
    accessorKey: 'revenue',
    header: 'Revenue',
    cell: ({ getValue }) => formatIndianCurrency(Number(getValue() ?? 0)),
  },
  {
    accessorKey: 'averageRate',
    header: 'Avg Rate',
    cell: ({ getValue }) => formatRate(Number(getValue() ?? 0)),
  },
  {
    accessorKey: 'contributionPct',
    header: 'Contribution %',
    cell: ({ getValue }) => formatPercent(Number(getValue() ?? 0)),
  },
  {
    accessorKey: 'invoices',
    header: 'Invoices',
    cell: ({ getValue }) => formatInteger(Number(getValue() ?? 0)),
  },
]

export function SummaryTable({
  title,
  rows,
  pageSize = 8,
}: {
  title: string
  rows: SummaryRow[]
  pageSize?: number
}) {
  const [sorting, setSorting] = useState<SortingState>([{ id: 'revenue', desc: true }])
  const data = useMemo(() => rows, [rows])

  const table = useReactTable({
    data,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize } },
  })

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle>{title}</CardTitle>
        <span className="text-xs text-slate-500">{rows.length} rows</span>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id}>
                  {hg.headers.map((header) => (
                    <th
                      key={header.id}
                      className="cursor-pointer select-none px-3 py-2.5 font-semibold"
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
            <tbody>
              {table.getRowModel().rows.map((row) => (
                <tr key={row.id} className="border-t border-slate-100 hover:bg-slate-50/80">
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-3 py-2.5 text-slate-600">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
          <span>
            Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount() || 1}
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
      </CardContent>
    </Card>
  )
}
