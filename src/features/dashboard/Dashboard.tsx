import { useId } from "react"
import { motion } from "framer-motion"
import {
  ArrowDownLeft,
  ArrowUpRight,
  CreditCard,
  Flag,
  Target,
  Wallet,
  type LucideIcon,
} from "lucide-react"
import { Link } from "react-router-dom"
import { Card, Amount, rise, stagger } from "@/components/ui/display"
import { shortDate } from "@/core/dates"
import { sparkSeries, timeline, type Day } from "@/core/forecast"
import { rub } from "@/lib/utils"
import { usePlan } from "@/store"
import { ExpensePanel, ForecastPanel, Monthly } from "./Charts"
import { Goals } from "@/features/goals/Goals"

function Sparkline({ rows, field }: { rows: Day[]; field: "income" | "expense" | "creditDebt" }) {
  const id = "spark" + useId().replaceAll(":", "")
  const series = sparkSeries(rows, field)
  const min = Math.min(...series),
    delta = Math.max(...series) - min
  const gap = 100 / (series.length - 1)
  let path = ""
  let last = 0
  series.forEach((v, i) => {
    const y = delta ? 32 - (27 * (v - min)) / delta : 22
    const mid = (i - 0.5) * gap
    path += i ? " C " + mid + "," + last + " " + mid + "," + y + " " + i * gap + "," + y : "M0," + y
    last = y
  })
  return (
    <svg className="spark" viewBox="0 0 100 44" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity=".22" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={path + " L100 44 L0 44Z"} fill={"url(#" + id + ")"} />
      <motion.path
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.52 }}
        d={path}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}
function Waves() {
  return (
    <svg className="waves" viewBox="0 0 300 145" preserveAspectRatio="none" aria-hidden="true">
      {Array.from({ length: 24 }, (_, i) => (
        <path
          key={i}
          d={
            "M 50 " +
            (174 + i * 2) +
            " C 126 " +
            (112 + i * 2) +
            " 195 " +
            (177 - i * 3) +
            " 227 " +
            (102 - i * 2.7) +
            " S 285 " +
            (17 + i * 1.6) +
            " 320 " +
            (-5 + i * 2.4)
          }
          fill="none"
          stroke="white"
          opacity={0.28 - i * 0.007}
          strokeWidth=".85"
        />
      ))}
    </svg>
  )
}
function Metrics() {
  const p = usePlan((s) => s.plan)
  const f = usePlan((s) => s.forecast)
  const cards: [string, number, string, LucideIcon, string, ("income" | "expense" | "creditDebt")?][] = [
    ["Итоговый баланс", f.cash, "на " + shortDate(p.endDate, true), Wallet, "main"],
    ["Доходы", f.income, "за период", ArrowDownLeft, "green", "income"],
    ["Расходы", f.expense, "за период", ArrowUpRight, "coral", "expense"],
    [
      f.debt < 0 ? "Переплата" : "Долг по кредиту",
      Math.abs(f.debt),
      f.debt === 0 ? "погашен" : "на конец периода",
      CreditCard,
      "purple",
      "creditDebt",
    ],
  ]
  return (
    <motion.div className="metrics" variants={stagger}>
      {cards.map(([name, value, caption, Icon, tone, field]) => (
        <Card key={tone} className={"metric metric-" + tone}>
          {field ? <Sparkline rows={f.rows} field={field} /> : <Waves />}
          <h2>
            <span className={"tile " + tone}>
              <Icon size={19} />
            </span>
            {name}
          </h2>
          <strong className={rub(value).length > 12 ? "long" : ""}>
            <Amount value={value} />
          </strong>
          <p>{caption}</p>
        </Card>
      ))}
    </motion.div>
  )
}

function Timeline() {
  const p = usePlan((s) => s.plan)
  const f = usePlan((s) => s.forecast)
  return (
    <Card className="timeline">
      <div className="card-heading wrap">
        <h2>Ключевые события</h2>
        <div className="flex items-center flex-wrap gap-4">
          <Link className="muted hover:underline" to="/operations?type=income">
            Доходов · {f.incomeCount}
          </Link>
          <Link className="muted hover:underline" to="/operations?type=expense">
            Расходов · {p.events.length - f.incomeCount}
          </Link>
          <Link to="/operations" className="sub-link">
            Все операции · {p.events.length} <ArrowUpRight size={16} />
          </Link>
        </div>
      </div>
      <ul>
        {timeline(p, f.rows).map(({ entry, balance }, i) => {
          const Icon = { start: Flag, income: ArrowDownLeft, expense: ArrowUpRight, goal: Target }[
            entry.type
          ]
          const color = { start: "blue", income: "green", expense: "coral", goal: "purple" }[entry.type]
          return (
            <motion.li className="moment" key={i} variants={rise}>
              <time>{shortDate(entry.date, true)}</time>
              <span className={"tile " + color}>
                <Icon size={18} />
              </span>
              <div>
                <strong>{entry.name}</strong>
                <p className="muted">
                  {entry.type === "start"
                    ? "Баланс " + rub(p.cashStart) + " · Долг " + rub(p.creditStart)
                    : entry.type === "goal"
                      ? "Цель · " + rub(entry.amount)
                      : [entry.category, entry.note].filter(Boolean).join(" · ")}
                </p>
              </div>
              <span className="text-right">
                {(entry.type === "income" || entry.type === "expense") && (
                  <strong className={entry.type === "income" ? "positive" : "negative"}>
                    {entry.type === "income" ? "+" : "−"}
                    {rub(entry.amount)}
                  </strong>
                )}
                {balance !== undefined && <span className="muted block">Баланс {rub(balance)}</span>}
              </span>
            </motion.li>
          )
        })}
      </ul>
    </Card>
  )
}

export default function Dashboard() {
  const months = usePlan((s) => s.forecast.months)
  return (
    <motion.div variants={stagger} initial="hidden" animate="visible" className="dashboard">
      <Metrics />
      <div className="dash-grid">
        <ForecastPanel />
        <ExpensePanel />
        <Monthly months={months} />
        <Goals preview />
      </div>
      <Timeline />
    </motion.div>
  )
}
