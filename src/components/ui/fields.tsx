import { cn } from "@/lib/utils"
import { Button } from "./button"
import { openModal } from "@/store"
import { motion } from "framer-motion"
import { useId } from "react"

export function Input({ className, type = "text", ...props }: React.ComponentProps<"input">) {
  return <input type={type} className={cn("field-input", className)} {...props} />
}
export function Field({
  label,
  className,
  ...props
}: React.ComponentProps<"input"> & { label: string }) {
  return (
    <label className={cn("field", className)}>
      <span>{label}</span>
      <Input required {...props} />
    </label>
  )
}
export function MoneyField(props: React.ComponentProps<typeof Field>) {
  return <Field type="number" step="any" min={0} placeholder="0" inputMode="decimal" {...props} />
}
export function Actions({
  remove,
  removeLabel = "Удалить",
  submit = "Сохранить",
}: {
  remove?: () => void
  removeLabel?: string
  submit?: string
}) {
  return (
    <div className="actions">
      {remove && (
        <Button variant="remove" className="mr-auto px-1" onClick={remove}>
          {removeLabel}
        </Button>
      )}
      <Button variant="outline" onClick={() => openModal(null)}>
        Отмена
      </Button>
      <Button type="submit">{submit}</Button>
    </div>
  )
}
export function Segments<T extends string>({
  items,
  value,
  change,
  label,
}: {
  items: readonly (readonly [T, string])[]
  value: T
  change: (v: T) => void
  label: string
}) {
  const id = useId()
  return (
    <div role="group" aria-label={label} className="segments">
      {items.map(([v, title]) => (
        <motion.button
          key={v}
          type="button"
          aria-pressed={value === v}
          whileTap={{ scale: 0.97 }}
          onClick={() => change(v)}
        >
          {value === v && (
            <motion.span className="segment-bg" layoutId={id} transition={{ duration: 0.18 }} />
          )}
          <span className="relative">{title}</span>
        </motion.button>
      ))}
    </div>
  )
}
