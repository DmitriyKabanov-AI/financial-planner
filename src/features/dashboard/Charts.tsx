import { groupDays } from "@/core/forecast"
import { useId, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Dot,
  Pie,
  PieChart,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  usePlotArea,
  useYAxisScale,
} from "recharts"
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  ChartNoAxesCombined,
  ChevronDown,
  CircleAlert,
  CircleCheck,
  CreditCard,
  PieChart as PieIcon,
} from "lucide-react"
import type { Day, Forecast } from "@/core/forecast"
import { monthTitle, shortDate } from "@/core/dates"
import { axisMoney, rub } from "@/lib/utils"
import { Card, Empty } from "@/components/ui/display"
import { Segments } from "@/components/ui/fields"
import { Menu } from "@/components/ui/menu"
import { Button } from "@/components/ui/button"
import { usePlan } from "@/store"

const ticks = { fill: "var(--muted-foreground)", fontSize: 12 }
const grid = { stroke: "var(--grid)", strokeDasharray: "4 5", vertical: false }
const groups = [
  ["day", "День"],
  ["week", "Неделя"],
  ["month", "Месяц"],
] as const
type Group = (typeof groups)[number][0]

const green = "var(--green)"
const red = "var(--red)"
const purple = "var(--purple)"
const balanceColor = (cash: number) => (cash < 0 ? red : green)
const zeroBalance = (day: Day) => (day.cash === 0 ? 0 : null)

function debtChart(rows: Day[], creditStart: number) {
  if (creditStart !== 0) {
    return {
      start: Math.max(0, creditStart),
      days: rows.map((day) => (day.creditDebt < 0 ? { ...day, creditDebt: 0 } : day)),
    }
  }

  // На конец дня долг равен сумме платежей, которые ещё предстоят.
  // Обходим все даты до группировки, включая платежи между точками графика.
  const days = rows.slice()
  let due = 0
  for (let i = rows.length - 1; i >= 0; i--) {
    const day = rows[i]
    days[i] = { ...day, creditDebt: due }
    for (const event of day.events) {
      if (event.type !== "expense" || event.recur !== "monthly") continue
      const category = event.category?.trim().toLowerCase()
      if (category === "кредит" || category === "долг") due += event.amount
    }
  }
  return { start: due, days }
}

function BalanceGradients({ id }: { id: string }) {
  const plot = usePlotArea()
  const zero = useYAxisScale()?.(0)
  if (!plot?.height || zero == null) return null

  // Привязываем оба градиента к нулю шкалы, включая отступы и округление делений оси.
  const split = Math.max(0, Math.min(1, (zero - plot.y) / plot.height))
  const axis = { x1: 0, x2: 0, y1: plot.y, y2: plot.y + plot.height }
  return (
    <defs>
      <linearGradient id={id + "-line"} gradientUnits="userSpaceOnUse" {...axis}>
        <stop offset={split} stopColor={green} />
        <stop offset={split} stopColor={red} />
      </linearGradient>
      <linearGradient id={id} gradientUnits="userSpaceOnUse" {...axis}>
        <stop offset={0} stopColor={green} stopOpacity={0.26} />
        <stop offset={split} stopColor={green} stopOpacity={0.012} />
        <stop offset={split} stopColor={red} stopOpacity={0.012} />
        <stop offset={1} stopColor={red} stopOpacity={0.26} />
      </linearGradient>
    </defs>
  )
}

