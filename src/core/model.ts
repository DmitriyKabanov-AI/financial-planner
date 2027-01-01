import { z } from "zod"

const date = z.iso.date()
const maybeDate = date.or(z.literal("")).optional()
const money = z.number()
const item = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1),
  amount: money,
})

export const frequencies = {
  once: "Разово",
  daily: "Ежедневно",
  weekly: "Еженедельно",
  monthly: "Ежемесячно",
}
export const categories = {
  income: ["Зарплата", "Бонус", "Подработка", "Семья", "Прочее"],
  expense: ["Аренда", "ЖКХ", "Саморазвитие", "Транспорт", "Развлечения", "Кредит", "Прочее", "Доллары"],
}

const operation = item
  .extend({
    type: z.enum(["income", "expense"]),
    recur: z.enum(["once", "daily", "weekly", "monthly"]),
    category: z.string().optional(),
    note: z.string().optional(),
    date: maybeDate,
    dayOfMonth: z.int().min(1).max(31).optional(),
    from: maybeDate,
    to: maybeDate,
  })
  .refine((e) => e.recur !== "once" || !!e.date, "Укажите дату операции")
  .refine((e) => e.recur !== "monthly" || !!e.dayOfMonth, "Выберите день месяца")
  .refine((e) => e.recur === "once" || !e.from || !e.to || e.from <= e.to, "Проверьте период операции")
const goal = item.extend({ date, icon: z.string().optional() })
const override = z.object({
  daily: money.optional(),
  income: money.optional(),
  expense: money.optional(),
  note: z.string().optional(),
})
function uniqueIds(items: { id: string }[]) {
  return items.length === new Set(items.map((i) => i.id)).size
}
export const planSchema = z
  .object({
    startDate: date,
    endDate: date,
    cashStart: money,
    creditStart: money,
    weekdayDaily: money,
    weekendDaily: money,
    events: z.array(operation).refine(uniqueIds, "Повторяется ID операции"),
    goals: z.array(goal).refine(uniqueIds, "Повторяется ID цели"),
    dayOverrides: z.record(date, override),
    demo: z.boolean().optional(),
  })
  .refine((p) => p.startDate <= p.endDate, "Начало периода должно быть не позже конца")

export type Plan = z.infer<typeof planSchema>
export type Operation = z.infer<typeof operation>
export type Kind = Operation["type"]
export type Goal = z.infer<typeof goal>
export type Override = z.infer<typeof override>

export function emptyPlan(year: number): Plan {
  return {
    startDate: year + "-01-01",
    endDate: year + "-12-31",
    cashStart: 0,
    creditStart: 0,
    weekdayDaily: 1000,
    weekendDaily: 1500,
    events: [],
    goals: [],
    dayOverrides: {},
  }
}

export function upsert<T extends { id: string }>(items: T[], value: T) {
  return items.some((i) => i.id === value.id)
    ? items.map((i) => (i.id === value.id ? value : i))
    : [...items, value]
}
