import { saveAs } from 'file-saver'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import * as XLSX from 'xlsx'
import type { HierarchyNode, HierarchyReportMode } from '@/types/hierarchy'
import type { SalesRecord, SummaryRow } from '@/types/sales'
import { LEVEL_LABELS } from '@/utils/hierarchy'
import { formatIndianCurrency, formatMt, formatRate } from '@/utils/formatters'

function recordsToAoA(records: SalesRecord[]): (string | number)[][] {
  const header = [
    'Billing Date',
    'Billing Document',
    'Sold-to Party',
    'Material Group',
    'Material Text',
    'Denier',
    'Material Type',
    'Quantity (MT)',
    'Basic Amount',
    'Net Value',
    'Rate/MT',
    'Dist. Channel',
    'Sales Office',
    'Sales Executive',
    'Customer City',
    'Region',
    'Plant',
    'Division',
  ]

  const rows = records.map((r) => [
    r.billingDate ? r.billingDate.toLocaleDateString('en-IN') : '',
    r.billingDocument,
    r.soldToParty,
    r.materialGroupDescription,
    r.materialText,
    r.denier,
    r.materialType,
    Number(r.quantity.toFixed(3)),
    r.basicAmount,
    r.netValue,
    Number(r.ratePerKg.toFixed(2)),
    r.distributionChannel,
    r.salesOffice,
    r.salesExecutive,
    r.customerCity,
    r.region,
    r.plant,
    r.division,
  ])

  return [header, ...rows]
}

export function exportToCsv(records: SalesRecord[], fileName = 'sales-register.csv') {
  const aoa = recordsToAoA(records)
  const csv = aoa
    .map((row) =>
      row
        .map((cell) => {
          const value = String(cell ?? '')
          return `"${value.replace(/"/g, '""')}"`
        })
        .join(','),
    )
    .join('\n')

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  saveAs(blob, fileName)
}

export function exportToExcel(records: SalesRecord[], fileName = 'sales-register.xlsx') {
  const aoa = recordsToAoA(records)
  const ws = XLSX.utils.aoa_to_sheet(aoa)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Sales Register')
  const buffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' })
  saveAs(
    new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }),
    fileName,
  )
}

function flattenHierarchyForExport(
  nodes: HierarchyNode[],
  depth = 0,
): (string | number)[][] {
  const rows: (string | number)[][] = []
  for (const n of nodes) {
    rows.push([
      depth,
      LEVEL_LABELS[n.level],
      n.label,
      n.path.join(' › '),
      Number(n.quantity.toFixed(3)),
      n.basicAmount,
      n.netValue,
      Number(n.averageRate.toFixed(2)),
    ])
    if (n.children.length) {
      rows.push(...flattenHierarchyForExport(n.children, depth + 1))
    }
  }
  return rows
}

export function exportHierarchyToExcel(
  nodes: HierarchyNode[],
  mode: HierarchyReportMode,
  title: string,
  fileName?: string,
) {
  const aoa: (string | number)[][] = [
    [
      'Level Depth',
      'Level',
      'Name',
      'Path',
      'Quantity (MT)',
      'Basic Amount',
      'Net Value',
      'Avg Rate/MT',
    ],
    ...flattenHierarchyForExport(nodes),
  ]
  const ws = XLSX.utils.aoa_to_sheet(aoa)
  const wb = XLSX.utils.book_new()
  const sheetName =
    mode === 'division'
      ? 'Division Hierarchy'
      : mode === 'salesOffice'
        ? 'Sales Office Hierarchy'
        : mode === 'groupAgent'
          ? 'Group Agent Hierarchy'
          : 'Custom Hierarchy'
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31))
  const buffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' })
  const safeName =
    fileName ??
    `${title.toLowerCase().replace(/\s+/g, '-')}-${new Date().toISOString().slice(0, 10)}.xlsx`
  saveAs(
    new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }),
    safeName,
  )
}

export function exportSummaryToExcel(
  sheets: { name: string; rows: SummaryRow[] }[],
  fileName = 'sales-summaries.xlsx',
) {
  const wb = XLSX.utils.book_new()
  for (const sheet of sheets) {
    const aoa: (string | number)[][] = [
      ['Key', 'Volume', 'Revenue', 'Avg Rate', 'Contribution %', 'Invoices'],
      ...sheet.rows.map((r) => [
        r.label,
        r.volume,
        r.revenue,
        Number(r.averageRate.toFixed(2)),
        Number(r.contributionPct.toFixed(2)),
        r.invoices,
      ]),
    ]
    const ws = XLSX.utils.aoa_to_sheet(aoa)
    XLSX.utils.book_append_sheet(wb, ws, sheet.name.slice(0, 31))
  }
  const buffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' })
  saveAs(
    new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }),
    fileName,
  )
}

export function exportDashboardPdf(params: {
  title: string
  kpis: { label: string; value: string }[]
  summaries: { title: string; rows: SummaryRow[] }[]
}) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' })
  doc.setFontSize(16)
  doc.text(params.title, 40, 40)
  doc.setFontSize(10)
  doc.text(`Generated: ${new Date().toLocaleString('en-IN')}`, 40, 58)

  let y = 80
  params.kpis.forEach((kpi, i) => {
    const x = 40 + (i % 4) * 190
    if (i > 0 && i % 4 === 0) y += 36
    doc.setFontSize(9)
    doc.setTextColor(100)
    doc.text(kpi.label, x, y)
    doc.setFontSize(12)
    doc.setTextColor(20)
    doc.text(kpi.value, x, y + 16)
  })

  y += 50
  for (const summary of params.summaries) {
    if (y > 480) {
      doc.addPage()
      y = 40
    }
    doc.setFontSize(12)
    doc.setTextColor(20)
    doc.text(summary.title, 40, y)
    autoTable(doc, {
      startY: y + 8,
      head: [['Name', 'Volume', 'Revenue', 'Avg Rate', 'Contribution %', 'Invoices']],
      body: summary.rows.slice(0, 15).map((r) => [
        r.label,
        formatMt(r.volume, 0),
        formatIndianCurrency(r.revenue),
        formatRate(r.averageRate),
        `${r.contributionPct.toFixed(1)}%`,
        String(r.invoices),
      ]),
      styles: { fontSize: 8, cellPadding: 3 },
      headStyles: { fillColor: [225, 29, 46] },
      margin: { left: 40, right: 40 },
    })
    const docWithTable = doc as jsPDF & { lastAutoTable?: { finalY: number } }
    y = (docWithTable.lastAutoTable?.finalY ?? y) + 28
  }

  doc.save('sales-dashboard.pdf')
}

export function printDashboard() {
  window.print()
}
