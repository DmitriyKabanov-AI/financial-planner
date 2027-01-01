import { create } from "zustand"
import { simulate, type Forecast } from "@/core/forecast"
import { planSchema, type Plan, type Kind, type Operation, type Goal } from "@/core/model"
import { readPlan, writePlan } from "@/core/storage"
import { storageKey } from "@/core/transfer"
import { localToday } from "@/core/dates"

export type Modal =
  | { type: "operation"; kind: Kind; item?: Operation; date?: string }
  | { type: "goal"; item?: Goal }
  | { type: "day"; date: string }
  | { type: "period" | "daily" }
  | { type: "confirm"; title: string; description: string; action: string; onConfirm: () => void }
interface State {
  plan: Plan
  forecast: Forecast
  recovery: { raw: string | null } | null
  modal: Modal | null
  open: (modal: Modal | null) => void
  toast: { message: string; error: boolean; id: number } | null
  notify: (message: string, error?: boolean) => void
  save: (plan: Plan, message: string, replace?: boolean) => boolean
  dark: boolean
  switchTheme: () => void
}
const initial = readPlan(new Date().getFullYear(), () => localStorage.getItem(storageKey))
const themeKey = "finplan_theme"
function isDark() {
  try {
    return localStorage.getItem(themeKey) === "dark"
  } catch {
    return false
  }
}
let timer: number
let sequence = 0
export const usePlan = create<State>((set, get) => ({
  ...initial,
  forecast: simulate(initial.plan),
  modal: null,
  toast: null,
  dark: isDark(),
  open: (modal) => set(modal ? { modal, toast: null } : { modal }),
  notify(message, error = false) {
    window.clearTimeout(timer)
    set({ toast: { message, error, id: ++sequence } })
    timer = window.setTimeout(() => set({ toast: null }), error ? 5500 : 2800)
  },
  save(plan, message, replace = false) {
    if (get().recovery && !replace) {
      get().notify("Сначала восстановите план или очистите данные в настройках.", true)
      return false
    }
    const result = planSchema.safeParse(plan)
    if (!result.success) {
      const issue = result.error.issues[0]
      get().notify(issue.code === "custom" ? issue.message : "Проверьте данные формы", true)
      return false
    }
    try {
      writePlan(result.data, (k, v) => localStorage.setItem(k, v))
    } catch {
      get().notify("Не удалось сохранить данные. Проверьте доступ и место в хранилище браузера.", true)
      return false
    }
    set({ plan: result.data, forecast: simulate(result.data), modal: null, recovery: null })
    get().notify(message)
    return true
  },
  switchTheme() {
    const dark = !get().dark
    set({ dark })
    try {
      localStorage.setItem(themeKey, dark ? "dark" : "light")
    } catch {
      get().notify("Не удалось запомнить тему", true)
    }
  },
}))

export const openModal = usePlan.getState().open
export const notify = usePlan.getState().notify
export const savePlan = usePlan.getState().save
export function newOperation(kind: Kind = "expense") {
  const today = localToday()
  const { startDate, endDate } = usePlan.getState().plan
  openModal({ type: "operation", kind, date: today < startDate || today > endDate ? startDate : today })
}
export function resetOverrides() {
  openModal({
    type: "confirm",
    title: "Сбросить правки дней?",
    description: "Дневные суммы и заметки будут удалены. Запланированные операции останутся.",
    action: "Сбросить",
    onConfirm: () => savePlan({ ...usePlan.getState().plan, dayOverrides: {} }, "Правки дней сброшены"),
  })
}
