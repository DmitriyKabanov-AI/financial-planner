import { useEffect, useRef } from "react"
import { animate, AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { CircleCheck, CircleAlert, X, type LucideIcon } from "lucide-react"
import { cn, rub } from "@/lib/utils"
import { usePlan } from "@/store"

export const rise = {
  hidden: { opacity: 0, y: 7 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.24 } },
}
export const stagger = { hidden: {}, visible: { transition: { staggerChildren: 0.045 } } }
export function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.section className={cn("card", className)} variants={rise}>
      {children}
    </motion.section>
  )
}

export function Amount({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const last = useRef(0)
  const reduce = useReducedMotion()
  useEffect(() => {
    const node = ref.current
    if (!node || reduce) return
    const controls = animate(last.current, value, {
      duration: 0.55,
      ease: "easeOut",
      onUpdate: (n) => {
        node.textContent = rub(n)
        last.current = n
      },
    })
    return () => controls.stop()
  }, [value, reduce])
  return (
    <span aria-label={rub(value)} ref={ref}>
      {rub(value)}
    </span>
  )
}

export function Empty({
  icon: Icon,
  title,
  children,
}: {
  icon: LucideIcon
  title: string
  children?: React.ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-4 py-10 text-center">
      <span className="tile bg-secondary text-primary">
        <Icon size={22} />
      </span>
      <strong className="text-base">{title}</strong>
      {children}
    </div>
  )
}
export function Skeleton() {
  return (
    <motion.div
      role="status"
      aria-label="Загрузка"
      className="skeleton"
      animate={{ opacity: [0.55, 1, 0.55] }}
      transition={{ duration: 1.15, repeat: Infinity }}
    />
  )
}
export function Toast() {
  const toast = usePlan((s) => s.toast)
  return (
    <div className="toast-wrap" aria-live="polite">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            className="toast"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.18 }}
          >
            {toast.error ? (
              <CircleAlert size={20} className="text-destructive" />
            ) : (
              <CircleCheck size={20} className="positive" />
            )}
            <span>{toast.message}</span>
            <button
              type="button"
              aria-label="Скрыть уведомление"
              onClick={() => usePlan.setState({ toast: null })}
            >
              <X size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
