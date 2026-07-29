import {
  Download,
  FileSpreadsheet,
  FileText,
  Printer,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useSalesData } from '@/context/SalesDataContext'
import {
  exportDashboardPdf,
  exportSummaryToExcel,
  exportToCsv,
  exportToExcel,
  printDashboard,
} from '@/utils/export'
import {
  formatIndianCurrency,
  formatInteger,
  formatMt,
  formatRate,
} from '@/utils/formatters'

export function ExportToolbar() {
  const { filteredRecords, analytics } = useSalesData()

  if (!analytics) return null

  return (
    <div className="no-print flex flex-wrap gap-2">
      <Button
        variant="outline"
        size="sm"
        onClick={() => exportToCsv(filteredRecords, 'filtered-sales.csv')}
      >
        <FileText className="h-3.5 w-3.5" />
        CSV
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={() => exportToExcel(filteredRecords, 'filtered-sales.xlsx')}
      >
        <FileSpreadsheet className="h-3.5 w-3.5" />
        Excel
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={() =>
          exportSummaryToExcel([
            { name: 'Denier', rows: analytics.denierSummary },
            { name: 'Material Group', rows: analytics.materialGroupSummary },
            { name: 'Customer', rows: analytics.customerSummary },
            { name: 'Sales Office', rows: analytics.salesOfficeSummary },
            { name: 'Sales Executive', rows: analytics.salesExecutiveSummary },
          ])
        }
      >
        <Download className="h-3.5 w-3.5" />
        Summaries
      </Button>
      <Button
        variant="secondary"
        size="sm"
        onClick={() =>
          exportDashboardPdf({
            title: 'Sales Register Executive Dashboard',
            kpis: [
              { label: 'Volume', value: formatMt(analytics.kpis.totalVolume, 0) },
              { label: 'Net Sales', value: formatIndianCurrency(analytics.kpis.netSales) },
              { label: 'ASR', value: formatRate(analytics.kpis.averageSellingRate) },
              {
                label: 'Invoices',
                value: formatInteger(analytics.kpis.totalBillingDocuments),
              },
            ],
            summaries: [
              { title: 'Denier Summary', rows: analytics.denierSummary },
              { title: 'Material Group', rows: analytics.materialGroupSummary },
              { title: 'Top Customers', rows: analytics.customerSummary },
            ],
          })
        }
      >
        <Download className="h-3.5 w-3.5" />
        PDF
      </Button>
      <Button variant="ghost" size="sm" onClick={printDashboard}>
        <Printer className="h-3.5 w-3.5" />
        Print
      </Button>
    </div>
  )
}
