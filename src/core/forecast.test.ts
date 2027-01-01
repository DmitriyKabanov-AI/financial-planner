import { describe, expect, it } from "vitest"
import { emptyPlan, type Plan, type Operation } from "./model"
import { groupDays, goalProgress, simulate, timeline } from "./forecast"
import { legacySample } from "./demo"

const base: Plan = {
  ...emptyPlan(2024),
  startDate: "2024-02-28",
  endDate: "2024-03-03",
  cashStart: 6000,
}
const event: Operation = {
  id: "1",
  name: "Тест",
  type: "expense",
  amount: 500,
  recur: "once",
  date: "2024-02-29",
}
describe("Календарный расчёт", () => {
  it("включает обе границы и 29 февраля, учитывает выходные и пороги статуса", () => {
    const f = simulate(base)
    expect(f.rows.map((r) => r.cash)).toEqual([5000, 4000, 3000, 1500, 0])
    expect(f.rows.map((r) => r.status)).toEqual(["ok", "warn", "warn", "warn", "warn"])
    expect(f.months.map((m) => m.expense)).toEqual([2000, 4000])
    expect(f.badDays).toBe(0)
  })
  it("не затирает нулевую трату, складывает события и ручные суммы", () => {
    const plan = {
      ...base,
      events: [event],
      dayOverrides: { "2024-02-29": { note: "тест", daily: 0, income: 120, expense: 200 } },
    }
    const snapshot = structuredClone(plan)
    const f = simulate(plan)
    expect(f.rows[1]).toMatchObject({ income: 120, expense: 700, cash: 4420, daily: 0, note: "тест" })
    expect(f.rows.at(-1)?.running).toBe(f.cash)
    expect(plan).toEqual(snapshot)
  })
  it("повторяет от исходной даты, даже если она раньше начала плана", () => {
    const f = simulate({ ...base, events: [{ ...event, recur: "weekly", from: "2024-02-16" }] })
    expect(f.rows.filter((d) => d.events.length).map((d) => d.date)).toEqual(["2024-03-01"])
  })
  it("пропускает 31-е в коротких месяцах", () => {
    const f = simulate({
      ...base,
      endDate: "2024-04-30",
      events: [{ ...event, recur: "monthly", dayOfMonth: 31 }],
    })
    expect(f.rows.filter((d) => d.events.length).map((d) => d.date)).toEqual(["2024-03-31"])
  })
  it("применяет ежедневное событие только в заданном интервале", () => {
    const f = simulate({
      ...base,
      events: [{ ...event, recur: "daily", type: "income", from: "2024-02-29", to: "2024-03-01" }],
    })
    expect(f.income).toBe(1000)
    expect(f.rows.map((d) => d.cumIncome)).toEqual([0, 500, 1000, 1000, 1000])
  })
  it.each([
    { category: "Кредит" },
    { name: "ПОГАШЕНИЕ карты" },
    { name: "Погашение", category: "Кредит" },
  ])("учитывает платёж один раз и сохраняет переплату %o", (details) => {
    const f = simulate({ ...base, creditStart: 200, events: [{ ...event, ...details }] })
    expect(f.debt).toBe(-300)
    expect(f.rows[1].credit).toBe(300)
    expect(f.cash).toBe(-500)
    expect(f.badDays).toBe(1)
  })
  it("не уменьшает долг для обычных расходов и доходов", () => {
    const f = simulate({
      ...base,
      creditStart: 200,
      events: [event, { ...event, id: "2", category: "Кредит", type: "income" }],
    })
    expect(f.debt).toBe(200)
  })
  it("воспроизводит итоги оригинального примера HTML", () => {
    const plan = legacySample()
    const f = simulate(plan)
    expect(f).toMatchObject({
      income: 770000,
      expense: 806000,
      cash: -36000,
      debt: -24000,
      min: -39500,
      max: 131000,
      badDays: 81,
    })
    expect(timeline(plan, f.rows)).toHaveLength(8)
    expect(f.goals[0].balance).toBe(71000)
  })
  it("считает цель по балансу на дату, включая цель с суммой 0", () => {
    const goal = legacySample().goals[1]
    expect(goalProgress(goal, 0)).toMatchObject({ percent: 100, achieved: true })
    expect(goalProgress(goal, -1).percent).toBe(0)
    expect(goalProgress(goal)).toMatchObject({ percent: 0, achieved: false, balance: undefined })
    expect(
      simulate({ ...base, goals: [{ ...goal, date: base.startDate, amount: 10000 }] }).goals[0].percent,
    ).toBe(50)
  })
})

it("сохраняет границы графика и округляет доли расходов до 100%", () => {
  const f = simulate(legacySample())
  expect(f.distribution.reduce((s, d) => s + d.percent, 0)).toBe(100)
  for (const mode of ["day", "week", "month"] as const) {
    const points = groupDays(f.rows, mode)
    expect(points[0]).toBe(f.rows[0])
    expect(points.at(-1)).toBe(f.rows.at(-1))
  }
})
