import type { ReactNode } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { CHART_COLORS, FIORI } from '@/constants'
import { cn } from '@/lib/utils'

export function ChartCard({
  title,
  description,
  children,
  className,
  height = 320,
}: {
  title: string
  description?: string
  children: ReactNode
  className?: string
  height?: number
}) {
  return (
    <Card className={cn('overflow-hidden rounded-[18px]', className)}>
      <CardHeader className="pb-1">
        <CardTitle>{title}</CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
      </CardHeader>
      <CardContent style={{ height }} className="pt-2">
        {children}
      </CardContent>
    </Card>
  )
}

export const chartTooltipStyle = {
  backgroundColor: '#ffffff',
  border: `1px solid ${FIORI.border}`,
  borderRadius: 12,
  color: FIORI.text,
  fontSize: 12,
  boxShadow: '0 8px 20px rgba(31,41,55,0.08)',
}

export function colorAt(index: number): string {
  return CHART_COLORS[index % CHART_COLORS.length]!
}
