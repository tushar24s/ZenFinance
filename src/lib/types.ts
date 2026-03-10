export type TransactionType = "income" | "expense";

export type RecurringInterval = "none" | "monthly";

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
}

export interface Transaction {
  id: string;
  user_id: string;
  amount: number;
  category: string;
  date: string;
  type: TransactionType;
  description: string;
  note?: string;
  is_recurring?: boolean;
  recurring_interval?: RecurringInterval;
}

export interface Budget {
  id: string;
  user_id: string;
  category: string;
  limit_amount: number;
  period: "monthly";
}

export interface TransactionFilters {
  search?: string;
  category?: string;
  type?: TransactionType | "all";
}

export interface DashboardTrendPoint {
  date: string;
  income: number;
  expense: number;
  net: number;
}

export interface DashboardMetrics {
  totalBalance: number;
  monthlyIncome: number;
  monthlyExpense: number;
  monthlyNet: number;
  netWorthSparkline: Array<{ date: string; value: number }>;
  spendingByCategory: Array<{ category: string; value: number }>;
  incomeVsExpense: DashboardTrendPoint[];
}

export interface BudgetWithUsage extends Budget {
  spent: number;
  percentUsed: number;
  status: "safe" | "warn" | "danger";
}

export interface CreateTransactionInput {
  amount: number;
  category?: string;
  date: string;
  type: TransactionType;
  description: string;
  note?: string;
  is_recurring?: boolean;
  recurring_interval?: RecurringInterval;
}

export type UpdateTransactionInput = Partial<CreateTransactionInput>;

export interface CreateBudgetInput {
  category: string;
  limit_amount: number;
  period: "monthly";
}

export type UpdateBudgetInput = Partial<CreateBudgetInput>;
