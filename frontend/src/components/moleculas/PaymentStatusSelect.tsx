import { CheckCircle2, ChevronDown, Clock3 } from "lucide-react";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/atoms/popover";
import { MobileOptionRow, MobileOptionSheet } from "@/components/moleculas/MobileOptionSheet";
import { dropdownMenuItemClassName, dropdownMenuPanelClassName } from "@/lib/dropdown-menu-styles";
import { useIsMobile } from "@/hooks/useIsMobile";
import { useMobileOptionSheet } from "@/hooks/useMobileOptionSheet";
import { cn } from "@/lib/utils";

import styles from "./PaymentStatusSelect.module.css";

const options = [
  { Icon: Clock3, iconClassName: styles.optionIconPending, label: "Pendente", value: false },
  { Icon: CheckCircle2, iconClassName: styles.optionIconPaid, label: "Pago", value: true },
] as const;

export function PaymentStatusSelect({
  isPaid,
  onChange,
  readOnly = false,
}: {
  isPaid: boolean;
  onChange?: (isPaid: boolean) => void;
  readOnly?: boolean;
}) {
  const isMobile = useIsMobile();
  const { open, setOpen, sheetDrag, handleOpenChange } = useMobileOptionSheet(isMobile && !readOnly);
  const currentLabel = isPaid ? "Pago" : "Pendente";

  if (readOnly) {
    return (
      <span
        aria-label={`Status: ${currentLabel}`}
        className={cn(
          styles.trigger,
          isPaid ? styles.triggerPaid : styles.triggerPending,
          styles.triggerReadOnly
        )}
      >
        <CheckCircle2
          className={isPaid ? styles.triggerIconPaid : styles.triggerIconPending}
          size={12}
        />
        <span>{currentLabel}</span>
      </span>
    );
  }

  function selectStatus(nextIsPaid: boolean) {
    onChange?.(nextIsPaid);
    setOpen(false);
  }

  const trigger = (
    <>
      <CheckCircle2
        className={isPaid ? styles.triggerIconPaid : styles.triggerIconPending}
        size={12}
      />
      <span>{currentLabel}</span>
      <ChevronDown className={styles.chevron} size={12} />
    </>
  );

  if (isMobile) {
    return (
      <>
        <button
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-label={`Status do mês atual: ${currentLabel}`}
          className={cn(styles.trigger, isPaid ? styles.triggerPaid : styles.triggerPending)}
          onClick={() => setOpen(true)}
          type="button"
        >
          {trigger}
        </button>
        <MobileOptionSheet
          onOpenChange={handleOpenChange}
          open={open}
          sheetDrag={sheetDrag}
          title="Status"
        >
          <div className="grid gap-2">
            {options.map((option) => {
              const Icon = option.Icon;
              return (
                <MobileOptionRow
                  key={option.label}
                  onClick={() => selectStatus(option.value)}
                  selected={isPaid === option.value}
                >
                  <Icon className={cn("shrink-0", option.iconClassName)} size={18} />
                  <span>{option.label}</span>
                </MobileOptionRow>
              );
            })}
          </div>
        </MobileOptionSheet>
      </>
    );
  }

  return (
    <Popover onOpenChange={setOpen} open={open}>
      <PopoverTrigger
        aria-label={`Status do mês atual: ${currentLabel}`}
        className={cn(styles.trigger, isPaid ? styles.triggerPaid : styles.triggerPending)}
        nativeButton={false}
      >
        {trigger}
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className={cn("w-(--anchor-width) min-w-[8.5rem]", dropdownMenuPanelClassName)}
        sideOffset={4}
      >
        {options.map((option) => {
          const Icon = option.Icon;
          const selected = isPaid === option.value;

          return (
            <button
              className={cn(dropdownMenuItemClassName, selected && "bg-muted/60")}
              key={option.label}
              onClick={() => selectStatus(option.value)}
              type="button"
            >
              <Icon className={cn("shrink-0", option.iconClassName)} size={14} />
              <span>{option.label}</span>
            </button>
          );
        })}
      </PopoverContent>
    </Popover>
  );
}
