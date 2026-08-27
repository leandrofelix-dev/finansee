import { ACCENT_PRESETS, isAccentReadable, normalizeAccentHex } from "@/lib/accent-color";
import { useAccentColor } from "@/hooks/useAccentColor";
import { cn } from "@/lib/utils";
import { useState } from "react";

export function AccentColorPicker() {
  const { accentColor, setAccentColor } = useAccentColor();
  const [custom, setCustom] = useState(accentColor);
  const [error, setError] = useState<string | null>(null);

  const apply = async (hex: string) => {
    const normalized = normalizeAccentHex(hex);
    if (!normalized) {
      setError("Use um hexadecimal no formato #RRGGBB.");
      return;
    }
    if (!isAccentReadable(normalized)) {
      setError("Essa cor não tem contraste suficiente com o texto do botão.");
      return;
    }
    setError(null);
    setCustom(normalized);
    await setAccentColor(normalized);
  };

  return (
    <div className="grid gap-3">
      <p className="text-sm text-muted-foreground">Cor primária do app</p>
      <div className="flex flex-wrap gap-2">
        {ACCENT_PRESETS.map((preset) => (
          <button
            aria-label={preset.label}
            aria-pressed={accentColor === preset.value}
            className={cn(
              "size-8 rounded-full border-2 border-white",
              accentColor === preset.value
                ? "ring-2 ring-[var(--finansee-text)]"
                : "ring-1 ring-[var(--finansee-border)]"
            )}
            key={preset.id}
            onClick={() => void apply(preset.value)}
            style={{ background: preset.value }}
            title={preset.label}
            type="button"
          />
        ))}
      </div>
      <label className="grid gap-1 text-xs font-medium text-muted-foreground">
        Personalizar
        <input
          className="h-10 rounded-[var(--finansee-radius)] border border-border bg-card px-3 text-sm text-foreground"
          onBlur={() => void apply(custom)}
          onChange={(event) => setCustom(event.target.value)}
          pattern="^#[0-9A-Fa-f]{6}$"
          value={custom}
        />
      </label>
      {error ? <p className="text-xs text-[var(--finansee-danger-fg)]">{error}</p> : null}
    </div>
  );
}
