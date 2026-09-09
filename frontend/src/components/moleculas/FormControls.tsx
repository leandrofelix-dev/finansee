import {
  Children,
  isValidElement,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type InputHTMLAttributes,
  type ReactElement,
  type ReactNode,
} from "react";
import { CalendarIcon, Plus, Save, Wallet, XCircle } from "lucide-react";

import { Button } from "@/components/atoms/Button";
import { Calendar } from "@/components/atoms/calendar";
import { Input } from "@/components/atoms/input";
import { Label } from "@/components/atoms/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/atoms/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/atoms/select";
import { Sheet, SheetContent } from "@/components/atoms/sheet";
import { BottomSheetHandle } from "@/components/moleculas/BottomSheetHandle";
import { MobileOptionRow, MobileOptionSheet } from "@/components/moleculas/MobileOptionSheet";
import { MoneyNumpad } from "@/components/moleculas/MoneyNumpad";
import {
  formatMonthYearLabel,
  parseDateInputValue,
  parseMonthInputValue,
  toDateInputValue,
  toMonthInputValue,
} from "@/lib/form-dates";
import { fieldControlTriggerClassName } from "@/lib/field-control-styles";
import {
  centsFromAmount,
  centsFromDigitString,
  formatCentsCanonical,
  formatCentsDisplay,
} from "@/lib/money";
import { useBottomSheetDrag } from "@/hooks/useBottomSheetDrag";
import { useExclusiveSheetOpen } from "@/hooks/useExclusiveSheetOpen";
import { useIsMobile } from "@/hooks/useIsMobile";
import { useMobileOptionSheet } from "@/hooks/useMobileOptionSheet";
import { cn } from "@/lib/utils";

export function Form({ className, ...props }: React.ComponentProps<"form">) {
  return (
    <form
      className={cn(
        "grid gap-4",
        "max-md:flex max-md:min-h-0 max-md:flex-1 max-md:flex-col",
        className
      )}
      {...props}
    />
  );
}

export function FieldGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("grid grid-cols-2 items-start gap-x-6 gap-y-4 max-[720px]:grid-cols-1", className)}
      {...props}
    />
  );
}

export function FullWidthField({ className, ...props }: React.ComponentProps<"label">) {
  return (
    <Label
      className={cn("col-span-full grid items-start gap-2 text-sm font-semibold text-foreground", className)}
      {...props}
    />
  );
}

export function StyledInput({
  className,
  defaultToToday,
  ...props
}: React.ComponentProps<typeof Input> & { defaultToToday?: boolean }) {
  if (props.type === "date") {
    return <DateInput className={className} defaultToToday={defaultToToday} {...props} />;
  }

  if (props.type === "month") {
    return <MonthInput className={className} {...props} />;
  }

  return <Input className={className} {...props} />;
}

function normalizeInputDateValue(value: React.ComponentProps<typeof Input>["value"]) {
  return Array.isArray(value) ? String(value[0] ?? "") : String(value ?? "");
}

function resolveDateInputValue(
  value: React.ComponentProps<typeof Input>["value"],
  defaultToToday: boolean
) {
  const normalized = normalizeInputDateValue(value);
  if (normalized) {
    return normalized;
  }

  return defaultToToday ? toDateInputValue(new Date()) : "";
}

