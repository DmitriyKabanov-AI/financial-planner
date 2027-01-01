import { Dialog } from "@/components/ui/dialog"
import { Actions, Field, MoneyField } from "@/components/ui/fields"
import { shortDate, weekName } from "@/core/dates"
import type { Override } from "@/core/model"
import { rub } from "@/lib/utils"
import { openModal, savePlan, usePlan } from "@/store"

export function DayForm({ date }: { date: string }) {
  const plan = usePlan((s) => s.plan)
  const day = usePlan((s) => s.forecast.rows.find((r) => r.date === date))!
  const current = plan.dayOverrides[date]
  function update(value: Override) {
    const dayOverrides = { ...plan.dayOverrides }
    const clear = !Object.keys(value).length
    if (clear) delete dayOverrides[date]
    else dayOverrides[date] = value
    savePlan({ ...plan, dayOverrides }, clear ? "Правки дня сброшены" : "День обновлён")
  }
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    update({
      ...(fd.get("daily") !== "" ? { daily: Number(fd.get("daily")) } : {}),
      ...(Number(fd.get("income")) ? { income: Number(fd.get("income")) } : {}),
      ...(Number(fd.get("expense")) ? { expense: Number(fd.get("expense")) } : {}),
      ...(fd.get("note") ? { note: String(fd.get("note")) } : {}),
    })
  }
  return (
    <Dialog title={weekName(date) + ", " + shortDate(date, true)} onClose={() => openModal(null)}>
      <form className="form" onSubmit={submit}>
        <div className="grid gap-2 rounded-xl bg-accent p-4">
          <div className="flex justify-between">
            <b>Баланс на конец дня</b>
            <b>{rub(day.cash)}</b>
          </div>
          {day.events.length ? (
            day.events.map((e) => (
              <div key={e.id} className="flex justify-between gap-2">
                <span>{e.name}</span>
                <strong className={e.type === "income" ? "positive" : "negative"}>
                  {e.type === "income" ? "+" : "−"}
                  {rub(e.amount)}
                </strong>
              </div>
            ))
          ) : (
            <p className="muted">Нет запланированных операций</p>
          )}
        </div>
        <MoneyField
          label="Ежедневная трата, ₽"
          name="daily"
          required={false}
          defaultValue={current?.daily}
          placeholder={"По умолчанию " + rub(day.base) + (day.weekend ? " · выходной" : " · будни")}
        />
        <div className="form-pair">
          <MoneyField
            label="Разовый доход, ₽"
            name="income"
            required={false}
            defaultValue={current?.income}
          />
          <MoneyField
            label="Разовый расход, ₽"
            name="expense"
            required={false}
            defaultValue={current?.expense}
          />
        </div>
        <Field
          label="Заметка"
          name="note"
          required={false}
          defaultValue={current?.note}
          placeholder="Необязательно"
        />
        <Actions removeLabel="Сбросить" remove={current ? () => update({}) : undefined} />
      </form>
    </Dialog>
  )
}
