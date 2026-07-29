import {
  Boxes,
  FileText,
  IndianRupee,
  Package,
  TrendingDown,
  TrendingUp,
  Users,
  Weight,
} from 'lucide-react'
import { KpiCard } from '@/components/cards/KpiCard'
import type { KPIMetrics } from '@/types/sales'
import {
  formatIndianCurrency,
  formatInteger,
  formatKg,
  formatRate,
} from '@/utils/formatters'

export function KpiGrid({ kpis }: { kpis: KPIMetrics }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <KpiCard
        title="Total Volume"
        value={kpis.totalVolume}
        format={(n) => formatKg(n, 0)}
        subtitle="Quantity in Kg"
        icon={Weight}
        accent="brand"
        delay={0.02}
      />
      <KpiCard
        title="Net Sales"
        value={kpis.netSales}
        format={(n) => formatIndianCurrency(n, true)}
        subtitle="Crores / Lakhs"
        icon={IndianRupee}
        accent="navy"
        delay={0.05}
      />
      <KpiCard
        title="Average Selling Rate"
        value={kpis.averageSellingRate}
        format={(n) => formatRate(n)}
        subtitle="₹ per Kg"
        icon={TrendingUp}
        accent="emerald"
        delay={0.08}
      />
      <KpiCard
        title="Billing Documents"
        value={kpis.totalBillingDocuments}
        format={formatInteger}
        subtitle="Unique invoices"
        icon={FileText}
        accent="cyan"
        delay={0.11}
      />
      <KpiCard
        title="Total Customers"
        value={kpis.totalCustomers}
        format={formatInteger}
        subtitle="Sold-to parties"
        icon={Users}
        accent="amber"
        delay={0.14}
      />
      <KpiCard
        title="Total Materials"
        value={kpis.totalMaterials}
        format={formatInteger}
        subtitle="Distinct SKUs"
        icon={Package}
        accent="navy"
        delay={0.17}
      />
      <KpiCard
        title="Highest Rate"
        value={kpis.highestRate}
        format={(n) => formatRate(n)}
        subtitle="Peak ₹/Kg"
        icon={Boxes}
        accent="emerald"
        delay={0.2}
      />
      <KpiCard
        title="Lowest Rate"
        value={kpis.lowestRate}
        format={(n) => formatRate(n)}
        subtitle="Floor ₹/Kg"
        icon={TrendingDown}
        accent="rose"
        delay={0.23}
      />
    </div>
  )
}
