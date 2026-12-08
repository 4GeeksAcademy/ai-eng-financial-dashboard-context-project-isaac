import {
  type FinancialMovement,
  type KPIMetrics,
  type MonthlyDataPoint,
} from "./financial-types";

function toYearMonthKey(value: string): string {
  return value.slice(0, 7);
}

function formatMonthYearLabel(yearMonthKey: string): string {
  const [yearText, monthText] = yearMonthKey.split("-");
  const year = Number(yearText);
  const month = Number(monthText) - 1;
  return new Date(year, month, 1).toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
  });
}

export function computeKPIs(movements: FinancialMovement[]): KPIMetrics {
  const totalIncome = movements
    .filter((m) => m.operation_type === "income")
    .reduce((sum, m) => sum + m.amount, 0);

  const totalOutcome = movements
    .filter((m) => m.operation_type === "outcome")
    .reduce((sum, m) => sum + m.amount, 0);

  const profit = totalIncome - totalOutcome;
  const profitPercent = totalIncome > 0 ? (profit / totalIncome) * 100 : 0;

  return { totalIncome, totalOutcome, profit, profitPercent };
}

export function computeMonthlyData(
  movements: FinancialMovement[],
): MonthlyDataPoint[] {
  const monthlyMap: Record<string, { income: number; outcome: number }> = {};

  for (const m of movements) {
    const yearMonthKey = toYearMonthKey(m.create_date);
    if (!monthlyMap[yearMonthKey]) {
      monthlyMap[yearMonthKey] = { income: 0, outcome: 0 };
    }

    if (m.operation_type === "income") {
      monthlyMap[yearMonthKey].income += m.amount;
    } else {
      monthlyMap[yearMonthKey].outcome += m.amount;
    }
  }

  return Object.keys(monthlyMap)
    .sort()
    .map((yearMonthKey) => {
      const { income, outcome } = monthlyMap[yearMonthKey];
      const profit = income - outcome;
      const profitPercent = income > 0 ? (profit / income) * 100 : 0;
      return {
        month: formatMonthYearLabel(yearMonthKey),
        income,
        outcome,
        profitPercent,
      };
    });
}

const periodDateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

function formatPeriod(startDate: string, endDate: string): string {
  const start = periodDateFormatter.format(new Date(startDate));
  if (startDate === endDate) return start;
  const end = periodDateFormatter.format(new Date(endDate));
  return `${start} – ${end}`;
}

export function computeAll(movements: FinancialMovement[]): {
  metrics: KPIMetrics
  monthlyData: MonthlyDataPoint[]
  period: string | null
} {
  let totalIncome = 0
  let totalOutcome = 0
  let startDate = movements[0]?.create_date ?? ""
  let endDate = startDate
  const monthlyMap: Record<string, { income: number; outcome: number }> = {}

  for (const m of movements) {
    if (m.create_date < startDate) startDate = m.create_date
    if (m.create_date > endDate) endDate = m.create_date

    if (m.operation_type === "income") {
      totalIncome += m.amount
    } else {
      totalOutcome += m.amount
    }

    const yearMonthKey = toYearMonthKey(m.create_date)
    if (!monthlyMap[yearMonthKey]) {
      monthlyMap[yearMonthKey] = { income: 0, outcome: 0 }
    }

    if (m.operation_type === "income") {
      monthlyMap[yearMonthKey].income += m.amount
    } else {
      monthlyMap[yearMonthKey].outcome += m.amount
    }
  }

  const profit = totalIncome - totalOutcome
  const profitPercent = totalIncome > 0 ? (profit / totalIncome) * 100 : 0

  const monthlyData = Object.keys(monthlyMap)
    .sort()
    .map((yearMonthKey) => {
      const { income, outcome } = monthlyMap[yearMonthKey]
      const monthProfit = income - outcome
      const monthProfitPercent = income > 0 ? (monthProfit / income) * 100 : 0
      return {
        month: formatMonthYearLabel(yearMonthKey),
        income,
        outcome,
        profitPercent: monthProfitPercent,
      }
    })

  return {
    metrics: { totalIncome, totalOutcome, profit, profitPercent },
    monthlyData,
    period: startDate ? formatPeriod(startDate, endDate) : null,
  }
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatPercent(value: number): string {
  return `${value.toFixed(1)}%`;
}
