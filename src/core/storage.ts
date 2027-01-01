import { demoPlan } from "./demo"
import { emptyPlan, type Plan } from "./model"
import { parsePlan, storageKey } from "./transfer"

export function readPlan(year: number, read: () => string | null) {
  let raw: string | null = null
  try {
    raw = read()
    return { plan: raw === null ? demoPlan(year) : parsePlan(raw, emptyPlan(2026)), recovery: null }
  } catch {
    // Никогда не перезаписываем сломанное хранилище автоматически.
    return { plan: emptyPlan(year), recovery: { raw } }
  }
}
export function writePlan(plan: Plan, write: (key: string, data: string) => void) {
  write(storageKey, JSON.stringify(plan))
}
