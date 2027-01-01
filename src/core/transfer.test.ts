import { expect, it } from "vitest"
import { emptyPlan } from "./model"
import { asCSV, asJSON, parsePlan } from "./transfer"
import { readPlan, writePlan } from "./storage"
import { demoPlan, legacySample } from "./demo"
import { simulate } from "./forecast"

const base = emptyPlan(2026)
it("мигрирует defaultDaily и сохраняет явные нули", () => {
  expect(parsePlan('{"defaultDaily":300,"weekendDaily":0}', base)).toMatchObject({
    weekdayDaily: 300,
    weekendDaily: 0,
  })
})
it("читает и пишет один и тот же ключ без обёрток", () => {
  const plan = legacySample()
  const data = new Map<string, string>()
  writePlan(plan, (k, v) => data.set(k, v))
  const raw = data.get("finplan_v2")!
  expect(readPlan(2027, () => raw).plan).toEqual(plan)
  expect(parsePlan(asJSON(demoPlan(2027)), base)).toEqual(demoPlan(2027))
})
it("возвращает испорченное содержимое для восстановления", () => {
  expect(readPlan(2027, () => "oops").recovery?.raw).toBe("oops")
  expect(readPlan(2027, () => null).plan.demo).toBe(true)
  expect(readPlan(2027, () => asJSON(base)).plan.demo).toBeUndefined()
})
it.each([
  "[]",
  "{}",
  "abc",
  '{"cashStart":"12"}',
  '{"startDate":"2026-02-29"}',
  '{"events":[{}]}',
  '{"startDate":"2027-01-01"}',
])("отклоняет некорректный план %s", (raw) => {
  expect(() => parsePlan(raw, base)).toThrow()
})
it("формирует совместимый CSV с BOM и экранированием заметок", () => {
  const { rows } = simulate({
    ...base,
    endDate: base.startDate,
    dayOverrides: { [base.startDate]: { note: 'Он сказал, "да"\nОК' } },
  })
  const csv = asCSV(rows)
  expect(csv.startsWith("\uFEFFДата,")).toBe(true)
  expect(csv).toContain('2026-01-01,Чт,0,1000,1000,-1000,-1000,"Он сказал, ""да""\nОК"')
  expect(asCSV([{ ...rows[0], note: "=1+2" }])).toContain("'=1+2")
})
