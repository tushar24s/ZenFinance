export const APP_NAME = "ZenFinance";

export const CATEGORIES = [
  "Salary",
  "Investments",
  "Food & Drink",
  "Groceries",
  "Transport",
  "Housing",
  "Utilities",
  "Healthcare",
  "Entertainment",
  "Shopping",
  "Travel",
  "Subscriptions",
  "Misc",
] as const;

export const CATEGORY_COLORS: Record<string, string> = {
  Salary: "#10b981",
  Investments: "#22c55e",
  "Food & Drink": "#f97316",
  Groceries: "#84cc16",
  Transport: "#06b6d4",
  Housing: "#f43f5e",
  Utilities: "#eab308",
  Healthcare: "#ec4899",
  Entertainment: "#a855f7",
  Shopping: "#f59e0b",
  Travel: "#3b82f6",
  Subscriptions: "#fb7185",
  Misc: "#94a3b8",
};

export const DEFAULT_USER_ID = "demo-user";
