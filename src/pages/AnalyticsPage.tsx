import { Link } from 'react-router-dom'
import { AdvancedAnalyticsPanel } from '@/components/dashboard/AdvancedAnalyticsPanel'
import { ExportToolbar } from '@/components/export/ExportToolbar'
import { FilterPanel } from '@/components/filters/FilterPanel'
import { Button } from '@/components/ui/button'
import { useSalesData } from '@/context/SalesDataContext'

export function AnalyticsPage() {
  const { analytics, records, filterOptions } = useSalesData()

  if (!records.length) {
    return (
      <div className="sap-card-elevated mx-auto max-w-xl rounded-[18px] p-10 text-center">
        <h1 className="text-2xl font-semibold text-[#1F2937]">Advanced Analytics</h1>
        <p className="mt-2 text-sm text-[#6B7280]">Load sales data to run ABC / XYZ and more.</p>
        <Link to="/upload" className="mt-5 inline-block">
          <Button>Go to Data Source</Button>
        </Link>
      </div>
    )
  }

  if (!analytics) {
    return <div className="py-16 text-center text-slate-500">No rows match current filters.</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-[#1F2937] sm:text-[26px]">
            Advanced Analytics
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            ABC, XYZ, concentration, slow movers, and revenue heatmaps
          </p>
        </div>
        <ExportToolbar />
      </div>
      <FilterPanel options={filterOptions} />
      <AdvancedAnalyticsPanel data={analytics.advanced} />
    </div>
  )
}
