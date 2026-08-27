import { useState } from "react";

import { colorGradientStyle, resolveColorGradient } from "@/lib/color-gradient";
import { cn } from "@/lib/utils";
import { Button } from "@/components/atoms/Button";
import { Field, StyledInput } from "@/components/moleculas/FormControls";
import { defaultCategoryColor } from "@/components/moleculas/forms/category-colors";

export function ColorPicker({
  defaultValue,
  label,
  name = "color",
  onChange,
  options,
  value,
}: {
  defaultValue: string;
  label: string;
  name?: string;
  onChange?: (color: string) => void;
  options: string[];
  value?: string;
}) {
  const [internalColor, setInternalColor] = useState(defaultValue);
  const selectedColor = value ?? internalColor;
  const colorPickerValue = /^#[0-9A-Fa-f]{6}$/.test(selectedColor) ? selectedColor : defaultCategoryColor;

  const updateColor = (color: string) => {
    if (value === undefined) setInternalColor(color);
    onChange?.(color);
  };

  return (
    <Field fullWidth label={label}>
      <input name={name} type="hidden" value={selectedColor} />
      <div className="grid gap-2.5">
        <label className="relative flex cursor-pointer items-center gap-2.5 overflow-hidden rounded-[var(--finansee-radius)] border border-[var(--finansee-border)] bg-[var(--finansee-surface-elevated)] px-2.5 py-2 text-[0.86rem] font-bold text-foreground transition-colors hover:border-transparent hover:finansee-gradient-border">
          <span
            className="h-7 w-7 flex-none rounded-[var(--finansee-radius-sm)] border-2 border-white shadow-[0_0_0_1px_var(--finansee-border)]"
            style={colorGradientStyle(selectedColor)}
          />
          <span>{selectedColor.toUpperCase()}</span>
          <input
            aria-label={`Selecionar ${label.toLowerCase()}`}
            className="absolute inset-0 cursor-pointer opacity-0"
            onChange={(event) => updateColor(event.target.value)}
            type="color"
            value={colorPickerValue}
          />
        </label>
        <div className="grid grid-cols-6 gap-2" aria-label="Cores sugeridas">
          {options.map((color) => (
            <Button
              className={cn(
                "h-8 rounded-[var(--finansee-radius-sm)] border-2 border-white transition-transform hover:-translate-y-px",
                selectedColor === color
                  ? "shadow-[0_0_0_2px_var(--finansee-gradient-start)]"
                  : "shadow-[0_0_0_1px_var(--finansee-border)]"
              )}
              key={color}
              aria-label={`Usar cor ${color}`}
              style={{ backgroundImage: resolveColorGradient(color) }}
              onClick={() => updateColor(color)}
              type="button"
            />
          ))}
        </div>
        <StyledInput
          aria-label="Código hexadecimal da cor"
          onChange={(event) => updateColor(event.target.value)}
          pattern="^#[0-9A-Fa-f]{6}$"
          placeholder={defaultCategoryColor}
          value={selectedColor}
        />
      </div>
    </Field>
  );
}