export function ForecastGraph({
  rows,
  calendar = false,
  children,
}: {
  rows: Day[]
  calendar?: boolean
  children?: React.ReactNode
}) {
  const [credit, setCredit] = useState(false)
  const [group, setGroup] = useState<Group>(calendar || rows.length < 45 ? "day" : "week")
  const creditStart = usePlan((s) => s.plan.creditStart)
  const debt = useMemo(() => (credit ? debtChart(rows, creditStart) : null), [credit, rows, creditStart])
  const data = useMemo(() => groupDays(debt?.days ?? rows, group), [debt, rows, group])
  const key = credit ? "creditDebt" : "cash"
  const id = "gradient" + useId().replaceAll(":", "") + group + key
  const mixed = !credit && data.some((d) => d.cash < 0) && data.some((d) => d.cash >= 0)
  const last = data.at(-1)!
  const stroke = credit ? purple : mixed ? "url(#" + id + "-line)" : balanceColor(last.cash)
  const reduce = useReducedMotion()
  const crossYear = data[0].date.slice(0, 4) !== last.date.slice(0, 4)
  const label = (d: string) => shortDate(d, crossYear)
  const duration = reduce ? 0 : 0.32
  return (
    <>
      <div className="card-heading wrap">
        <h2>
          <Menu
            align="start"
            trigger={
              <Button variant="ghost" size="sm" className="chart-switch">
                {credit ? "Долг по кредиту" : "Прогноз баланса"}
                <ChevronDown size={17} />
              </Button>
            }
            items={[
              { label: "Прогноз баланса", icon: ChartNoAxesCombined, action: () => setCredit(false) },
              { label: "Долг по кредиту", icon: CreditCard, action: () => setCredit(true) },
            ]}
          />
        </h2>
        <Segments items={groups} label="Шаг графика" value={group} change={setGroup} />
      </div>
      <div className={"forecast-plot" + (calendar ? " compact" : "")}>
        <AnimatePresence initial={false}>
          <motion.div
            key={group + key}
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, pointerEvents: "none" }}
            transition={{ duration }}
          >
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <AreaChart data={data} margin={{ top: 12, right: 14, left: 0, bottom: 3 }}>
                {credit ? (
                  <defs>
                    <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor={purple} stopOpacity={0.26} />
                      <stop offset="100%" stopColor={purple} stopOpacity={0.012} />
                    </linearGradient>
                  </defs>
                ) : (
                  <BalanceGradients id={id} />
                )}
                <CartesianGrid {...grid} />
                <XAxis
                  dataKey="date"
                  tickFormatter={label}
                  tick={ticks}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={28}
                  interval="preserveStartEnd"
                  tickMargin={12}
                />
                <YAxis
                  tick={ticks}
                  width={64}
                  axisLine={false}
                  tickLine={false}
                  tickMargin={8}
                  tickFormatter={axisMoney}
                  tickCount={6}
                />
                <ReferenceLine y={0} stroke="var(--border)" zIndex={0} />
                <Tooltip
                  cursor={{ stroke, strokeDasharray: "4 4" }}
                  isAnimationActive={false}
                  content={({ active, payload }) => {
                    const d = payload?.[0]?.payload as Day | undefined
                    return active && d ? (
                      <div className="tooltip">
                        <small>{shortDate(d.date, true)}</small>
                        <strong>{credit ? "Долг " + rub(d.creditDebt) : rub(d.cash)}</strong>
                      </div>
                    ) : null
                  }}
                />
                <Area
                  type="monotone"
                  dataKey={key}
                  stroke={stroke}
                  strokeWidth={3}
                  fill={"url(#" + id + ")"}
                  activeDot={({ cx, cy, payload }) => (
                    <Dot
                      cx={cx}
                      cy={cy}
                      r={5}
                      fill={credit ? purple : balanceColor(payload.cash)}
                      stroke="var(--card)"
                      strokeWidth={2}
                    />
                  )}
                  dot={false}
                  isAnimationActive={false}
                />
                {/* Закрашиваем нулевые участки целиком, иначе градиент делит линию пополам. */}
                {mixed && data.some((d) => d.cash === 0) && (
                  <Area
                    dataKey={zeroBalance}
                    fill="none"
                    stroke={green}
                    strokeWidth={3}
                    strokeLinecap="round"
                    dot={false}
                    activeDot={false}
                    tooltipType="none"
                    isAnimationActive={false}
                  />
                )}
                <ReferenceDot
                  x={last.date}
                  y={last[key]}
                  r={5}
                  fill={credit ? purple : balanceColor(last.cash)}
                  stroke="var(--card)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </motion.div>
        </AnimatePresence>
      </div>
      {children && (
        <div className="graph-footer-stack">
          <div className="graph-footer" style={{ visibility: credit ? "visible" : "hidden" }}>
            <span>
              Долг на начало периода <b>{rub(debt?.start ?? 0)}</b>
            </span>
          </div>
          <div className="graph-footer" style={{ visibility: credit ? "hidden" : "visible" }}>
            {children}
          </div>
        </div>
      )}
    </>
  )
}

export function ForecastPanel() {
  const f = usePlan((s) => s.forecast)
  return (
    <Card className="forecast-panel">
      <ForecastGraph rows={f.rows}>
        <span>
          <ArrowDown className="negative" size={16} /> Мин. <b>{rub(f.min)}</b>
        </span>
        <span>
          <ArrowUp className="positive" size={16} /> Макс. <b>{rub(f.max)}</b>
        </span>
        <Link to="/calendar?filter=negative" className={f.badDays ? "negative" : "positive"}>
          {f.badDays ? <CircleAlert size={16} /> : <CircleCheck size={16} />}
          {f.badDays ? "Дней в минусе — " + f.badDays : "Нет проблемных дней"}
        </Link>
      </ForecastGraph>
    </Card>
  )
}

