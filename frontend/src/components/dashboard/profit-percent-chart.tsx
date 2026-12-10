import { lazy } from 'react'
import { Card, CardContent, CardHeader, CardDescription } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { type MonthlyDataPoint } from '@/lib/financial-types'
import { ChartPlotBoundary } from './chart-plot-boundary'

const ProfitPercentPlot = lazy(() =>
  import('./dashboard-plots').then((module) => ({ default: module.ProfitPercentPlot })),
)

interface ProfitPercentChartProps {
  data: MonthlyDataPoint[]
  loading?: boolean
}

export function ProfitPercentChart({ data, loading }: ProfitPercentChartProps) {
  if (loading) {
    return (
      <Card className="border-border/60">
        <CardHeader className="pb-4">
          <Skeleton className="h-5 w-52" />
          <Skeleton className="h-3 w-64 mt-1" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-[280px] w-full rounded-lg" />
        </CardContent>
      </Card>
    )
  }

  const hasData = data.some((d) => d.profitPercent !== 0)

  const chartTitleId = 'profit-margin-chart-title'
  const chartDescId = 'profit-margin-chart-desc'
  const firstMonth = data.length > 0 ? data[0].month : ''
  const lastMonth = data.length > 0 ? data[data.length - 1].month : ''
  const minMargin = data.length > 0 ? Math.min(...data.map((d) => d.profitPercent)).toFixed(1) : '0.0'
  const maxMargin = data.length > 0 ? Math.max(...data.map((d) => d.profitPercent)).toFixed(1) : '0.0'
  const chartDescription = `Profit margin percentage from ${firstMonth} to ${lastMonth}. Range: ${minMargin}% to ${maxMargin}%.`

  return (
    <Card className="border-border/60">
      <CardHeader className="pb-4">
        <h2 id={chartTitleId} className="text-base font-semibold leading-none">Profit Margin %</h2>
        <CardDescription>Monthly profit as a percentage of total income</CardDescription>
      </CardHeader>
      <CardContent>
        {!hasData ? (
          <div className="flex h-[280px] items-center justify-center text-muted-foreground text-sm">
            No data available to display
          </div>
        ) : (
          <div className="relative rounded-md has-[svg.recharts-surface:focus-visible]:outline-2 has-[svg.recharts-surface:focus-visible]:outline-offset-2 has-[svg.recharts-surface:focus-visible]:outline-[oklch(0.3_0.15_265)] dark:has-[svg.recharts-surface:focus-visible]:outline-[oklch(0.75_0.12_255)]">
            <span id={chartDescId} className="sr-only">{chartDescription}</span>
            <ChartPlotBoundary>
              <ProfitPercentPlot data={data} titleId={chartTitleId} descriptionId={chartDescId} />
            </ChartPlotBoundary>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
