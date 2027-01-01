import { lazy, Suspense, useLayoutEffect } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom"
import {
  ArrowDownUp,
  ArrowLeftRight,
  CalendarDays,
  ChevronDown,
  Database,
  Download,
  FileJson,
  FilePlus2,
  FileSpreadsheet,
  LayoutGrid,
  Moon,
  Plus,
  Settings,
  SlidersHorizontal,
  Sun,
  Target,
} from "lucide-react"
import { rangeLabel } from "@/core/dates"
import { asCSV, asJSON, download } from "@/core/transfer"
import { newOperation, openModal, usePlan } from "@/store"
import { Button, IconButton } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"
import { Skeleton, Toast } from "@/components/ui/display"
import { Menu } from "@/components/ui/menu"
import { Operations, OperationForm } from "@/features/operations/Operations"
import { DayForm } from "@/features/calendar/DayForm"
import { Goals, GoalForm } from "@/features/goals/Goals"
import { QuickSettings, replacePlan, Settings as SettingsPage } from "@/features/settings/Settings"
import { Transfer, Recovery } from "@/features/transfer/Transfer"
import mark from "./mark.svg"

const Dashboard = lazy(() => import("@/features/dashboard/Dashboard"))
const Calendar = lazy(() => import("@/features/calendar/Calendar"))
const nav = [
  { path: "/", name: "Обзор", icon: LayoutGrid, title: "Обзор финансов" },
  { path: "/calendar", name: "Календарь", icon: CalendarDays, title: "Финансовый календарь" },
  { path: "/operations", name: "Операции", icon: ArrowLeftRight, title: "Операции" },
  { path: "/goals", name: "Цели", icon: Target, title: "Финансовые цели" },
]
const pages = [
  ...nav,
  { path: "/settings", title: "Настройки" },
  { path: "/transfer", title: "Экспорт и импорт" },
]

function Header() {
  const dark = usePlan((s) => s.dark)
  const switchTheme = usePlan((s) => s.switchTheme)
  const navigate = useNavigate()
  const { pathname } = useLocation()
  return (
    <header>
      <div className="shell header">
        <Link to="/" className="brand">
          <img src={mark} alt="" width="37" height="37" />
          Финплан
        </Link>
        <nav aria-label="Разделы">
          {nav.map(({ path, name, icon: Icon }) => (
            <NavLink to={path} key={path} end>
              <Icon size={18} />
              {name}
            </NavLink>
          ))}
        </nav>
        <div className="tools">
          <Menu
            trigger={
              <Button variant="ghost" size="sm" className="data-btn" aria-label="Экспорт и импорт">
                <Download size={18} />
                <span>Данные</span>
                <ChevronDown size={14} />
              </Button>
            }
            items={[
              { label: "Экспорт и импорт", icon: ArrowDownUp, action: () => navigate("/transfer") },
              {
                label: "Скачать JSON",
                icon: FileJson,
                action: () => download(asJSON(usePlan.getState().plan), "json"),
              },
              {
                label: "Скачать CSV",
                icon: FileSpreadsheet,
                action: () => download(asCSV(usePlan.getState().forecast.rows), "csv"),
              },
            ]}
          />
          <span className="divider" />
          <IconButton label={dark ? "Светлая тема" : "Тёмная тема"} onClick={switchTheme}>
            {dark ? <Sun /> : <Moon />}
          </IconButton>
          <IconButton
            label="Настройки"
            className={pathname === "/settings" ? "text-primary bg-secondary" : ""}
            onClick={() => navigate("/settings")}
          >
            <Settings />
          </IconButton>
        </div>
      </div>
    </header>
  )
}
function Title({ title }: { title: string }) {
  const plan = usePlan((s) => s.plan)
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const income = pathname === "/operations" && new URLSearchParams(search).get("type") === "income"
  return (
    <div className="title-row">
      <div className="flex items-center gap-3 flex-wrap">
        <h1>{title}</h1>
        {plan.demo && (
          <Menu
            align="start"
            trigger={
              <Button variant="ghost" size="sm" className="demo-btn">
                Демо
                <ChevronDown size={13} />
              </Button>
            }
            items={[
              { label: "Начать с чистого плана", icon: FilePlus2, action: () => replacePlan("empty") },
              { label: "Импортировать JSON", icon: Database, action: () => navigate("/transfer") },
            ]}
          />
        )}
      </div>
      <div className="title-tools">
        <IconButton
          variant="outline"
          className="rate-btn"
          label="Ежедневные траты"
          onClick={() => openModal({ type: "daily" })}
        >
          <SlidersHorizontal size={17} />
        </IconButton>
        <Button
          variant="outline"
          className="date-btn"
          onClick={() => openModal({ type: "period" })}
          aria-label={"Период планирования, " + rangeLabel(plan.startDate, plan.endDate)}
        >
          <CalendarDays size={17} />
          {rangeLabel(plan.startDate, plan.endDate)}
          <ChevronDown size={15} />
        </Button>
        <Button
          aria-label="Добавить операцию"
          onClick={() => newOperation(income ? "income" : "expense")}
        >
          <Plus size={19} />
          <span className="add-prefix">Добавить операцию</span>
          <span className="add-short">Операция</span>
        </Button>
      </div>
    </div>
  )
}

function Modals() {
  const modal = usePlan((s) => s.modal)
  if (!modal) return null
  switch (modal.type) {
    case "operation":
      return <OperationForm {...modal} />
    case "day":
      return <DayForm date={modal.date} />
    case "goal":
      return <GoalForm item={modal.item} />
    case "daily":
    case "period":
      return <QuickSettings daily={modal.type === "daily"} />
    case "confirm":
      return (
        <Dialog title={modal.title} onClose={() => openModal(null)}>
          <p className="leading-relaxed text-muted-foreground">{modal.description}</p>
          <div className="actions mt-5">
            <Button variant="outline" onClick={() => openModal(null)}>
              Отмена
            </Button>
            <Button
              variant={/Удалить|Очистить|Сбросить/.test(modal.action) ? "danger" : "default"}
              onClick={modal.onConfirm}
            >
              {modal.action}
            </Button>
          </div>
        </Dialog>
      )
  }
}
function Loading() {
  return (
    <div aria-busy="true" className="dashboard">
      <div className="metrics">
        {[1, 2, 3, 4].map((n) => (
          <Skeleton key={n} />
        ))}
      </div>
      <div className="dash-grid">
        <Skeleton />
        <Skeleton />
      </div>
    </div>
  )
}

export default function App() {
  const location = useLocation()
  const dark = usePlan((s) => s.dark)
  const title = pages.find((p) => p.path === location.pathname)?.title ?? "Финплан"
  useLayoutEffect(() => {
    document.documentElement.classList.toggle("dark", dark)
  }, [dark])
  useLayoutEffect(() => {
    document.title = title + " · Финплан"
    window.scrollTo(0, 0)
    openModal(null)
  }, [title])
  return (
    <>
      <Header />
      <main className="shell">
        <Title title={title} />
        <Recovery />
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, pointerEvents: "none" }}
            transition={{ duration: 0.16 }}
          >
            <Suspense fallback={<Loading />}>
              <Routes location={location}>
                <Route path="/" element={<Dashboard />} />
                <Route path="/calendar" element={<Calendar />} />
                <Route path="/operations" element={<Operations />} />
                <Route path="/goals" element={<Goals />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="/transfer" element={<Transfer />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </motion.div>
        </AnimatePresence>
      </main>
      <Modals />
      <Toast />
    </>
  )
}
