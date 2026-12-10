import * as React from "react"
import { cn } from "cn"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-10 w-full min-w-0 rounded-lg border border-blue-300/85 bg-white px-3 py-1.5 text-base shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] transition-colors outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-blue-900/40 hover:border-blue-400 focus-visible:border-blue-600 focus-visible:ring-3 focus-visible:ring-blue-500/25 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-blue-50/60 disabled:opacity-60 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:border-blue-400/25 dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
        className
      )}
      {...props}
    />
  )
}

export { Input }
