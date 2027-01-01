import { useState } from "react"
import { useSearchParams } from "react-router-dom"
import { ArrowDownLeft, ArrowUpRight, Pencil, Trash2, Plus, ArrowLeftRight } from "lucide-react"
import { motion } from "framer-motion"
import { Button, IconButton } from "@/components/ui/button"
import { Card, Empty, rise, stagger } from "@/components/ui/display"
import { Actions, Field, MoneyField, Segments } from "@/components/ui/fields"
import { Dialog } from "@/components/ui/dialog"
import { frequencies, categories, upsert, type Kind, type Operation } from "@/core/model"
import { rangeLabel, shortDate } from "@/core/dates"
import { rub, uid } from "@/lib/utils"
import { newOperation, openModal, savePlan, usePlan } from "@/store"

const filters = [
  ["all", "Все"],
  ["income", "Доходы"],
  ["expense", "Расходы"],
] as const
function remove(item: Operation) {
  openModal({
    type: "confirm",
    title: "Удалить операцию?",
    description: "«" + item.name + "» будет удалена из всего плана.",
    action: "Удалить",
    onConfirm: () => {
      const plan = usePlan.getState().plan
      savePlan({ ...plan, events: plan.events.filter((e) => e.id !== item.id) }, "Операция удалена")
    },
  })
}
export function Operations() {
  const plan = usePlan((s) => s.plan)
  const [params, setParams] = useSearchParams()
  const kind = filters.find(([key]) => key === params.get("type"))?.[0] ?? "all"
  const list = plan.events.filter((e) => kind === "all" || e.type === kind)
  return (
    <Card>
      <div className="card-heading wrap">
        <Segments
          items={filters}
          label="Тип операции"
          value={kind}
          change={(v) => setParams(v === "all" ? {} : { type: v })}
        />
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => newOperation("income")}>
            <Plus size={16} className="positive" />
            Доход
          </Button>
          <Button size="sm" variant="outline" onClick={() => newOperation("expense")}>
            <Plus size={16} className="negative" />
            Расход
          </Button>
        </div>
      </div>
      {!list.length ? (
        <Empty icon={ArrowLeftRight} title="Операций пока нет">
          <Button onClick={() => newOperation(kind === "income" ? kind : "expense")}>
            Добавить операцию
          </Button>
        </Empty>
      ) : (
        <motion.ul key={kind} variants={stagger} initial="hidden" animate="visible">
          {list.map((e) => {
            const inc = e.type === "income"
            const edit = () => openModal({ type: "operation", kind: e.type, item: e })
            return (
              <motion.li key={e.id} variants={list.length < 15 ? rise : undefined} className="record">
                <button type="button" onClick={edit} className="record-body">
                  <span className={"tile " + (inc ? "green" : "coral")}>
                    {inc ? <ArrowDownLeft /> : <ArrowUpRight />}
                  </span>
                  <span className="grid gap-1">
                    <strong>{e.name}</strong>
                    <span className="muted">
                      {[
                        e.category,
                        frequencies[e.recur],
                        e.recur === "monthly" ? e.dayOfMonth + "-го числа" : "",
                        e.recur === "once"
                          ? shortDate(e.date!, true)
                          : rangeLabel(e.from || plan.startDate, e.to || plan.endDate),
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                    {e.note && <span className="muted">{e.note}</span>}
                  </span>
                  <strong className={inc ? "positive" : "negative"}>
                    {inc ? "+" : "−"}
                    {rub(e.amount)}
                  </strong>
                </button>
                <div className="flex">
                  <IconButton label={"Изменить " + e.name} size="tiny" onClick={edit}>
                    <Pencil size={16} />
                  </IconButton>
                  <IconButton label={"Удалить " + e.name} size="tiny" onClick={() => remove(e)}>
                    <Trash2 size={16} />
                  </IconButton>
                </div>
              </motion.li>
            )
          })}
        </motion.ul>
      )}
    </Card>
  )
}

export function OperationForm({
  kind: initial,
  item,
  date,
}: {
  kind: Kind
  item?: Operation
  date?: string
}) {
  const plan = usePlan((s) => s.plan)
  const [kind, setKind] = useState(initial)
  const [recur, setRecur] = useState<Operation["recur"]>(item?.recur ?? "once")
  const [from, setFrom] = useState(item?.from || plan.startDate)
  const [to, setTo] = useState(item?.to || plan.endDate)
  const [when, setWhen] = useState(item?.date || date || plan.startDate)
  const [dom, setDom] = useState(String(item?.dayOfMonth ?? 1))
  const cats = Array.from(
    new Set([...categories[kind], ...(kind === initial && item?.category ? [item.category] : [])]),
  ).sort((a, b) => a.localeCompare(b, "ru"))
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const value: Operation = {
      id: item?.id ?? uid(),
      type: kind,
      name: String(fd.get("name")).trim(),
      amount: Number(fd.get("amount")),
      category: String(fd.get("category")),
      note: String(fd.get("note")),
      recur,
      ...(recur === "once"
        ? { date: when }
        : {
            from: item && !item.from && from === plan.startDate ? undefined : from,
            to: item && !item.to && to === plan.endDate ? undefined : to,
            ...(recur === "monthly" ? { dayOfMonth: Number(dom) } : {}),
          }),
    }
    savePlan({ ...plan, events: upsert(plan.events, value) }, "Операция сохранена")
  }
  return (
    <Dialog title={item ? "Изменить операцию" : "Новая операция"} onClose={() => openModal(null)}>
      <form onSubmit={submit} className="form">
        <Segments
          label="Вид операции"
          items={[
            ["expense", "Расход"],
            ["income", "Доход"],
          ]}
          value={kind}
          change={setKind}
        />
        <Field
          label="Название"
          name="name"
          defaultValue={item?.name}
          placeholder={kind === "income" ? "Например, зарплата" : "Например, аренда"}
          pattern=".*\S.*"
        />
        <div className="form-pair">
          <MoneyField label="Сумма, ₽" name="amount" min="0.01" defaultValue={item?.amount} />
          <label className="field">
            <span>Категория</span>
            <select
              name="category"
              key={kind}
              defaultValue={
                (kind === initial && item?.category) || (kind === "expense" ? "Прочее" : "Зарплата")
              }
              className="field-input"
            >
              {cats.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="form-pair">
          <label className="field">
            <span>Повторение</span>
            <select
              value={recur}
              className="field-input"
              onChange={(e) => setRecur(e.target.value as Operation["recur"])}
            >
              {Object.entries(frequencies).map(([v, label]) => (
                <option key={v} value={v}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          {recur === "once" && (
            <Field type="date" label="Дата" value={when} onChange={(e) => setWhen(e.target.value)} />
          )}
          {recur === "monthly" && (
            <Field
              type="number"
              label="День месяца"
              min={1}
              max={31}
              value={dom}
              onChange={(e) => setDom(e.target.value)}
            />
          )}
        </div>
        {recur !== "once" && (
          <div className="form-pair">
            <Field type="date" label="Начало" value={from} onChange={(e) => setFrom(e.target.value)} />
            <Field
              type="date"
              label="Конец"
              min={from}
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </div>
        )}
        <Field
          label="Комментарий"
          name="note"
          placeholder="Необязательно"
          required={false}
          defaultValue={item?.note}
        />
        <Actions remove={item ? () => remove(item) : undefined} />
      </form>
    </Dialog>
  )
}
