import type { MonthlyDataPoint } from '@/lib/financial-types'
import { formatCurrency } from '@/lib/financial-utils'
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

interface PlotProps {
  data: MonthlyDataPoint[]
  titleId: string
  descriptionId: string
}

interface TooltipPayload {
  name: string
  value: number
  color: string
}

interface CustomTooltipProps {
  active?: boolean
  payload?: TooltipPayload[]
  label?: string
}

function IncomeOutcomeTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border border-border bg-card px-4 py-3 shadow-lg text-sm">
      <p className="font-semibold text-foreground mb-2">{label}</p>
      {payload.map((entry) => (
        <div key={entry.name} className="flex items-center gap-2 py-0.5">
          <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
          <span className="text-muted-foreground capitalize">{entry.name}:</span>
          <span className="font-medium text-foreground ml-auto pl-4">{formatCurrency(entry.value)}</span>
        </div>
      ))}
    </div>
  )
}

export function IncomeOutcomePlot({ data, titleId, descriptionId }: PlotProps) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <LineChart
        data={data}
        margin={{ top: 4, right: 8, left: 0, bottom: 0 }}
        role="figure"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        tabIndex={0}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" strokeOpacity={0.6} />
        <XAxis
          dataKey="month"
          tick={{ fontSize: 12, fill: 'var(--color-muted-foreground)' }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          tick={{ fontSize: 11, fill: 'var(--color-muted-foreground)' }}
          axisLine={false}
          tickLine={false}
          tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
          width={48}
        />
        <Tooltip content={<IncomeOutcomeTooltip />} />
        <Legend
          formatter={(value) => (
            <span className="text-xs text-muted-foreground capitalize">{value}</span>
          )}
        />
        <Line
          type="monotone"
          dataKey="income"
          name="income"
          stroke="var(--chart-income)"
          strokeWidth={2}
          dot={{ r: 3, fill: 'var(--chart-income)', strokeWidth: 0 }}
          activeDot={{ r: 5, strokeWidth: 0 }}
        />
        <Line
          type="monotone"
          dataKey="outcome"
          name="outcome"
          stroke="var(--chart-outcome)"
          strokeWidth={2}
          dot={{ r: 3, fill: 'var(--chart-outcome)', strokeWidth: 0 }}
          activeDot={{ r: 5, strokeWidth: 0 }}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}

function ProfitPercentTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload?.length) return null
  const value = payload[0]?.value ?? 0
  return (
    <div className="rounded-lg border border-border bg-card px-4 py-3 shadow-lg text-sm">
      <p className="font-semibold text-foreground mb-1">{label}</p>
      <div className="flex items-center gap-2">
        <span
          className="inline-block h-2 w-2 rounded-full"
          style={{ backgroundColor: 'var(--chart-profit)' }}
        />
        <span className="text-muted-foreground">Profit margin:</span>
        <span className="font-medium text-foreground ml-auto pl-4">{value.toFixed(1)}%</span>
      </div>
    </div>
  )
}

export function ProfitPercentPlot({ data, titleId, descriptionId }: PlotProps) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <LineChart
        data={data}
        margin={{ top: 4, right: 8, left: 0, bottom: 0 }}
        role="figure"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        tabIndex={0}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" strokeOpacity={0.6} />
        <XAxis
          dataKey="month"
          tick={{ fontSize: 12, fill: 'var(--color-muted-foreground)' }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          tick={{ fontSize: 11, fill: 'var(--color-muted-foreground)' }}
          axisLine={false}
          tickLine={false}
          tickFormatter={(v) => `${v.toFixed(0)}%`}
          width={40}
          domain={['auto', 'auto']}
        />
        <ReferenceLine y={0} stroke="var(--color-border)" strokeDasharray="4 4" />
        <Tooltip content={<ProfitPercentTooltip />} />
        <Line
          type="monotone"
          dataKey="profitPercent"
          name="profitPercent"
          stroke="var(--chart-profit)"
          strokeWidth={2}
          dot={{ r: 3, fill: 'var(--chart-profit)', strokeWidth: 0 }}
          activeDot={{ r: 5, strokeWidth: 0 }}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}