const colors = [
  "#3865fa",
  "#8c68f6",
  "#23c4ac",
  "#ffb33f",
  "#ff737c",
  "#36b6ed",
  "#dc73cb",
  "#8493a8",
  "#5dc252",
  "#f98649",
]
export function ExpensePanel() {
  const f = usePlan((s) => s.forecast)
  const dist = f.distribution.map((v, i) => ({ ...v, fill: colors[i % colors.length] }))
  const reduce = useReducedMotion()
  return (
    <Card className="expense-panel">
      <div className="card-heading">
        <h2>Структура расходов</h2>
        <Link className="icon-link" to="/operations?type=expense" aria-label="Перейти к расходам">
          <ArrowUpRight size={19} />
        </Link>
      </div>
      {dist.length ? (
        <>
          <motion.div
            className="donut"
            initial={reduce ? false : { opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.36 }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={dist}
                  dataKey="value"
                  nameKey="name"
                  innerRadius="76%"
                  outerRadius="99%"
                  stroke="none"
                  paddingAngle={dist.length > 1 ? 2 : 0}
                  cornerRadius={4}
                  startAngle={90}
                  endAngle={-270}
                  isAnimationActive={false}
                />
                <Tooltip
                  isAnimationActive={false}
                  wrapperStyle={{ zIndex: 3 }}
                  content={({ active, payload }) =>
                    active && payload?.length ? (
                      <div className="tooltip">
                        <small>{payload[0].name}</small>
                        <strong>{rub(Number(payload[0].value))}</strong>
                      </div>
                    ) : null
                  }
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="donut-value">
              <span>{Math.abs(f.categorized - f.expense) < 0.001 ? "Всего" : "По категориям"}</span>
              <strong className={rub(f.categorized).length > 11 ? "small" : ""}>
                {rub(f.categorized)}
              </strong>
            </div>
          </motion.div>
          <ul className="distribution">
            {dist.map((d) => (
              <li key={d.name}>
                <span className="dot" style={{ background: d.fill }} />
                {d.name}
                <b>{rub(d.value)}</b>
                <span>{d.percent}%</span>
              </li>
            ))}
          </ul>
          {Math.abs(f.categorized - f.expense) > 0.001 && (
            <p className="muted">Без дополнительных расходов из правок дней.</p>
          )}
        </>
      ) : (
        <Empty icon={PieIcon} title="Нет расходов по категориям">
          <Link className="sub-link" to="/operations?type=expense">
            К расходам
          </Link>
        </Empty>
      )}
    </Card>
  )
}
export function Monthly({ months }: { months: Forecast["months"] }) {
  return (
    <Card className="monthly">
      <div className="card-heading wrap">
        <h2>Доходы и расходы</h2>
        <div className="legend">
          <span>
            <i className="dot green-dot" />
            Доходы
          </span>
          <span>
            <i className="dot coral-dot" />
            Расходы
          </span>
        </div>
      </div>
      <div className="bar-plot">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <BarChart data={months} barGap={5} margin={{ left: 0, right: 4, top: 10, bottom: 4 }}>
            <CartesianGrid {...grid} />
            <XAxis
              dataKey="month"
              tick={ticks}
              tickLine={false}
              axisLine={false}
              tickMargin={10}
              tickFormatter={(m) => monthTitle(m).slice(0, 3)}
            />
            <YAxis
              width={64}
              tick={ticks}
              tickLine={false}
              axisLine={false}
              tickFormatter={axisMoney}
              tickMargin={8}
            />
            <Tooltip
              isAnimationActive={false}
              cursor={{ fill: "var(--accent)" }}
              content={({ active, payload, label }) =>
                active && payload?.length ? (
                  <div className="tooltip">
                    <small>{monthTitle(String(label))}</small>
                    {payload.map((p) => (
                      <strong key={String(p.name)} style={{ color: p.color }}>
                        {p.name} {rub(Number(p.value))}
                      </strong>
                    ))}
                  </div>
                ) : null
              }
            />
            <Bar
              dataKey="income"
              name="Доходы"
              fill="var(--chart-green)"
              maxBarSize={24}
              radius={[5, 5, 0, 0]}
              isAnimationActive={false}
            />
            <Bar
              dataKey="expense"
              name="Расходы"
              fill="var(--chart-coral)"
              maxBarSize={24}
              radius={[5, 5, 0, 0]}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  )
}
