"use client"

import * as React from "react"
import {
  DayPicker,
  getDefaultClassNames,
  type DayButton,
  type DropdownProps,
  type Locale,
} from "react-day-picker"

import { cn } from "@/lib/utils"
import { Button, buttonVariants } from "@/components/atoms/base-button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/atoms/select"
import { ChevronLeftIcon, ChevronRightIcon, ChevronDownIcon } from "lucide-react"

function CalendarDropdown({
  "aria-label": ariaLabel,
  className,
  disabled,
  onChange,
  options,
  value,
}: DropdownProps) {
  const selectedValue = value == null || value === "" ? null : String(value)
  const selectedLabel = options?.find((option) => String(option.value) === selectedValue)?.label

  return (
    <Select
      disabled={disabled}
      onValueChange={(next) => {
        if (next == null) {
          return
        }

        const nextValue = String(next)
        onChange?.({
          target: { value: nextValue },
          currentTarget: { value: nextValue },
        } as React.ChangeEvent<HTMLSelectElement>)
      }}
      value={selectedValue}
    >
      <SelectTrigger
        aria-label={ariaLabel}
        className={cn(
          "h-(--cell-size)! w-auto! gap-1! rounded-(--cell-radius) px-2! py-0! text-sm! font-medium!",
          className
        )}
        size="sm"
      >
        <SelectValue>{selectedLabel}</SelectValue>
      </SelectTrigger>
      <SelectContent align="start" alignItemWithTrigger={false} className="min-w-28">
        {options?.map((option) => (
          <SelectItem disabled={option.disabled} key={option.value} value={String(option.value)}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  captionLayout = "label",
  buttonVariant = "ghost",
  locale,
  formatters,
  components,
  /** Stretch weeks/days to fill the parent height (e.g. fullscreen bottom sheet). */
  fill = false,
  ...props
}: React.ComponentProps<typeof DayPicker> & {
  buttonVariant?: React.ComponentProps<typeof Button>["variant"]
  fill?: boolean
}) {
  const defaultClassNames = getDefaultClassNames()

  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn(
        "group/calendar bg-background p-2 [--cell-radius:var(--radius-md)] [--cell-size:--spacing(7)] in-data-[slot=card-content]:bg-transparent in-data-[slot=popover-content]:bg-transparent",
        fill && "h-full w-full",
        String.raw`rtl:**:[.rdp-button\_next>svg]:rotate-180`,
        String.raw`rtl:**:[.rdp-button\_previous>svg]:rotate-180`,
        className
      )}
      captionLayout={captionLayout}
      locale={locale}
      formatters={{
        formatMonthDropdown: (date) =>
          date.toLocaleString(locale?.code, { month: "short" }),
        ...formatters,
      }}
      classNames={{
        root: cn(fill ? "flex h-full w-full flex-col" : "w-fit", defaultClassNames.root),
        months: cn(
          fill
            ? "relative flex h-full min-h-0 w-full flex-1 flex-col"
            : "relative flex flex-col gap-4 md:flex-row",
          defaultClassNames.months
        ),
        month: cn(
          fill
            ? "flex h-full min-h-0 w-full flex-1 flex-col gap-2"
            : "flex w-full flex-col gap-4",
          defaultClassNames.month
        ),
        nav: cn(
          "absolute inset-x-0 top-0 w-full items-center justify-between gap-1",
          captionLayout === "label" ? "flex" : "hidden",
          defaultClassNames.nav
        ),
        button_previous: cn(
          buttonVariants({ variant: buttonVariant }),
          "size-(--cell-size) p-0 select-none aria-disabled:opacity-50",
          defaultClassNames.button_previous
        ),
        button_next: cn(
          buttonVariants({ variant: buttonVariant }),
          "size-(--cell-size) p-0 select-none aria-disabled:opacity-50",
          defaultClassNames.button_next
        ),
        month_caption: cn(
          "flex h-(--cell-size) w-full shrink-0 items-center justify-center",
          captionLayout === "label" && "px-(--cell-size)",
          defaultClassNames.month_caption
        ),
        month_grid: cn(
          fill && "flex h-full min-h-0 w-full flex-1 flex-col",
          defaultClassNames.month_grid
        ),
        dropdowns: cn(
          "flex h-(--cell-size) w-full items-center justify-center gap-1.5 text-sm font-medium",
          defaultClassNames.dropdowns
        ),
        dropdown_root: cn(
          "relative rounded-(--cell-radius) border border-border bg-card px-2 py-1",
          defaultClassNames.dropdown_root
        ),
        dropdown: cn(
          "absolute inset-0 bg-popover opacity-0",
          defaultClassNames.dropdown
        ),
        caption_label: cn(
          "font-medium select-none",
          captionLayout === "label"
            ? "text-sm"
            : "flex items-center gap-1 rounded-(--cell-radius) text-sm [&>svg]:size-3.5 [&>svg]:text-muted-foreground",
          defaultClassNames.caption_label
        ),
        weekdays: cn(
          fill ? "flex w-full shrink-0" : "flex",
          defaultClassNames.weekdays
        ),
        weekday: cn(
          "flex-1 rounded-(--cell-radius) text-center text-[0.8rem] font-normal text-muted-foreground select-none",
          defaultClassNames.weekday
        ),
        weeks: cn(
          fill && "flex min-h-0 w-full flex-1 flex-col",
          defaultClassNames.weeks
        ),
        week: cn(
          fill ? "flex min-h-0 w-full flex-1 items-stretch" : "mt-2 flex w-full",
          defaultClassNames.week
        ),
        week_number_header: cn(
          "w-(--cell-size) select-none",
          defaultClassNames.week_number_header
        ),
        week_number: cn(
          "text-[0.8rem] text-muted-foreground select-none",
          defaultClassNames.week_number
        ),
        day: cn(
          fill
            ? "group/day relative flex h-full min-h-0 w-full min-w-0 flex-1 items-center justify-center p-0.5 text-center select-none"
            : "group/day relative aspect-square h-full w-full rounded-(--cell-radius) p-0 text-center select-none",
          defaultClassNames.day
        ),
        range_start: cn(
          "relative isolate z-0 rounded-l-(--cell-radius) bg-muted after:absolute after:inset-y-0 after:right-0 after:w-4 after:bg-muted",
          defaultClassNames.range_start
        ),
        range_middle: cn("rounded-none", defaultClassNames.range_middle),
        range_end: cn(
          "relative isolate z-0 rounded-r-(--cell-radius) bg-muted after:absolute after:inset-y-0 after:left-0 after:w-4 after:bg-muted",
          defaultClassNames.range_end
        ),
        today: cn(
          "rounded-(--cell-radius) bg-muted text-foreground",
          defaultClassNames.today
        ),
        outside: cn(
          "text-muted-foreground aria-selected:text-muted-foreground",
          defaultClassNames.outside
        ),
        disabled: cn(
          "text-muted-foreground opacity-50",
          defaultClassNames.disabled
        ),
        hidden: cn("invisible", defaultClassNames.hidden),
        ...classNames,
      }}
      components={{
        Root: ({ className, rootRef, ...props }) => {
          return (
            <div
              data-fill={fill ? "true" : undefined}
              data-slot="calendar"
              ref={rootRef}
              className={cn(className)}
              {...props}
            />
          )
        },
        Chevron: ({ className, orientation, ...props }) => {
          if (orientation === "left") {
            return (
              <ChevronLeftIcon className={cn("size-4", className)} {...props} />
            )
          }

          if (orientation === "right") {
            return (
              <ChevronRightIcon className={cn("size-4", className)} {...props} />
            )
          }

          return (
            <ChevronDownIcon className={cn("size-4", className)} {...props} />
          )
        },
        DayButton: ({ ...props }) => (
          <CalendarDayButton fill={fill} locale={locale} {...props} />
        ),
        Dropdown: CalendarDropdown,
        WeekNumber: ({ children, ...props }) => {
          const Cell = fill ? "div" : "td"
          return (
            <Cell {...props}>
              <div className="flex size-(--cell-size) items-center justify-center text-center">
                {children}
              </div>
            </Cell>
          )
        },
        // Table elements fight flex height distribution; use divs in fill mode.
        ...(fill
          ? {
              MonthGrid: ({ className, ...gridProps }: React.ComponentProps<"div">) => (
                <div className={cn(className)} role="grid" {...gridProps} />
              ),
              Weekdays: ({ className, ...rowProps }: React.ComponentProps<"div">) => (
                <div aria-hidden className={cn(className)} role="row" {...rowProps} />
              ),
              Weekday: ({ className, ...cellProps }: React.ComponentProps<"div">) => (
                <div className={cn(className)} role="columnheader" {...cellProps} />
              ),
              Weeks: ({ className, ...bodyProps }: React.ComponentProps<"div">) => (
                <div className={cn(className)} {...bodyProps} />
              ),
              Week: ({
                className,
                week: _week,
                ...rowProps
              }: React.ComponentProps<"div"> & { week?: unknown }) => (
                <div className={cn(className)} role="row" {...rowProps} />
              ),
              Day: ({
                className,
                day: _day,
                modifiers: _modifiers,
                ...cellProps
              }: React.ComponentProps<"div"> & {
                day?: unknown
                modifiers?: unknown
              }) => <div className={cn(className)} role="gridcell" {...cellProps} />,
            }
          : {}),
        ...components,
      }}
      {...props}
    />
  )
}

function CalendarDayButton({
  className,
  day,
  modifiers,
  locale,
  fill = false,
  ...props
}: React.ComponentProps<typeof DayButton> & {
  locale?: Partial<Locale>
  fill?: boolean
}) {
  const defaultClassNames = getDefaultClassNames()

  const ref = React.useRef<HTMLButtonElement>(null)
  React.useEffect(() => {
    if (modifiers.focused) ref.current?.focus()
  }, [modifiers.focused])

  return (
    <Button
      variant="ghost"
      size="icon"
      data-day={day.date.toLocaleDateString(locale?.code)}
      data-selected-single={
        modifiers.selected &&
        !modifiers.range_start &&
        !modifiers.range_end &&
        !modifiers.range_middle
      }
      data-range-start={modifiers.range_start}
      data-range-end={modifiers.range_end}
      data-range-middle={modifiers.range_middle}
      className={cn(
        "relative isolate z-10 flex flex-col gap-1 border-0 leading-none font-normal group-data-[focused=true]/day:relative group-data-[focused=true]/day:z-10 group-data-[focused=true]/day:border-ring group-data-[focused=true]/day:ring-[3px] group-data-[focused=true]/day:ring-ring/50 data-[range-end=true]:rounded-r-(--cell-radius) data-[range-end=true]:bg-primary data-[range-end=true]:text-primary-foreground data-[range-middle=true]:rounded-none data-[range-middle=true]:bg-muted data-[range-middle=true]:text-foreground data-[range-start=true]:rounded-l-(--cell-radius) data-[range-start=true]:bg-primary data-[range-start=true]:text-primary-foreground data-[selected-single=true]:rounded-full data-[selected-single=true]:bg-primary data-[selected-single=true]:text-primary-foreground dark:hover:text-foreground [&>span]:text-xs [&>span]:opacity-70",
        fill
          ? "!size-auto aspect-square h-auto max-h-full w-auto max-w-full min-h-0 min-w-0"
          : "aspect-square size-auto w-full min-w-(--cell-size)",
        defaultClassNames.day,
        className
      )}
      {...props}
    />
  )
}

export { Calendar, CalendarDayButton }
