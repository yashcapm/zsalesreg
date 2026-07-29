import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { ExecutiveLeaderboardRow } from '@/types/sales'
import { formatIndianCurrency, formatPercent } from '@/utils/formatters'
import { cn } from '@/lib/utils'

export function ExecutiveLeaderboard({ rows }: { rows: ExecutiveLeaderboardRow[] }) {
  return (
    <Card className="rounded-[18px]">
      <CardHeader>
        <CardTitle>Sales Executive Performance</CardTitle>
        <p className="text-xs text-[#6B7280]">Leaderboard · sales vs modeled target</p>
      </CardHeader>
      <CardContent className="space-y-2.5">
        {rows.map((row) => {
          const good = row.achievementPct >= 100
          return (
            <div
              key={row.name}
              className="flex items-center gap-3 rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2.5"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0A6ED1] text-xs font-bold text-white">
                {row.rank}
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E8F3FC] text-xs font-semibold text-[#0A6ED1]">
                {row.initials}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium text-[#1F2937]">{row.name}</div>
                <div className="text-[11px] text-[#6B7280]">
                  Target {formatIndianCurrency(row.target, true)}
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#E5E7EB]">
                  <div
                    className={cn('h-full rounded-full', good ? 'bg-[#4CAF50]' : 'bg-[#F5A623]')}
                    style={{ width: `${Math.min(100, row.achievementPct)}%` }}
                  />
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm font-semibold text-[#1F2937]">
                  {formatIndianCurrency(row.sales, true)}
                </div>
                <div
                  className={cn(
                    'text-[11px] font-semibold',
                    good ? 'text-[#4CAF50]' : 'text-[#F5A623]',
                  )}
                >
                  {formatPercent(row.achievementPct, 0)}
                </div>
              </div>
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}
