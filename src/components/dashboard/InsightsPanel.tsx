import { AlertTriangle, Info, Lightbulb, TrendingDown, TrendingUp } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import type { InsightCard } from '@/types/sales'

const styles = {
  positive: {
    wrap: 'border-[#C8E6C9] bg-[#E8F5E9]',
    icon: 'text-[#2E7D32]',
    Icon: TrendingUp,
  },
  warning: {
    wrap: 'border-[#FFE0B2] bg-[#FFF8E1]',
    icon: 'text-[#EF6C00]',
    Icon: AlertTriangle,
  },
  critical: {
    wrap: 'border-[#FFCDD2] bg-[#FFEBEE]',
    icon: 'text-[#C62828]',
    Icon: TrendingDown,
  },
  info: {
    wrap: 'border-[#BBDEFB] bg-[#E3F2FD]',
    icon: 'text-[#1565C0]',
    Icon: Info,
  },
}

export function InsightsPanel({ insights }: { insights: InsightCard[] }) {
  return (
    <Card className="rounded-[18px]">
      <CardHeader className="flex-row items-center gap-2 space-y-0">
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#E8F3FC] text-[#0A6ED1]">
          <Lightbulb className="h-4 w-4" />
        </span>
        <div>
          <CardTitle>Business Insights</CardTitle>
          <p className="text-xs text-[#6B7280]">Automated highlights for executive review</p>
        </div>
      </CardHeader>
      <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {insights.map((insight) => {
          const s = styles[insight.severity]
          return (
            <div
              key={insight.id}
              className={cn(
                'flex gap-3 rounded-2xl border px-4 py-3 text-sm text-[#1F2937]',
                s.wrap,
              )}
            >
              <s.Icon className={cn('mt-0.5 h-4 w-4 shrink-0', s.icon)} />
              <p className="leading-relaxed">{insight.message}</p>
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}