export function DateInput({
  className,
  defaultToToday = true,
  defaultValue,
  maxDate,
  minDate,
  name,
  onChange,
  required,
  value,
}: Omit<React.ComponentProps<typeof Input>, "type"> & {
  /** When true (default), empty values fall back to today's date. */
  defaultToToday?: boolean;
  /** First selectable date (also used as the year dropdown start). */
  minDate?: Date;
  /** Last selectable date (also used as the year dropdown end). */
  maxDate?: Date;
}) {
  const isMobile = useIsMobile();
  const sheetId = useId();
  const sheetDragRef = useRef<{ reset: () => void } | null>(null);
  const [open, setOpen] = useExclusiveSheetOpen(sheetId, () => sheetDragRef.current?.reset());
  const [internalValue, setInternalValue] = useState(() => resolveDateInputValue(defaultValue, defaultToToday));
  const selectedValue =
    value === undefined ? internalValue : resolveDateInputValue(value, defaultToToday);
  const selectedDate = parseDateInputValue(selectedValue);
  const sheetDrag = useBottomSheetDrag({
    enabled: isMobile && open,
    onDismiss: () => setOpen(false),
  });
  sheetDragRef.current = sheetDrag;
  const rangeStart = minDate ?? new Date(1900, 0, 1);
  const rangeEnd = maxDate ?? new Date(new Date().getFullYear() + 20, 11, 31);

  function updateValue(date?: Date) {
    const nextValue = date ? toDateInputValue(date) : "";

    if (value === undefined) {
      setInternalValue(nextValue);
    }

    onChange?.({ target: { value: nextValue } } as React.ChangeEvent<HTMLInputElement>);
  }

  function selectDate(date?: Date) {
    updateValue(date);
    setOpen(false);
  }

  function handleSheetOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      sheetDrag.reset();
    }
    setOpen(nextOpen);
  }

  const triggerLabel = selectedDate ? selectedDate.toLocaleDateString("pt-BR") : "Selecionar data";
  const triggerClassName = cn(
    fieldControlTriggerClassName,
    !selectedDate && "text-muted-foreground",
    className
  );
  const disabledDates = [
    ...(minDate ? [{ before: minDate }] : []),
    ...(maxDate ? [{ after: maxDate }] : []),
  ];
  const calendarProps = {
    captionLayout: "dropdown" as const,
    defaultMonth: selectedDate,
    disabled: disabledDates.length > 0 ? disabledDates : undefined,
    disableNavigation: true,
    endMonth: rangeEnd,
    mode: "single" as const,
    onSelect: selectDate,
    reverseYears: true,
    selected: selectedDate,
    startMonth: rangeStart,
  };

  return (
    <>
      {name ? <input name={name} type="hidden" value={selectedValue} /> : null}
      {isMobile ? (
        <>
          <Button
            aria-expanded={open}
            aria-haspopup="dialog"
            aria-required={required}
            className={triggerClassName}
            onClick={() => setOpen(true)}
            type="button"
            variant="field"
          >
            <CalendarIcon size={16} />
            {triggerLabel}
          </Button>
          <Sheet onOpenChange={handleSheetOpenChange} open={open}>
            <SheetContent
              className={cn(
                "gap-0 overflow-hidden rounded-t-[var(--finansee-radius-xl)] border-border bg-background p-0",
                "transition-[height,max-height,border-radius,padding] duration-300 ease-out",
                sheetDrag.expanded &&
                  "flex h-dvh max-h-dvh flex-col !rounded-none border-0 pt-[env(safe-area-inset-top)]"
              )}
              side="bottom"
              showCloseButton={false}
            >
              <div
                className={cn(
                  "flex min-h-0 flex-1 flex-col pb-[max(2rem,calc(1.25rem+env(safe-area-inset-bottom)))] pt-1",
                  sheetDrag.dragging && "!transition-none"
                )}
                style={sheetDrag.sheetStyle}
              >
                <BottomSheetHandle sheetDrag={sheetDrag} title="Selecionar data" />
                <div
                  className={cn(
                    "flex justify-center px-3 pb-4",
                    sheetDrag.expanded && "min-h-0 w-full flex-1 items-stretch px-3 pb-4"
                  )}
                >
                  <Calendar
                    className={cn(
                      "w-full bg-transparent",
                      sheetDrag.expanded
                        ? "h-full max-w-none p-1 [--cell-size:min(3.25rem,calc((100vw-2rem)/7))]"
                        : "max-w-[22rem] p-1 [--cell-size:--spacing(10)]"
                    )}
                    fill={sheetDrag.expanded}
                    {...calendarProps}
                  />
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </>
      ) : (
        <Popover onOpenChange={setOpen} open={open}>
          <PopoverTrigger
            render={
              <Button
                aria-required={required}
                className={triggerClassName}
                type="button"
                variant="field"
              />
            }
          >
            <CalendarIcon size={16} />
            {triggerLabel}
          </PopoverTrigger>
          <PopoverContent align="start" className="w-auto p-0">
            <Calendar {...calendarProps} />
          </PopoverContent>
        </Popover>
      )}
    </>
  );
}

const MONTH_OPTIONS = Array.from({ length: 12 }, (_, index) => {
  const month = index + 1;

  return {
    label: new Date(2000, index, 1).toLocaleDateString("pt-BR", { month: "long" }),
    value: String(month).padStart(2, "0"),
  };
});

function monthYearOptions(selectedYear?: number) {
  const currentYear = new Date().getFullYear();
  const base = selectedYear ?? currentYear;
  const years: number[] = [];

  for (let year = base - 10; year <= base + 10; year += 1) {
    years.push(year);
  }

  return years;
}

