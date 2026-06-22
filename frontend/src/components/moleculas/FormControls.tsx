import { Children, isValidElement, useMemo, useState, type InputHTMLAttributes, type ReactElement, type ReactNode } from "react";
import { CalendarIcon, Plus, Save, XCircle } from "lucide-react";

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
import {
  formatMonthYearLabel,
  parseDateInputValue,
  parseMonthInputValue,
  toDateInputValue,
  toMonthInputValue,
} from "@/lib/form-dates";
import { cn } from "@/lib/utils";

export function Form({ className, ...props }: React.ComponentProps<"form">) {
  return <form className={cn("grid gap-4", className)} {...props} />;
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

export function StyledInput({ className, ...props }: React.ComponentProps<typeof Input>) {
  if (props.type === "date") {
    return <DateInput className={className} {...props} />;
  }

  if (props.type === "month") {
    return <MonthInput className={className} {...props} />;
  }

  return <Input className={className} {...props} />;
}

function normalizeInputDateValue(value: React.ComponentProps<typeof Input>["value"]) {
  return Array.isArray(value) ? String(value[0] ?? "") : String(value ?? "");
}

export function DateInput({
  className,
  defaultValue,
  name,
  onChange,
  required,
  value,
}: Omit<React.ComponentProps<typeof Input>, "type">) {
  const [internalValue, setInternalValue] = useState(normalizeInputDateValue(defaultValue));
  const selectedValue = value === undefined ? internalValue : normalizeInputDateValue(value);
  const selectedDate = parseDateInputValue(selectedValue);

  function updateValue(date?: Date) {
    const nextValue = date ? toDateInputValue(date) : "";

    if (value === undefined) {
      setInternalValue(nextValue);
    }

    onChange?.({ target: { value: nextValue } } as React.ChangeEvent<HTMLInputElement>);
  }

  return (
    <>
      {name ? <input name={name} type="hidden" value={selectedValue} /> : null}
      <Popover>
        <PopoverTrigger
          render={
            <Button
              aria-required={required}
              className={cn(
                "h-10 w-full justify-start gap-2 rounded-[8px] border-border bg-card px-4 font-normal hover:bg-card aria-expanded:border-primary aria-expanded:ring-2 aria-expanded:ring-primary/20 aria-expanded:bg-card",
                !selectedDate && "text-muted-foreground",
                className
              )}
              type="button"
              variant="secondary"
            />
          }
        >
          <CalendarIcon size={16} />
          {selectedDate ? selectedDate.toLocaleDateString("pt-BR") : "Selecionar data"}
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto p-0">
          <Calendar mode="single" onSelect={updateValue} selected={selectedDate} />
        </PopoverContent>
      </Popover>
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
  const [internalValue, setInternalValue] = useState(normalizeInputDateValue(defaultValue));
  const selectedValue = value === undefined ? internalValue : normalizeInputDateValue(value);
  const selectedMonth = parseMonthInputValue(selectedValue);
  const selectedMonthValue = selectedMonth ? String(selectedMonth.month).padStart(2, "0") : "";
  const selectedYearValue = selectedMonth ? String(selectedMonth.year) : "";
  const yearOptions = useMemo(() => monthYearOptions(selectedMonth?.year), [selectedMonth?.year]);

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

  return (
    <>
      {name ? <input name={name} type="hidden" value={selectedValue} /> : null}
      <Popover>
        <PopoverTrigger
          render={
            <Button
              aria-required={required}
              className={cn(
                "h-10 w-full justify-start gap-2 rounded-[8px] border-border bg-card px-4 font-normal hover:bg-card aria-expanded:border-primary aria-expanded:ring-2 aria-expanded:ring-primary/20 aria-expanded:bg-card",
                !selectedMonth && "text-muted-foreground",
                className
              )}
              type="button"
              variant="secondary"
            />
          }
        >
          <CalendarIcon size={16} />
          {selectedMonth
            ? formatMonthYearLabel(selectedMonth.year, selectedMonth.month)
            : "Selecionar mês"}
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto p-3">
          <div className="grid grid-cols-2 gap-2">
            <Select onValueChange={handleMonthChange} value={selectedMonthValue || undefined}>
              <SelectTrigger aria-label="Mês" className="w-[140px]">
                <SelectValue>{selectedMonth ? MONTH_OPTIONS[selectedMonth.month - 1]?.label : "Mês"}</SelectValue>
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

  return (
    <>
      {name ? <input name={name} type="hidden" value={selectedValue} /> : null}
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

type AdornedNumberInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "className" | "type">;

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

export function MoneyInput(props: AdornedNumberInputProps) {
  return <AdornedNumberInput {...props} prefix="R$" />;
}

export function PercentInput(props: AdornedNumberInputProps) {
  return <AdornedNumberInput {...props} suffix="%" />;
}

export function FormActions({ editing, onCancel }: { editing: boolean; onCancel: () => void }) {
  return (
    <Actions>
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
