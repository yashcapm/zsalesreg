import { motion } from 'framer-motion'
import type { LucideIcon } from 'lucide-react'
import { AnimatedCounter } from '@/components/ui/animated-counter'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

interface KpiCardProps {
  title: string
  value: number
  format: (n: number) => string
  subtitle?: string
  icon: LucideIcon
  accent?: 'brand' | 'navy' | 'emerald' | 'amber' | 'rose' | 'cyan'
  delay?: number
}

const accentMap = {
  brand: {
    icon: 'bg-gradient-to-br from-[#c41e3a] to-[#9f1830] text-white shadow-md shadow-red-500/25',
    bar: 'from-[#c41e3a] to-[#f87171]',
  },
  navy: {
    icon: 'bg-gradient-to-br from-[#0b1f3a] to-[#1a3358] text-white shadow-md shadow-slate-800/20',
    bar: 'from-[#0b1f3a] to-[#3b82f6]',
  },
  emerald: {
    icon: 'bg-gradient-to-br from-teal-600 to-emerald-500 text-white shadow-md shadow-teal-500/20',
    bar: 'from-teal-500 to-emerald-400',
  },
  amber: {
    icon: 'bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-md shadow-amber-500/20',
    bar: 'from-amber-500 to-orange-400',
  },
  rose: {
    icon: 'bg-gradient-to-br from-rose-500 to-pink-500 text-white shadow-md shadow-rose-500/20',
    bar: 'from-rose-500 to-pink-400',
  },
  cyan: {
    icon: 'bg-gradient-to-br from-sky-600 to-cyan-500 text-white shadow-md shadow-sky-500/20',
    bar: 'from-sky-500 to-cyan-400',
  },
}

export function KpiCard({
  title,
  value,
  format,
  subtitle,
  icon: Icon,
  accent = 'brand',
  delay = 0,
}: KpiCardProps) {
  const theme = accentMap[accent]
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay }}
      whileHover={{ y: -3 }}
    >
      <Card className="group h-full overflow-hidden border-slate-200/80 hover:border-slate-300 hover:shadow-[0_12px_32px_rgba(11,31,58,0.1)]">
        <CardContent className="relative p-5">
          <div
            className={cn(
              'absolute inset-x-0 top-0 h-1 bg-gradient-to-r opacity-90',
              theme.bar,
            )}
          />
          <div className="mb-1 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">
                {title}
              </div>
              <div className="mt-2 text-2xl font-bold tracking-tight text-[#0b1f3a] sm:text-[1.7rem]">
                <AnimatedCounter value={value} format={format} />
              </div>
              {subtitle ? (
                <div className="mt-1.5 inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                  {subtitle}
                </div>
              ) : null}
            </div>
            <div
              className={cn(
                'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-110',
                theme.icon,
              )}
            >
              <Icon className="h-5 w-5" />
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}
