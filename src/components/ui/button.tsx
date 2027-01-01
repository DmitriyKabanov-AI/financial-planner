import { motion, type HTMLMotionProps } from "framer-motion"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "btn relative inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl font-medium disabled:opacity-50 disabled:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-white primary-btn",
        outline: "bg-card border border-border hover:bg-accent",
        ghost: "text-muted-foreground hover:bg-accent hover:text-foreground",
        danger: "bg-destructive text-white",
        soft: "bg-secondary text-primary hover:brightness-95",
        remove: "text-destructive hover:bg-accent",
      },
      size: {
        default: "h-11 px-4 text-sm",
        sm: "h-9 px-3 text-[13px]",
        icon: "size-10",
        tiny: "size-8",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
)
type ButtonProps = Omit<HTMLMotionProps<"button">, "ref"> &
  VariantProps<typeof buttonVariants> & { ref?: React.Ref<HTMLButtonElement> }
export function Button({ className, variant, size, type = "button", children, ...props }: ButtonProps) {
  return (
    <motion.button
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      whileHover={{ scale: 1.025 }}
      whileTap={{ scale: 0.965 }}
      transition={{ type: "spring", stiffness: 440, damping: 26 }}
      {...props}
    >
      {children}
    </motion.button>
  )
}
export function IconButton({ label, ...props }: ButtonProps & { label: string }) {
  return <Button variant="ghost" size="icon" aria-label={label} title={label} {...props} />
}
