import { motion } from "framer-motion"
import { ArrowRight, Car, House, Laptop, Landmark, Pencil, Plane, Plus, Target } from "lucide-react"
import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Card, Empty, rise } from "@/components/ui/display"
import { Actions, Field, MoneyField } from "@/components/ui/fields"
import { Dialog } from "@/components/ui/dialog"
import { upsert, type Goal } from "@/core/model"
import { shortDate } from "@/core/dates"
import { rub, uid } from "@/lib/utils"
import { openModal, savePlan, usePlan } from "@/store"

const icons: Record<string, typeof Target> = {
  "🎯": Target,
  "💻": Laptop,
  "🏖": Plane,
  "✈️": Plane,
  "🏦": Landmark,
  "🚗": Car,
  "🏠": House,
}
export function Goals({ preview = false }: { preview?: boolean }) {
  const goals = usePlan((s) => s.forecast.goals)
  const add = () => openModal({ type: "goal" })
  return (
    <Card className="goals">
      <div className="card-heading">
        <h2>{preview ? "Финансовые цели" : "Мои цели"}</h2>
        {preview ? (
          <Link className="sub-link" to="/goals">
            Все цели <ArrowRight size={16} />
          </Link>
        ) : (
          goals.length > 0 && (
            <Button size="sm" onClick={add}>
              <Plus size={17} />
              Добавить цель
            </Button>
          )
        )}
      </div>
      {!goals.length ? (
        <Empty icon={Target} title="Целей пока нет">
          <Button variant="soft" onClick={add}>
            Добавить цель
          </Button>
        </Empty>
      ) : (
        goals.slice(0, preview ? 3 : undefined).map(({ goal: g, balance, percent, achieved }, i) => {
          const Icon = icons[g.icon || "🎯"]
          return (
            <motion.button
              type="button"
              key={g.id}
              variants={rise}
              whileTap={{ scale: 0.99 }}
              className="goal"
              onClick={() => openModal({ type: "goal", item: g })}
            >
              <span className={"tile " + ["blue", "purple", "green"][i % 3]}>
                {Icon ? <Icon size={20} /> : g.icon}
              </span>
              <span className="min-w-0 grow">
                <span className="flex items-center justify-between gap-3">
                  <strong>{g.name}</strong>
                  <span className="flex items-center gap-3 font-semibold">
                    {balance === undefined ? "—" : Math.floor(percent) + "%"}
                    {!preview && <Pencil size={15} />}
                  </span>
                </span>
                <span className="progress">
                  <motion.span
                    style={{
                      background: achieved
                        ? "var(--green)"
                        : i % 3 === 1
                          ? "var(--purple)"
                          : "var(--primary)",
                    }}
                    initial={{ width: 0 }}
                    animate={{ width: percent + "%" }}
                    transition={{ duration: 0.55 }}
                  />
                </span>
                <span className="muted flex flex-wrap justify-between gap-1">
                  <span>
                    {balance === undefined ? "Вне периода" : rub(balance)} из {rub(g.amount)}
                  </span>
                  <span>к {shortDate(g.date, true)}</span>
                </span>
                {!preview && (
                  <span className={"mt-2 block text-[13px] " + (achieved ? "positive" : "muted")}>
                    {balance === undefined
                      ? "Измените период планирования, чтобы увидеть прогноз"
                      : achieved
                        ? "По прогнозу цель будет достигнута"
                        : "Не хватает " + rub(g.amount - balance)}
                  </span>
                )}
              </span>
            </motion.button>
          )
        })
      )}
    </Card>
  )
}

export function GoalForm({ item }: { item?: Goal }) {
  const plan = usePlan((s) => s.plan)
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const goal = {
      id: item?.id ?? uid(),
      name: String(fd.get("name")).trim(),
      amount: Number(fd.get("amount")),
      icon: String(fd.get("icon")) || "🎯",
      date: String(fd.get("date")),
    }
    savePlan({ ...plan, goals: upsert(plan.goals, goal) }, "Цель сохранена")
  }
  return (
    <Dialog title={item ? "Изменить цель" : "Новая цель"} onClose={() => openModal(null)}>
      <form onSubmit={submit} className="form">
        <div className="grid grid-cols-[1fr_80px] gap-3">
          <Field
            label="Название цели"
            name="name"
            defaultValue={item?.name}
            placeholder="Например, отпуск"
            pattern=".*\S.*"
          />
          <Field
            label="Иконка"
            name="icon"
            defaultValue={item?.icon ?? "🎯"}
            required={false}
            maxLength={8}
          />
        </div>
        <div className="form-pair">
          <MoneyField label="Целевая сумма, ₽" name="amount" defaultValue={item?.amount} />
          <Field
            type="date"
            label="Дата достижения"
            name="date"
            defaultValue={item?.date ?? plan.endDate}
          />
        </div>
        <Actions
          remove={
            item
              ? () =>
                  openModal({
                    type: "confirm",
                    title: "Удалить цель?",
                    description: item.name,
                    action: "Удалить",
                    onConfirm: () =>
                      savePlan(
                        { ...plan, goals: plan.goals.filter((g) => g.id !== item.id) },
                        "Цель удалена",
                      ),
                  })
              : undefined
          }
        />
      </form>
    </Dialog>
  )
}
