import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

const badgeVariants = cva(
  "group/badge inline-flex h-5 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-4xl border border-transparent px-2 py-0.5 text-xs font-medium whitespace-nowrap transition-all focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&>svg]:pointer-events-none [&>svg]:size-3!",
  {
    variants: {
      variant: {
        default:
          "bg-linear-to-r from-blue-700 to-indigo-700 text-white shadow-sm shadow-blue-700/20 [a]:hover:from-blue-800 [a]:hover:to-indigo-800",
        secondary:
          "bg-blue-100 text-blue-900 [a]:hover:bg-blue-200/80 dark:bg-blue-400/15 dark:text-blue-200",
        destructive:
          "bg-destructive/10 text-destructive focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:focus-visible:ring-destructive/40 [a]:hover:bg-destructive/20",
        outline:
          "border-blue-300/80 bg-blue-50/80 text-blue-800 [a]:hover:border-blue-400 [a]:hover:bg-blue-100 [a]:hover:text-blue-900 dark:border-blue-400/30 dark:bg-blue-400/10 dark:text-blue-200",
        ghost:
          "text-blue-800 hover:bg-blue-50 hover:text-blue-900 dark:hover:bg-blue-400/15 dark:hover:text-blue-100",
        link: "text-blue-700 underline-offset-4 hover:text-blue-800 hover:underline",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Badge({
  className,
  variant = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span"

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
