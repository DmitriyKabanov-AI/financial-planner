import { dayNumber, isWeekend, toDate } from "./dates"
import type { Plan, Operation, Goal } from "./model"

function occurs(e: Operation, date: string, start: string, n: number) {
  if (e.recur === "once") return e.date === date
  const from = e.from || start
  if (date < from || (e.to && date > e.to)) return false
  if (e.recur === "weekly") return (n - dayNumber(from)) % 7 === 0
  if (e.recur === "monthly") return Number(date.slice(8)) === e.dayOfMonth
  return true
}

export function simulate(plan: Plan) {
  const rows: Day[] = []
  const categories = new Map<string, number>()
  const months = new Map<string, Month>()
  let cash = plan.cashStart,
    debt = plan.creditStart
  let cumIncome = 0,
    cumExpense = 0,
    badDays = 0,
    min = Infinity,
    max = -Infinity
  const start = dayNumber(plan.startDate),
    end = dayNumber(plan.endDate)
  const addCategory = (key: string, value: number) =>
    categories.set(key, (categories.get(key) ?? 0) + value)
  for (let n = start; n <= end; n++) {
    const date = toDate(n)
    const ov = plan.dayOverrides[date]
    const weekend = isWeekend(n)
    const base = weekend ? plan.weekendDaily : plan.weekdayDaily
    const daily = ov?.daily ?? base
    let income = ov?.income ?? 0,
      expense = (ov?.expense ?? 0) + daily
    const events = plan.events.filter((e) => occurs(e, date, plan.startDate, n))
    for (const ev of events) {
      if (ev.type === "income") income += ev.amount
      else {
        expense += ev.amount
        if (ev.category === "Кредит" || ev.name.toLowerCase().includes("погашение")) debt -= ev.amount
        addCategory(ev.category || "Прочее", ev.amount)
      }
    }
    addCategory("Ежедневные", daily)
    cash += income - expense
    cumIncome += income
    cumExpense += expense
    min = Math.min(min, cash)
    max = Math.max(max, cash)
    if (cash < 0) badDays++
    const month = date.slice(0, 7)
    const m = months.get(month) ?? { month, income: 0, expense: 0 }
    m.income += income
    m.expense += expense
    months.set(month, m)
    rows.push({
      date,
      weekend,
      base,
      daily,
      income,
      expense,
      cash,
      creditDebt: debt,
      credit: -debt,
      events,
      note: ov?.note ?? "",
      cumIncome,
      cumExpense,
      running: cumIncome - cumExpense + plan.cashStart,
      status: cash < 0 ? "bad" : cash < 5000 ? "warn" : "ok",
    })
  }
  const distribution = [...categories]
    .filter(([, value]) => value > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([name, value]) => ({ name, value }))
  // Как в HTML, дополнительные расходы из правок дня не имеют категории.
  const categorized = distribution.reduce((sum, c) => sum + c.value, 0)
  // Метод наибольших остатков даёт целые доли с суммой ровно 100%.
  const shares = distribution.map((c) => (100 * c.value) / categorized)
  const percentages = shares.map(Math.floor)
  const left = 100 - percentages.reduce((s, n) => s + n, 0)
  shares
    .map((v, i) => ({ i, fraction: v - percentages[i] }))
    .sort((a, b) => b.fraction - a.fraction)
    .slice(0, left)
    .forEach(({ i }) => percentages[i]++)
  return {
    rows,
    months: [...months.values()],
    distribution: distribution.map((d, i) => ({ ...d, percent: percentages[i] })),
    categorized,
    income: cumIncome,
    expense: cumExpense,
    cash,
    debt,
    badDays,
    min,
    max,
    incomeCount: plan.events.filter((e) => e.type === "income").length,
    goals: plan.goals.map((g) => goalProgress(g, rows[dayNumber(g.date) - start]?.cash)),
  }
}
export interface Day {
  date: string
  weekend: boolean
  base: number
  daily: number
  income: number
  expense: number
  cash: number
  creditDebt: number
  credit: number
  events: Operation[]
  note: string
  cumIncome: number
  cumExpense: number
  running: number
  status: "ok" | "warn" | "bad"
}
interface Month {
  month: string
  income: number
  expense: number
}
export type Forecast = ReturnType<typeof simulate>

export function goalProgress(goal: Goal, balance?: number) {
  const achieved = balance !== undefined && balance >= goal.amount
  const percent = achieved
    ? 100
    : balance === undefined || goal.amount <= 0
      ? 0
      : Math.max(0, (100 * balance) / goal.amount)
  return { goal, balance, percent, achieved }
}

export function timeline(plan: Plan, rows: Day[]) {
  const entries = [
    { date: plan.startDate, name: "Начало планирования", type: "start" as const },
    ...plan.events.flatMap((e) => (e.recur === "once" && e.date ? [{ ...e, date: e.date }] : [])),
    ...plan.goals.map((g) => ({ ...g, type: "goal" as const })),
  ]
  const start = dayNumber(plan.startDate)
  return entries
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((entry) => ({ entry, balance: rows[dayNumber(entry.date) - start]?.cash }))
}

export function groupDays(rows: Day[], group: "day" | "week" | "month") {
  if (group === "day") return rows
  return rows.filter(
    (d, i) =>
      i === 0 ||
      i === rows.length - 1 ||
      (group === "week" ? i % 7 === 0 : rows[i + 1].date.slice(0, 7) !== d.date.slice(0, 7)),
  )
}

export function sparkSeries(rows: Day[], field: "income" | "expense" | "creditDebt") {
  const step = Math.ceil(rows.length / 15)
  const series: number[] = []
  for (let i = 0; i < rows.length; i += step) {
    const part = rows.slice(i, i + step)
    series.push(
      field === "creditDebt" ? part.at(-1)!.creditDebt : part.reduce((s, d) => s + d[field], 0),
    )
  }
  if (series.length === 1) series.push(series[0])
  return series
}
