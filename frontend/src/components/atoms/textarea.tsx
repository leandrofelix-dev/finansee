import * as React from "react"

import { cn } from "@/lib/utils"
import { fieldControlInputClassName } from "@/lib/field-control-styles"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        fieldControlInputClassName,
        "field-sizing-content min-h-20 h-auto py-2.5 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20 dark:border-input dark:bg-card dark:disabled:bg-card/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