export function MonthInput({
  className,
  defaultValue,
  name,
  onChange,
  required,
  value,
}: Omit<React.ComponentProps<typeof Input>, "type">) {
  const isMobile = useIsMobile();
  const { open, setOpen, sheetDrag, handleOpenChange } = useMobileOptionSheet(isMobile);
  const [internalValue, setInternalValue] = useState(normalizeInputDateValue(defaultValue));
  const selectedValue = value === undefined ? internalValue : normalizeInputDateValue(value);
  const selectedMonth = parseMonthInputValue(selectedValue);
  const selectedMonthValue = selectedMonth ? String(selectedMonth.month).padStart(2, "0") : "";
  const selectedYearValue = selectedMonth ? String(selectedMonth.year) : "";
  const yearOptions = useMemo(() => monthYearOptions(selectedMonth?.year), [selectedMonth?.year]);
  const triggerLabel = selectedMonth
    ? formatMonthYearLabel(selectedMonth.year, selectedMonth.month)
    : "Selecionar mês";
  const triggerClassName = cn(
    fieldControlTriggerClassName,
    !selectedMonth && "text-muted-foreground",
    className
  );

  function updateValue(year: number, month: number) {
    const nextValue = toMonthInputValue(new Date(year, month - 1, 1));

    if (value === undefined) {
      setInternalValue(nextValue);
    }

    onChange?.({ target: { value: nextValue } } as React.ChangeEvent<HTMLInputElement>);
  }

  function handleMonthChange(nextMonth: string | null) {
    if (!nextMonth) {
      return;
    }

    const month = Number(nextMonth);
    const year = selectedMonth?.year ?? new Date().getFullYear();
    updateValue(year, month);
  }

  function handleYearChange(nextYear: string | null) {
    if (!nextYear) {
      return;
    }

    const year = Number(nextYear);
    const month = selectedMonth?.month ?? 1;
    updateValue(year, month);
  }

  const monthYearPicker = (
    <div className="grid gap-4">
      <div className="grid grid-cols-3 gap-2">
        {MONTH_OPTIONS.map((option) => {
          const selected = selectedMonthValue === option.value;
          return (
            <button
              aria-pressed={selected}
              className={cn(
                "rounded-2xl border px-2 py-3 text-center text-sm font-medium transition-colors",
                selected
                  ? "border-primary bg-primary/10 text-foreground"
                  : "border-border bg-card text-foreground hover:bg-muted/60"
              )}
              key={option.value}
              onClick={() => handleMonthChange(option.value)}
              type="button"
            >
              {option.label.slice(0, 3)}
            </button>
          );
        })}
      </div>
      <div className="grid grid-cols-4 gap-2">
        {yearOptions.map((year) => {
          const selected = selectedYearValue === String(year);
          return (
            <button
              aria-pressed={selected}
              className={cn(
                "rounded-2xl border px-2 py-3 text-center text-sm font-medium transition-colors",
                selected
                  ? "border-primary bg-primary/10 text-foreground"
                  : "border-border bg-card text-foreground hover:bg-muted/60"
              )}
              key={year}
              onClick={() => handleYearChange(String(year))}
              type="button"
            >
              {year}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <>
      {name ? <input name={name} type="hidden" value={selectedValue} /> : null}
      {isMobile ? (
        <>
          <Button
            aria-expanded={open}
            aria-haspopup="dialog"
            aria-required={required}
            className={triggerClassName}
            onClick={() => setOpen(true)}
            type="button"
            variant="field"
          >
            <CalendarIcon size={16} />
            {triggerLabel}
          </Button>
          <MobileOptionSheet
            onOpenChange={handleOpenChange}
            open={open}
            sheetDrag={sheetDrag}
            title="Selecionar mês"
          >
            {monthYearPicker}
          </MobileOptionSheet>
        </>
      ) : (
        <Popover onOpenChange={setOpen} open={open}>
          <PopoverTrigger
            render={
              <Button
                aria-required={required}
                className={triggerClassName}
                type="button"
                variant="field"
              />
            }
          >
            <CalendarIcon size={16} />
            {triggerLabel}
          </PopoverTrigger>
          <PopoverContent align="start" className="w-auto p-3">
            <div className="grid grid-cols-2 gap-2">
              <Select onValueChange={handleMonthChange} value={selectedMonthValue || undefined}>
                <SelectTrigger aria-label="Mês" className="w-[140px]">
                  <SelectValue>
                    {selectedMonth ? MONTH_OPTIONS[selectedMonth.month - 1]?.label : "Mês"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {MONTH_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select onValueChange={handleYearChange} value={selectedYearValue || undefined}>
                <SelectTrigger aria-label="Ano" className="w-[100px]">
                  <SelectValue>{selectedYearValue || "Ano"}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {yearOptions.map((year) => (
                    <SelectItem key={year} value={String(year)}>
                      {year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </PopoverContent>
        </Popover>
      )}
    </>
  );
}

type OptionElement = ReactElement<React.ComponentProps<"option">, "option">;

function optionText(children: ReactNode) {
  if (typeof children === "string" || typeof children === "number") {
    return String(children);
  }

  return Children.toArray(children).join("");
}

export function StyledSelect({
  children,
  className,
  defaultValue,
  name,
  onChange,
  required,
  size = "default",
  value,
}: Omit<React.ComponentProps<"select">, "className" | "children" | "defaultValue" | "onChange" | "size" | "value"> & {
  children: ReactNode;
  className?: string;
  defaultValue?: string | number | readonly string[];
  onChange?: React.ChangeEventHandler<HTMLSelectElement>;
  size?: "sm" | "default";
  value?: string | number | readonly string[];
}) {
  const isMobile = useIsMobile();
  const { open, setOpen, sheetDrag, handleOpenChange } = useMobileOptionSheet(isMobile);
  const options = useMemo(
    () =>
      Children.toArray(children)
        .filter(isValidElement)
        .filter((child): child is OptionElement => child.type === "option")
        .map((child) => ({
          disabled: child.props.disabled,
          label: optionText(child.props.children),
          value: String(child.props.value ?? ""),
        })),
    [children]
  );
  const firstValue = options[0]?.value ?? "";
  const normalizeValue = (nextValue: typeof value | typeof defaultValue) =>
    Array.isArray(nextValue) ? String(nextValue[0] ?? firstValue) : String(nextValue ?? firstValue);
  const [internalValue, setInternalValue] = useState(normalizeValue(defaultValue));
  const selectedValue = value === undefined ? internalValue : normalizeValue(value);
  const selectedOption = options.find((option) => option.value === selectedValue);

  function updateValue(nextValue: string | null) {
    if (nextValue === null) {
      return;
    }

    if (value === undefined) {
      setInternalValue(nextValue);
    }

    onChange?.({ target: { value: nextValue } } as React.ChangeEvent<HTMLSelectElement>);
  }

  function selectOption(nextValue: string) {
    if (options.find((option) => option.value === nextValue)?.disabled) {
      return;
    }
    updateValue(nextValue);
    setOpen(false);
  }

  return (
    <>
      {name ? <input name={name} type="hidden" value={selectedValue} /> : null}
      {isMobile ? (
        <>
          <Button
            aria-expanded={open}
            aria-haspopup="dialog"
            aria-required={required}
            className={cn(fieldControlTriggerClassName, className)}
            onClick={() => setOpen(true)}
            type="button"
            variant="field"
          >
            {selectedOption?.label ?? "Selecione"}
          </Button>
          <MobileOptionSheet
            onOpenChange={handleOpenChange}
            open={open}
            sheetDrag={sheetDrag}
            title="Selecionar"
          >
            <div className="grid gap-2">
              {options.map((option) => (
                <MobileOptionRow
                  key={option.value || "__empty"}
                  onClick={() => selectOption(option.value)}
                  selected={selectedValue === option.value}
                >
                  <span className={cn(option.disabled && "opacity-50")}>{option.label}</span>
                </MobileOptionRow>
              ))}
            </div>
          </MobileOptionSheet>
        </>
      ) : (
        <Select onValueChange={updateValue} value={selectedValue}>
          <SelectTrigger className={className} size={size}>
            <SelectValue>{selectedOption?.label ?? "Selecione"}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {options.map((option) => (
              <SelectItem disabled={option.disabled} key={option.value || "__empty"} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </>
  );
}

function FieldLabel({ className, ...props }: React.ComponentProps<"label">) {
  return <Label className={cn("grid items-start gap-2 text-sm font-semibold text-foreground", className)} {...props} />;
}

function AdornedInputWrap({ className, ...props }: React.ComponentProps<"span">) {
  return <span className={cn("relative block", className)} {...props} />;
}

function InputAdornment({ className, side, ...props }: React.ComponentProps<"span"> & { side: "left" | "right" }) {
  return (
    <span
      className={cn(
        "pointer-events-none absolute top-1/2 -translate-y-1/2 text-[0.82rem] font-semibold text-muted-foreground",
        side === "left" ? "left-3.5" : "right-3.5",
        className
      )}
      {...props}
    />
  );
}

function NumberInput({ className, prefix, suffix, ...props }: React.ComponentProps<typeof Input> & { prefix?: string; suffix?: string }) {
  return (
    <Input
      className={cn(prefix && "pl-10", suffix && "pr-10", className)}
      type="number"
      {...props}
    />
  );
}

function Actions({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex flex-wrap items-center gap-3 pt-1", className)} {...props} />;
}

type FieldProps = {
  children: ReactNode;
  label: string;
  hint?: string;
  fullWidth?: boolean;
};

type AdornedNumberInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type">;

export function Field({ children, label, hint, fullWidth }: FieldProps) {
  const Component = fullWidth ? FullWidthField : FieldLabel;

  return (
    <Component>
      <span>{label}</span>
      {hint ? <span className="text-xs font-normal leading-snug text-muted-foreground">{hint}</span> : null}
      {children}
    </Component>
  );
}

function AdornedNumberInput({
  prefix,
  suffix,
  ...props
}: AdornedNumberInputProps & { prefix?: string; suffix?: string }) {
  return (
    <AdornedInputWrap>
      {prefix ? <InputAdornment side="left">{prefix}</InputAdornment> : null}
      <NumberInput {...props} prefix={prefix} suffix={suffix} />
      {suffix ? <InputAdornment side="right">{suffix}</InputAdornment> : null}
    </AdornedInputWrap>
  );
}

function initialMoneyCents(value: AdornedNumberInputProps["value"] | AdornedNumberInputProps["defaultValue"]) {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  return centsFromAmount(Array.isArray(value) ? value[0] : value);
}

export function MoneyInput({
  className,
  defaultValue,
  disabled,
  name,
  onChange,
  readOnly,
  required,
  value,
  ...props
}: AdornedNumberInputProps) {
  const isMobile = useIsMobile();
  const isControlled = value !== undefined;
  const sheetId = useId();
  const sheetDragRef = useRef<{ reset: () => void } | null>(null);
  const [open, setOpen] = useExclusiveSheetOpen(sheetId, () => sheetDragRef.current?.reset());
  const [cents, setCents] = useState<number | null>(() =>
    initialMoneyCents(isControlled ? value : defaultValue)
  );
  const sheetDrag = useBottomSheetDrag({
    enabled: isMobile && open,
    onDismiss: () => setOpen(false),
  });
  sheetDragRef.current = sheetDrag;

  useEffect(() => {
    if (!isControlled) {
      return;
    }

    setCents(initialMoneyCents(value));
  }, [isControlled, value]);

  const canonical = cents === null ? "" : formatCentsCanonical(cents);
  const display = cents === null ? "" : formatCentsDisplay(cents);
  const triggerLabel = display || "0,00";
  const useSheet = isMobile && !readOnly && !disabled;

  function commitCents(next: number | null) {
    setCents(next);
    onChange?.({
      target: { value: next === null ? "" : formatCentsCanonical(next) },
    } as ChangeEvent<HTMLInputElement>);
  }

  function handleDisplayChange(event: ChangeEvent<HTMLInputElement>) {
    commitCents(centsFromDigitString(event.target.value.slice(0, 18)));
  }

  function handleCanonicalChange(event: ChangeEvent<HTMLInputElement>) {
    if (event.target.value === "") {
      commitCents(null);
      return;
    }

    commitCents(centsFromAmount(event.target.value));
  }

  function appendDigit(digit: string) {
    const current = cents === null ? "" : String(cents);
    const nextDigits = `${current}${digit}`.slice(0, 15);
    commitCents(centsFromDigitString(nextDigits));
  }

  function backspaceDigit() {
    if (cents === null) {
      return;
    }

    const current = String(cents);
    if (current.length <= 1) {
      commitCents(null);
      return;
    }

    commitCents(centsFromDigitString(current.slice(0, -1)));
  }

  function handleSheetOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      sheetDrag.reset();
    }
    setOpen(nextOpen);
  }

  return (
    <AdornedInputWrap data-slot="money-input">
      {name ? (
        <input
          data-slot="money-canonical"
          name={name}
          onChange={handleCanonicalChange}
          required={required && useSheet ? false : undefined}
          type="hidden"
          value={canonical}
        />
      ) : null}
      {useSheet ? (
        <>
          <Button
            aria-expanded={open}
            aria-haspopup="dialog"
            aria-required={required}
            className={cn(
              fieldControlTriggerClassName,
              "tabular-nums",
              !display && "text-muted-foreground",
              className
            )}
            disabled={disabled}
            onClick={() => setOpen(true)}
            type="button"
            variant="field"
          >
            <Wallet size={16} />
            <span>R$</span>
            <span>{triggerLabel}</span>
          </Button>
          {required ? (
            <input
              aria-hidden
              className="sr-only"
              onChange={() => undefined}
              required
              tabIndex={-1}
              value={canonical}
            />
          ) : null}
          {/* Keeps test helpers able to fill the money field while the sheet is closed */}
          <input
            aria-hidden
            className="sr-only"
            data-slot="money-display"
            onChange={handleDisplayChange}
            tabIndex={-1}
            value={display}
          />
          <Sheet onOpenChange={handleSheetOpenChange} open={open}>
            <SheetContent
              className={cn(
                "gap-0 overflow-hidden rounded-t-[var(--finansee-radius-xl)] border-border bg-background p-0",
                "transition-[height,max-height,border-radius,padding] duration-300 ease-out",
                sheetDrag.expanded &&
                  "flex h-dvh max-h-dvh flex-col !rounded-none border-0 pt-[env(safe-area-inset-top)]"
              )}
              side="bottom"
              showCloseButton={false}
            >
              <div
                className={cn(
                  "flex min-h-0 flex-1 flex-col pb-[max(1.25rem,calc(0.75rem+env(safe-area-inset-bottom)))] pt-1",
                  sheetDrag.dragging && "!transition-none"
                )}
                style={sheetDrag.sheetStyle}
              >
                <BottomSheetHandle sheetDrag={sheetDrag} title="Informe o valor" />
                <div
                  className={cn(
                    "grid gap-5 px-4 pb-3",
                    sheetDrag.expanded && "flex min-h-0 flex-1 flex-col gap-6"
                  )}
                >
                  <p
                    aria-live="polite"
                    className={cn(
                      "shrink-0 truncate text-center font-semibold tracking-tight tabular-nums text-foreground",
                      sheetDrag.expanded ? "pt-2 text-5xl" : "text-4xl"
                    )}
                  >
                    <span
                      className={cn(
                        "mr-2 font-medium text-muted-foreground",
                        sheetDrag.expanded ? "text-3xl" : "text-2xl"
                      )}
                    >
                      R$
                    </span>
                    {display || "0,00"}
                  </p>
                  <MoneyNumpad
                    fill={sheetDrag.expanded}
                    onBackspace={backspaceDigit}
                    onConfirm={() => setOpen(false)}
                    onDigit={appendDigit}
                  />
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </>
      ) : (
        <>
          <InputAdornment side="left">R$</InputAdornment>
          <Input
            {...props}
            autoComplete="off"
            className={cn("pl-10 tabular-nums", className)}
            data-slot="money-display"
            disabled={disabled}
            inputMode="numeric"
            onChange={handleDisplayChange}
            placeholder="0,00"
            readOnly={readOnly}
            required={required}
            type="text"
            value={display}
          />
        </>
      )}
    </AdornedInputWrap>
  );
}

export function PercentInput(props: AdornedNumberInputProps) {
  return <AdornedNumberInput {...props} suffix="%" />;
}

export function FormActions({
  editing,
  onCancel,
  variant = "bar",
}: {
  editing: boolean;
  onCancel: () => void;
  /** Bottom action bar on mobile sheets; desktop stays inline. */
  variant?: "default" | "bar";
}) {
  return (
    <Actions
      className={cn(
        variant === "bar" &&
          "max-md:sticky max-md:bottom-0 max-md:-mx-6 max-md:mt-auto max-md:flex-col-reverse max-md:items-stretch max-md:gap-2 max-md:border-t max-md:border-border max-md:bg-background max-md:px-6 max-md:pt-3 max-md:pb-[max(0.75rem,env(safe-area-inset-bottom))] max-md:[&_button]:w-full md:static md:mx-0 md:flex-row md:items-center md:border-0 md:bg-transparent md:px-0 md:pb-0 md:pt-1"
      )}
      data-slot="form-actions"
    >
      <Button type="submit">
        {editing ? <Save size={16} /> : <Plus size={16} />}
        {editing ? "Atualizar" : "Cadastrar"}
      </Button>
      {editing ? (
        <Button onClick={onCancel} type="button" variant="secondary">
          <XCircle size={16} />
          Cancelar edição
        </Button>
      ) : null}
    </Actions>
  );
}
