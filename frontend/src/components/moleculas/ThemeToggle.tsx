import { Monitor, Moon, Sun } from "lucide-react";
import { Button, IconButton } from "@/components/atoms/Button";
import { useTheme, type ThemePreference } from "@/hooks/useTheme";
import { cn } from "@/lib/utils";

type ThemeToggleProps = {
  className?: string;
  variant?: "icon" | "settings";
};

const PREFERENCE_OPTIONS: Array<{
  id: ThemePreference;
  label: string;
  icon: typeof Sun;
}> = [
  { id: "light", label: "Claro", icon: Sun },
  { id: "dark", label: "Escuro", icon: Moon },
  { id: "system", label: "Seguir o sistema", icon: Monitor },
];

export function ThemeToggle({ className, variant = "icon" }: ThemeToggleProps) {
  const { theme, preference, setTheme } = useTheme();

  if (variant === "settings") {
    return (
      <div className={cn("grid gap-3", className)}>
        <div className="grid gap-2 sm:grid-cols-3">
          {PREFERENCE_OPTIONS.map((option) => {
            const Icon = option.icon;
            const isActive = preference === option.id;

            return (
              <Button
                key={option.id}
                aria-pressed={isActive}
                className={cn(
                  "justify-center gap-2 px-2",
                  option.id === "system" && "sm:px-2",
                  isActive && "ring-2 ring-ring"
                )}
                onClick={() => setTheme(option.id)}
                type="button"
                variant="secondary"
              >
                <Icon size={16} />
                <span className="truncate">{option.label}</span>
              </Button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <IconButton
      aria-label={theme === "dark" ? "Ativar modo claro" : "Ativar modo escuro"}
      className={className}
      label={theme === "dark" ? "Modo claro" : "Modo escuro"}
      onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
      type="button"
      variant="secondary"
    >
      {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
    </IconButton>
  );
}
