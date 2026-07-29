import { motion } from 'framer-motion'
import {
  ArrowDownRight,
  ArrowUpRight,
  FileText,
  IndianRupee,
  Package,
  TrendingUp,
  Users,
  Weight,
  type LucideIcon,
} from 'lucide-react'
import { Area, AreaChart, ResponsiveContainer } from 'recharts'
import { Card, CardContent } from '@/components/ui/card'
import { FIORI } from '@/constants'
import { cn } from '@/lib/utils'
import type { ExecutiveKpiCard } from '@/types/sales'
import {
  formatIndianCurrency,
  formatInteger,
  formatMt,
  formatPercent,
} from '@/utils/formatters'

const iconMap: Record<string, LucideIcon> = {
  sales: IndianRupee,
  qty: Weight,
  docs: FileText,
  customers: Users,
  aiv: Package,
  growth: TrendingUp,
}

const toneStyles = {
  primary: { icon: 'bg-[#E8F3FC] text-[#0A6ED1]', spark: FIORI.primary },
  success: { icon: 'bg-[#E8F5E9] text-[#4CAF50]', spark: FIORI.success },
  warning: { icon: 'bg-[#FFF6E5] text-[#F5A623]', spark: FIORI.warning },
  purple: { icon: 'bg-[#F1EDFF] text-[#7B61FF]', spark: '#7B61FF' },
  teal: { icon: 'bg-[#E6F7F8] text-[#13A4B4]', spark: '#13A4B4' },
  neutral: { icon: 'bg-[#F3F4F6] text-[#6B7280]', spark: '#6B7280' },
}

function formatValue(card: ExecutiveKpiCard): string {
  switch (card.format) {
    case 'currency':
      return formatIndianCurrency(card.value, true)
    case 'currency_full':
      return formatIndianCurrency(card.value, false)
    case 'volume':
      return card.value >= 1_000
        ? `${(card.value / 1_000).toLocaleString('en-IN', { maximumFractionDigits: 2 })}K MT`
        : formatMt(card.value, 2)
    case 'percent':
      return `${card.value >= 0 ? '+' : ''}${formatPercent(card.value)}`
    default:
      return formatInteger(card.value)
  }
}

export function FioriKpiCard({ card, delay = 0 }: { card: ExecutiveKpiCard; delay?: number }) {
  const Icon = iconMap[card.id] ?? TrendingUp
  const tone = toneStyles[card.tone]
  const up = card.deltaPct >= 0

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay }}
      whileHover={{ y: -2 }}
    >
      <Card className="group h-full overflow-hidden rounded-[18px] transition-shadow hover:shadow-[0_8px_24px_rgba(31,41,55,0.08)]">
        <CardContent className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[12px] font-medium text-[#6B7280]">{card.title}</div>
              <div className="mt-2 text-[28px] font-semibold leading-none tracking-tight text-[#1F2937] sm:text-[32px]">
                {formatValue(card)}
              </div>
              <div className="mt-2 flex items-center gap-1.5 text-[12px]">
                <span
                  className={cn(
                    'inline-flex items-center gap-0.5 font-semibold',
                    up ? 'text-[#4CAF50]' : 'text-[#D32F2F]',
                  )}
                >
                  {up ? (
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  ) : (
                    <ArrowDownRight className="h-3.5 w-3.5" />
                  )}
                  {Math.abs(card.deltaPct).toFixed(1)}%
                </span>
                <span className="text-[#9CA3AF]">vs prev month</span>
              </div>
              <div className="mt-1 text-[11px] text-[#9CA3AF]">{card.description}</div>
            </div>
            <div
              className={cn(
                'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                tone.icon,
              )}
            >
              <Icon className="h-5 w-5" />
            </div>
          </div>

          <div className="mt-4 h-12">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={card.sparkline}>
                <defs>
                  <linearGradient id={`spark-${card.id}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={tone.spark} stopOpacity={0.28} />
                    <stop offset="100%" stopColor={tone.spark} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke={tone.spark}
                  strokeWidth={1.8}
                  fill={`url(#spark-${card.id})`}
                  dot={false}
                  isAnimationActive
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}

export function FioriKpiGrid({ cards }: { cards: ExecutiveKpiCard[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
      {cards.map((card, i) => (
        <FioriKpiCard key={card.id} card={card} delay={i * 0.04} />
      ))}
    </div>
  )
}
