import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-full border border-transparent bg-clip-padding text-sm font-semibold whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "bg-[var(--finansee-primary)] text-[var(--finansee-on-primary)] hover:bg-[var(--finansee-primary-hover)]",
        outline:
          "border-[color-mix(in_srgb,var(--finansee-text)_10%,transparent)] bg-transparent text-foreground hover:bg-[var(--finansee-surface-elevated)]",
        secondary:
          "bg-[var(--finansee-surface-elevated)] text-foreground hover:bg-[color-mix(in_srgb,var(--finansee-surface-elevated),var(--finansee-text)_8%)]",
        ghost:
          "hover:bg-[var(--finansee-surface-elevated)] hover:text-foreground",
        destructive:
          "border-[color-mix(in_srgb,var(--finansee-danger-fg)_35%,transparent)] bg-[color-mix(in_srgb,var(--finansee-danger-fg)_12%,transparent)] text-[var(--finansee-danger-fg)] hover:bg-[color-mix(in_srgb,var(--finansee-danger-fg)_20%,transparent)]",
        alert:
          "border-[color-mix(in_srgb,var(--finansee-warning)_35%,transparent)] bg-[color-mix(in_srgb,var(--finansee-warning)_12%,transparent)] text-[var(--finansee-warning)] hover:bg-[color-mix(in_srgb,var(--finansee-warning)_20%,transparent)]",
        loading:
          "border-border bg-muted text-muted-foreground",
        field:
          "rounded-[var(--finansee-radius)] border border-border bg-card font-normal text-foreground hover:bg-card aria-expanded:border-primary aria-expanded:ring-2 aria-expanded:ring-primary/20",
        link: "rounded-none bg-transparent text-[var(--finansee-primary)] underline-offset-4 hover:underline",
        gradient:
          "bg-[var(--finansee-primary)] text-[var(--finansee-on-primary)] hover:bg-[var(--finansee-primary-hover)]",
        white:
          "bg-white text-black hover:bg-white/90",
      },
      size: {
        default:
          "h-11 gap-2 px-5 has-data-[icon=inline-end]:pr-4 has-data-[icon=inline-start]:pl-4",
        xs: "h-7 gap-1 rounded-full px-3 text-xs [&_svg:not([class*='size-'])]:size-3",
        sm: "h-9 gap-1.5 px-4 text-[0.8rem] [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-12 gap-2 px-6 has-data-[icon=inline-end]:pr-5 has-data-[icon=inline-start]:pl-5",
        icon: "size-10 rounded-full",
        "icon-xs": "size-7 rounded-full [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-9 rounded-full",
        "icon-lg": "size-11 rounded-full",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
