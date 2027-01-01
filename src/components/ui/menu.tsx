import * as Dropdown from "@radix-ui/react-dropdown-menu"
import { motion } from "framer-motion"
import type { LucideIcon } from "lucide-react"

interface Choice {
  label: string
  icon: LucideIcon
  action: () => void
}
export function Menu({
  trigger,
  items,
  align = "end",
}: {
  trigger: React.ReactElement
  items: Choice[]
  align?: "start" | "end"
}) {
  return (
    <Dropdown.Root modal={false}>
      <Dropdown.Trigger asChild>{trigger}</Dropdown.Trigger>
      <Dropdown.Portal>
        <Dropdown.Content
          asChild
          align={align}
          sideOffset={7}
          collisionPadding={14}
          onCloseAutoFocus={(e) => {
            if (document.querySelector('[role="dialog"]')) e.preventDefault()
          }}
        >
          <motion.div
            className="menu"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.15 }}
          >
            {items.map(({ label, icon: Icon, action }) => (
              <Dropdown.Item key={label} onSelect={action}>
                <Icon size={17} />
                {label}
              </Dropdown.Item>
            ))}
          </motion.div>
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  )
}
