import { useState } from "react"
import { useSearchParams } from "react-router-dom"
import { motion } from "framer-motion"
import { CalendarDays, Pencil, RotateCcw } from "lucide-react"
import { Button, IconButton } from "@/components/ui/button"
import { Card, Empty } from "@/components/ui/display"
import { localToday, monthTitle, shortDate, weekName } from "@/core/dates"
import { fmt, rub } from "@/lib/utils"
import { openModal, resetOverrides, usePlan } from "@/store"
import { ForecastGraph } from "@/features/dashboard/Charts"

const filters = [
  ["all", "Все дни"],
  ["events", "С событиями"],
  ["bad", "Проблемные · до 5 000 ₽"],
  ["negative", "Только в минусе"],
]
export default function Calendar() {
  const { rows, months } = usePlan((s) => s.forecast)
  const overrides = usePlan((s) => s.plan.dayOverrides)
  const [params, setParams] = useSearchParams()
  const [limit, setLimit] = useState(62)
  const filter = params.get("filter") || "all"
  const month = months.find((m) => m.month === params.get("month"))?.month || ""
  function change(key: string, v: string) {
    const next = new URLSearchParams(params)
    if (v) next.set(key, v)
    else next.delete(key)
    setParams(next, { replace: true })
    setLimit(62)
  }
  const visible = rows.filter(
    (d) =>
      (!month || d.date.startsWith(month)) &&
      (filter === "bad"
        ? d.status !== "ok"
        : filter === "negative"
          ? d.status === "bad"
          : filter === "events"
            ? d.events.length > 0 || !!overrides[d.date]
            : true),
  )
  const today = localToday()
  return (
    <div className="grid gap-5">
      <Card className="forecast-panel">
        <ForecastGraph rows={rows} calendar />
      </Card>
      <Card className="calendar">
        <div className="card-heading wrap">
          <h2>
            По дням{" "}
            <span className="muted">
              {visible.length} из {rows.length}
            </span>
          </h2>
          <div className="flex flex-wrap gap-2">
            <select
              className="field-input"
              aria-label="Месяц"
              value={month}
              onChange={(e) => change("month", e.target.value)}
            >
              <option value="">Весь период</option>
              {months.map((m) => (
                <option value={m.month} key={m.month}>
                  {monthTitle(m.month)}
                </option>
              ))}
            </select>
            <select
              className="field-input"
              aria-label="Фильтр дней"
              value={filter}
              onChange={(e) => change("filter", e.target.value)}
            >
              {filters.map(([v, title]) => (
                <option key={v} value={v}>
                  {title}
                </option>
              ))}
            </select>
            <Button
              size="sm"
              variant="ghost"
              onClick={resetOverrides}
              disabled={!Object.keys(overrides).length}
            >
              <RotateCcw size={15} />
              Сбросить правки
            </Button>
          </div>
        </div>
        {visible.length ? (
          <div className="day-list">
            <div className="day-grid day-head">
              {[
                "Дата",
                "Доход",
                "Расход",
                "В день",
                "Баланс",
                "Долг",
                "Нараст. итог",
                "События и заметки",
                "",
              ].map((title) => (
                <span key={title}>{title}</span>
              ))}
            </div>
            {visible.slice(0, limit).map((d, i) => {
              const edit = () => openModal({ type: "day", date: d.date })
              return (
                <motion.div
                  key={d.date}
                  className={"day-grid day-row " + d.status + (d.date === today ? " today" : "")}
                  initial={i < 10 ? { opacity: 0, y: 4 } : false}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.18, delay: Math.min(i, 10) * 0.02 }}
                  onClick={edit}
                >
                  <span className="day-date">
                    <b>{shortDate(d.date)}</b>
                    <small className={d.weekend ? "text-primary" : "muted"}>
                      {weekName(d.date)}
                      {d.date === today ? " · сегодня" : " · " + d.date.slice(0, 4)}
                    </small>
                  </span>
                  <span className={d.income ? "positive" : "muted"}>
                    {d.income ? "+" + fmt(d.income) : "—"}
                  </span>
                  <span className="negative">−{fmt(d.expense)}</span>
                  <span
                    className={overrides[d.date]?.daily !== undefined ? "text-primary" : "muted"}
                    data-label="В день"
                  >
                    {fmt(d.daily)}
                    {overrides[d.date]?.daily !== undefined ? " •" : ""}
                  </span>
                  <b className="balance">{rub(d.cash)}</b>
                  <span className={d.creditDebt > 0 ? "negative" : "positive"} data-label="Долг">
                    {fmt(d.creditDebt)}
                  </span>
                  <span className="muted" data-label="Итого">
                    {fmt(d.running)}
                  </span>
                  <span className="day-details">
                    {d.events.map((e) => (
                      <span
                        key={e.id}
                        title={e.name + " · " + rub(e.amount)}
                        className={e.type === "expense" ? "negative" : "positive"}
                      >
                        {e.name}
                      </span>
                    ))}
                    {d.note && <span className="muted">{d.note}</span>}
                  </span>
                  <IconButton
                    label={"Изменить " + shortDate(d.date, true)}
                    size="tiny"
                    onClick={(e) => {
                      e.stopPropagation()
                      edit()
                    }}
                  >
                    <Pencil size={15} />
                  </IconButton>
                </motion.div>
              )
            })}
          </div>
        ) : (
          <Empty icon={CalendarDays} title="Дней по этому фильтру нет">
            <Button variant="outline" onClick={() => setParams({})}>
              Показать весь период
            </Button>
          </Empty>
        )}
        {visible.length > limit && (
          <div className="mt-4 text-center">
            <Button variant="outline" onClick={() => setLimit((n) => n + 62)}>
              Показать ещё · {limit} из {visible.length}
            </Button>
          </div>
        )}
      </Card>
    </div>
  )
}
