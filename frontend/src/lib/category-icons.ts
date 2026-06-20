import {
  Car,
  CircleDollarSign,
  CreditCard,
  Dumbbell,
  Gamepad2,
  Gift,
  GraduationCap,
  HeartPulse,
  House,
  Landmark,
  PiggyBank,
  Plane,
  Shirt,
  ShoppingCart,
  Smartphone,
  Tag,
  Utensils,
  Zap,
  type LucideIcon,
} from "lucide-react";

export const categoryIconOptions: Array<{ name: string; label: string; icon: LucideIcon }> = [
  { name: "CircleDollarSign", label: "Dinheiro", icon: CircleDollarSign },
  { name: "ShoppingCart", label: "Mercado", icon: ShoppingCart },
  { name: "Utensils", label: "Comida", icon: Utensils },
  { name: "House", label: "Casa", icon: House },
  { name: "Car", label: "Carro", icon: Car },
  { name: "HeartPulse", label: "Saúde", icon: HeartPulse },
  { name: "GraduationCap", label: "Estudos", icon: GraduationCap },
  { name: "Gamepad2", label: "Lazer", icon: Gamepad2 },
  { name: "Plane", label: "Viagem", icon: Plane },
  { name: "Shirt", label: "Roupas", icon: Shirt },
  { name: "Dumbbell", label: "Fitness", icon: Dumbbell },
  { name: "PiggyBank", label: "Reserva", icon: PiggyBank },
  { name: "Landmark", label: "Banco", icon: Landmark },
  { name: "CreditCard", label: "Cartão", icon: CreditCard },
  { name: "Smartphone", label: "Serviços", icon: Smartphone },
  { name: "Zap", label: "Contas", icon: Zap },
  { name: "Gift", label: "Presentes", icon: Gift },
  { name: "Tag", label: "Outros", icon: Tag },
];

export function getCategoryIcon(icon?: string | null) {
  return categoryIconOptions.find((option) => option.name === icon)?.icon ?? Tag;
}
