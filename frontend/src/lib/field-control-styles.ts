/** Shared chrome for form fields (inputs, selects, multi-selects, date triggers). */
export const fieldControlRadiusClassName = "rounded-[var(--finansee-radius)]";

export const fieldControlClassName =
  "border-border bg-card focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20";

/** Native text inputs / textareas */
export const fieldControlInputClassName =
  "flex h-10 w-full min-w-0 rounded-[var(--finansee-radius)] border border-border bg-card px-3 py-2 text-sm font-normal transition-[border-color,box-shadow] outline-none placeholder:font-normal placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50";

/** Buttons that open popovers / act as field triggers */
export const fieldControlTriggerClassName =
  "flex h-10 w-full items-center justify-start gap-2 rounded-[var(--finansee-radius)] border border-border bg-card px-3 text-sm font-normal text-foreground transition-[border-color,box-shadow] outline-none hover:bg-card focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 aria-expanded:border-primary aria-expanded:ring-2 aria-expanded:ring-primary/20";
