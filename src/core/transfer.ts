import { weekName } from "./dates"
import { planSchema, type Plan } from "./model"
import type { Day } from "./forecast"

export const storageKey = "finplan_v2"
export function parsePlan(raw: string, base: Plan): Plan {
  let data: unknown
  try {
    data = JSON.parse(raw.replace(/^\uFEFF/, ""))
  } catch {
    throw new Error("Не удалось прочитать JSON. Проверьте содержимое файла.")
  }
  if (
    !data ||
    typeof data !== "object" ||
    Array.isArray(data) ||
    !Object.keys(data).some(
      (k) => k === "defaultDaily" || (Object.hasOwn(planSchema.shape, k) && k !== "demo"),
    )
  )
    throw new Error("В JSON нет данных финансового плана.")
  const source = data as Record<string, unknown>
  const merged = { ...base, ...source, demo: source.demo }
  if (source.defaultDaily !== undefined) {
    if (source.weekdayDaily === undefined) Object.assign(merged, { weekdayDaily: source.defaultDaily })
    if (source.weekendDaily === undefined) Object.assign(merged, { weekendDaily: source.defaultDaily })
  }
  const parsed = planSchema.safeParse(merged)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    throw new Error(
      issue.code === "custom" ? issue.message : "Проверьте поле «" + issue.path.join(".") + "» в JSON.",
    )
  }
  return parsed.data
}

export function asJSON(plan: Plan) {
  return JSON.stringify(plan, null, 2)
}

function noteField(text: string) {
  // Текст заметки не должен становиться формулой при открытии CSV в таблице.
  const safe = /^\s*[=+@-]/.test(text) ? "'" + text : text
  return /[",\r\n]/.test(safe) ? '"' + safe.replaceAll('"', '""') + '"' : safe
}
export function asCSV(rows: Day[]) {
  const header = "\uFEFFДата,День недели,Доход,Расход,В день,Баланс,Нарастающий итог,Заметка\n"
  return (
    header +
    rows
      .map((r) =>
        [
          r.date,
          weekName(r.date),
          r.income,
          r.expense,
          r.daily,
          r.cash,
          r.running,
          noteField(r.note),
        ].join(","),
      )
      .join("\n")
  )
}
export function download(data: string, extension: "json" | "csv") {
  const type = extension === "csv" ? "text/csv;charset=utf-8" : "application/json"
  const link = document.createElement("a")
  link.href = URL.createObjectURL(new Blob([data], { type }))
  link.download = "finplan." + extension
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
