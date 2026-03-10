import {
  CarFront,
  Clapperboard,
  Coffee,
  HeartPulse,
  Home,
  PiggyBank,
  Plane,
  ShoppingBag,
  Sparkles,
  Tv,
  Wallet,
  Zap,
  type LucideIcon,
} from "lucide-react";

const categoryIconMap: Record<string, LucideIcon> = {
  Salary: Wallet,
  Investments: PiggyBank,
  "Food & Drink": Coffee,
  Groceries: ShoppingBag,
  Transport: CarFront,
  Housing: Home,
  Utilities: Zap,
  Healthcare: HeartPulse,
  Entertainment: Clapperboard,
  Shopping: ShoppingBag,
  Travel: Plane,
  Subscriptions: Tv,
  Misc: Sparkles,
};

export function CategoryIcon({ category, className }: { category: string; className?: string }) {
  const Icon = categoryIconMap[category] ?? Sparkles;

  return <Icon className={className ?? "h-4 w-4"} />;
}
