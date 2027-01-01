import { useState } from "react"
import { ChevronDown, FileJson, FileSpreadsheet, Trash2, Upload } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/display"
import { Actions, Field, MoneyField } from "@/components/ui/fields"
import { Dialog } from "@/components/ui/dialog"
import { emptyPlan, type Plan } from "@/core/model"
import { asCSV, asJSON, download } from "@/core/transfer"
import { ImportFields } from "@/features/transfer/Transfer"
import { openModal, savePlan, usePlan } from "@/store"

export function confirmClearPlan() {
  openModal({
    type: "confirm",
    title: "Начать с чистого плана?",
    description:
      "Операции, цели и правки дней будут удалены, а настройки сброшены. Если хотите сохранить план, сначала экспортируйте JSON.",
    action: "Очистить данные",
    onConfirm: () => savePlan(emptyPlan(new Date().getFullYear()), "Создан чистый план", true),
  })
}

function PlanData() {
  const plan = usePlan((s) => s.plan)
  const rows = usePlan((s) => s.forecast.rows)
  const [importing, setImporting] = useState(false)
  return (
    <Card className="form">
      <h2>Данные плана</h2>
      <p className="muted">
        План хранится только в этом браузере. Для резервной копии используйте JSON, для работы с
        календарём в таблицах — CSV.
      </p>
      <Button
        variant="outline"
        aria-expanded={importing}
        aria-controls="plan-import"
        onClick={() => setImporting(!importing)}
      >
        <Upload size={17} />
        Импорт JSON
        <ChevronDown size={16} className={importing ? "rotate-180" : ""} />
      </Button>
      <div id="plan-import" hidden={!importing}>
        {importing && (
          <div className="form">
            <ImportFields onImported={() => setImporting(false)} />
          </div>
        )}
      </div>
      <Button variant="outline" onClick={() => download(asJSON(plan), "json")}>
        <FileJson size={17} />
        Экспорт JSON
      </Button>
      <Button variant="outline" onClick={() => download(asCSV(rows), "csv")}>
        <FileSpreadsheet size={17} />
        Экспорт CSV
      </Button>
      <hr />
      <Button variant="remove" onClick={confirmClearPlan}>
        <Trash2 size={16} />
        Удалить все данные
      </Button>
    </Card>
  )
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
      <PlanData />
    </div>
  )
}
