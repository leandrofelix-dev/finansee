import { PiggyBank, TrendingUp } from "lucide-react";

export type PatrimonyView = "reserve" | "investments";

export const PATRIMONY_VIEWS = [
  { id: "reserve" as const, label: "Reserva de emergência", icon: PiggyBank },
  { id: "investments" as const, label: "Outros investimentos", icon: TrendingUp },
];
