import { lazy } from 'react'
import { Card, CardContent, CardHeader, CardDescription } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { type MonthlyDataPoint } from '@/lib/financial-types'
import { formatCurrency } from '@/lib/financial-utils'
import { ChartPlotBoundary } from './chart-plot-boundary'

const IncomeOutcomePlot = lazy(() =>
  import('./dashboard-plots').then((module) => ({ default: module.IncomeOutcomePlot })),
)

interface IncomeOutcomeChartProps {
  data: MonthlyDataPoint[]
  loading?: boolean
}

export function IncomeOutcomeChart({ data, loading }: IncomeOutcomeChartProps) {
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

  const hasData = data.some((d) => d.income > 0 || d.outcome > 0)

  const chartTitleId = 'income-outcome-chart-title'
  const chartDescId = 'income-outcome-chart-desc'
  const firstMonth = data.length > 0 ? data[0].month : ''
  const lastMonth = data.length > 0 ? data[data.length - 1].month : ''
  const totalIncome = data.reduce((s, d) => s + d.income, 0)
  const totalOutcome = data.reduce((s, d) => s + d.outcome, 0)
  const chartDescription = `Income vs. Outcome from ${firstMonth} to ${lastMonth}. Total income: ${formatCurrency(totalIncome)}, total expenditure: ${formatCurrency(totalOutcome)}.`

  return (
    <Card className="border-border/60">
      <CardHeader className="pb-4">
        <h2 id={chartTitleId} className="text-base font-semibold leading-none">Income vs. Outcome</h2>
        <CardDescription>Monthly revenue and expenditure evolution</CardDescription>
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
              <IncomeOutcomePlot data={data} titleId={chartTitleId} descriptionId={chartDescId} />
            </ChartPlotBoundary>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
