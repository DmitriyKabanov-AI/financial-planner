import { useState } from "react"
import { Link } from "react-router-dom"
import { ArrowRight, Database, RefreshCw, RotateCcw, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/display"
import { Actions, Field, MoneyField } from "@/components/ui/fields"
import { Dialog } from "@/components/ui/dialog"
import { emptyPlan, type Plan } from "@/core/model"
import { demoPlan, legacySample } from "@/core/demo"
import { openModal, resetOverrides, savePlan, usePlan } from "@/store"

export function replacePlan(kind: "empty" | "demo" | "original") {
  const year = new Date().getFullYear()
  const clear = kind === "empty"
  openModal({
    type: "confirm",
    title: clear ? "Начать с чистого плана?" : "Загрузить демо-данные?",
    description:
      "Сохранённые операции, цели и настройки будут заменены. Если хотите их оставить, сначала экспортируйте JSON.",
    action: clear ? "Очистить данные" : "Загрузить",
    onConfirm: () => {
      savePlan(
        clear ? emptyPlan(year) : kind === "demo" ? demoPlan(year) : legacySample(),
        clear ? "Создан чистый план" : "Демо-данные загружены",
        true,
      )
    },
  })
}

function Period({ plan }: { plan: Plan }) {
  const [start, setStart] = useState(plan.startDate)
  return (
    <div className="form-pair">
      <Field
        type="date"
        name="start"
        label="Начало периода"
        value={start}
        onChange={(e) => setStart(e.target.value)}
      />
      <Field type="date" name="end" label="Конец периода" min={start} defaultValue={plan.endDate} />
    </div>
  )
}
function Daily({ plan }: { plan: Plan }) {
  return (
    <div className="form-pair">
      <Rate name="weekdayDaily" label="Будни, ₽ в день" current={plan.weekdayDaily} />
      <Rate name="weekendDaily" label="Выходные, ₽ в день" current={plan.weekendDaily} />
    </div>
  )
}
function Rate({ name, label, current }: { name: string; label: string; current: number }) {
  const [value, setValue] = useState(String(current))
  return (
    <div className="grid gap-3">
      <MoneyField
        step={1}
        label={label}
        name={name}
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
      <input
        type="range"
        min={0}
        step={100}
        max={10000}
        aria-label={"Ползунок · " + label}
        value={value || 0}
        onChange={(e) => setValue(e.target.value)}
      />
    </div>
  )
}
function submit(e: React.FormEvent<HTMLFormElement>) {
  e.preventDefault()
  const fd = new FormData(e.currentTarget)
  const plan = usePlan.getState().plan
  savePlan(
    {
      ...plan,
      startDate: String(fd.get("start") ?? plan.startDate),
      endDate: String(fd.get("end") ?? plan.endDate),
      cashStart: Number(fd.get("cash") ?? plan.cashStart),
      creditStart: Number(fd.get("credit") ?? plan.creditStart),
      weekdayDaily: Number(fd.get("weekdayDaily") ?? plan.weekdayDaily),
      weekendDaily: Number(fd.get("weekendDaily") ?? plan.weekendDaily),
    },
    "Настройки сохранены",
  )
}

export function QuickSettings({ daily }: { daily: boolean }) {
  const plan = usePlan((s) => s.plan)
  return (
    <Dialog title={daily ? "Ежедневные траты" : "Период планирования"} onClose={() => openModal(null)}>
      <form className="form" onSubmit={submit}>
        {daily ? <Daily plan={plan} /> : <Period plan={plan} />}
        <Actions submit="Применить" />
      </form>
    </Dialog>
  )
}

export function Settings() {
  const p = usePlan((s) => s.plan)
  return (
    <div className="content-grid">
      <Card>
        <form
          className="form"
          onSubmit={submit}
          key={[p.startDate, p.endDate, p.weekdayDaily, p.weekendDaily, p.cashStart, p.creditStart].join(
            "/",
          )}
        >
          <h2>Параметры плана</h2>
          <Period plan={p} />
          <div className="form-pair">
            <MoneyField
              name="cash"
              min={undefined}
              label="Начальный баланс, ₽"
              defaultValue={p.cashStart}
            />
            <MoneyField
              name="credit"
              min={undefined}
              label="Сумма долга, ₽"
              defaultValue={p.creditStart}
            />
          </div>
          <hr />
          <h2>Ежедневные траты</h2>
          <Daily plan={p} />
          <p className="muted">
            Для отдельного дня сумму можно изменить в календаре. Ноль отменит ежедневную трату только на
            этот день.
          </p>
          <div>
            <Button type="submit">Сохранить настройки</Button>
          </div>
        </form>
      </Card>
      <div className="grid content-start gap-5">
        <Card className="form">
          <h2>Данные плана</h2>
          <Link to="/transfer" className="sub-link">
            <Database size={17} />
            Экспорт и импорт <ArrowRight size={16} />
          </Link>
          <p className="muted">
            План хранится только в этом браузере. Для переноса или резервной копии скачайте JSON.
          </p>
          <Button variant="outline" onClick={() => savePlan(p, "План пересчитан")}>
            <RefreshCw size={17} />
            Пересчитать
          </Button>
          <Button variant="outline" onClick={() => replacePlan("demo")}>
            Загрузить демо-данные
          </Button>
          <Button variant="ghost" size="sm" onClick={() => replacePlan("original")}>
            Пример из HTML за 2026 год
          </Button>
        </Card>
        <Card className="form">
          <h2>Сброс данных</h2>
          <Button
            variant="outline"
            disabled={!Object.keys(p.dayOverrides).length}
            onClick={resetOverrides}
          >
            <RotateCcw size={16} />
            Сбросить правки дней
          </Button>
          <Button variant="remove" onClick={() => replacePlan("empty")}>
            <Trash2 size={16} />
            Очистить все данные
          </Button>
        </Card>
      </div>
    </div>
  )
}
