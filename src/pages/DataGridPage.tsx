import { Link } from 'react-router-dom'
import { HierarchicalReport } from '@/components/tables/HierarchicalReport'
import { ExportToolbar } from '@/components/export/ExportToolbar'
import { FilterPanel } from '@/components/filters/FilterPanel'
import { Button } from '@/components/ui/button'
import { useSalesData } from '@/context/SalesDataContext'

export function DataGridPage() {
  const { filteredRecords, filterOptions, records } = useSalesData()

  if (!records.length) {
    return (
      <div className="sap-card-elevated mx-auto max-w-xl p-10 text-center">
        <h1 className="text-2xl font-semibold text-[#1F2937]">My Reports</h1>
        <p className="mt-2 text-sm text-[#6B7280]">
          Load Excel data to build and save hierarchy report variants.
        </p>
        <Link to="/upload" className="mt-5 inline-block">
          <Button>Go to Data Source</Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[12px] font-medium text-[#0A6ED1]">Enterprise Reporting</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#1F2937] sm:text-3xl">
            My Hierarchy Reports
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Create your own drill-down · save as named variants · open in one click
          </p>
        </div>
        <ExportToolbar />
      </div>

      <FilterPanel options={filterOptions} />

      <HierarchicalReport records={filteredRecords} showConfigurator />
    </div>
  )
}
