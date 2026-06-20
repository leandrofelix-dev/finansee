import { Moon, Sun } from "lucide-react";
import { IconButton } from "@/components/atoms/Button";
import { useTheme } from "@/hooks/useTheme";

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <IconButton
      aria-label={theme === "dark" ? "Ativar modo claro" : "Ativar modo escuro"}
      label={theme === "dark" ? "Modo claro" : "Modo escuro"}
      onClick={toggleTheme}
      type="button"
      variant="secondary"
    >
      {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
    </IconButton>
  );
}
