import { endOfMonth, startOfMonth } from "date-fns";

import { autoCategorize } from "@/lib/categorization";
import { DEFAULT_USER_ID } from "@/lib/constants";
import {
  type Budget,
  type BudgetWithUsage,
  type CreateBudgetInput,
  type CreateTransactionInput,
  type DashboardMetrics,
  type Transaction,
  type TransactionFilters,
  type UpdateBudgetInput,
  type UpdateTransactionInput,
} from "@/lib/types";

const today = new Date();

type UserStore = {
  transactions: Transaction[];
  budgets: Budget[];
};

type Store = {
  users: Record<string, UserStore>;
};

type LegacyStore = {
  transactions: Transaction[];
  budgets: Budget[];
};

declare global {
  var __ZENFINANCE_STORE__: Store | LegacyStore | undefined;
}

function normalizeUserId(userId: string) {
  return userId.trim() || DEFAULT_USER_ID;
}

function seedTransactions(): Transaction[] {
  return [];
}

function seedBudgets(): Budget[] {
  return [];
}

function normalizeStoreState(existing: Store | LegacyStore | undefined): Store {
  if (!existing) {
    return {
      users: {
        [DEFAULT_USER_ID]: {
          transactions: seedTransactions(),
          budgets: seedBudgets(),
        },
      },
    };
  }

  if ("users" in existing) {
    return existing;
  }

  return {
    users: {
      [DEFAULT_USER_ID]: {
        transactions: existing.transactions ?? seedTransactions(),
        budgets: existing.budgets ?? seedBudgets(),
      },
    },
  };
}

const store: Store = (() => {
  const initial = normalizeStoreState(globalThis.__ZENFINANCE_STORE__);
  globalThis.__ZENFINANCE_STORE__ = initial;
  return initial;
})();

function getUserStore(userId: string = DEFAULT_USER_ID): UserStore {
  const key = normalizeUserId(userId);

  if (!store.users[key]) {
    store.users[key] = {
      transactions: seedTransactions(),
      budgets: seedBudgets(),
    };
  }

  return store.users[key];
}

function inCurrentMonth(dateISO: string) {
  const value = new Date(dateISO).getTime();
  return value >= startOfMonth(today).getTime() && value <= endOfMonth(today).getTime();
}

function summarizeDashboard(transactions: Transaction[]): DashboardMetrics {
  const monthlyIncome = transactions
    .filter((transaction) => transaction.type === "income" && inCurrentMonth(transaction.date))
    .reduce((sum, transaction) => sum + transaction.amount, 0);

  const monthlyExpense = transactions
    .filter((transaction) => transaction.type === "expense" && inCurrentMonth(transaction.date))
    .reduce((sum, transaction) => sum + transaction.amount, 0);

  const totalBalance = transactions.reduce(
    (sum, transaction) => (transaction.type === "income" ? sum + transaction.amount : sum - transaction.amount),
    0,
  );

  const byCategoryMap = new Map<string, number>();
  for (const transaction of transactions) {
    if (transaction.type !== "expense" || !inCurrentMonth(transaction.date)) {
      continue;
    }

    byCategoryMap.set(
      transaction.category,
      (byCategoryMap.get(transaction.category) ?? 0) + transaction.amount,
    );
  }

  const spendingByCategory = [...byCategoryMap.entries()]
    .map(([category, value]) => ({ category, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);

  const rolling = [...transactions]
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(-30);

  const rollingDelta = rolling.reduce(
    (sum, transaction) => sum + (transaction.type === "income" ? transaction.amount : -transaction.amount),
    0,
  );

  let runningBalance = totalBalance - rollingDelta;
  const netWorthSparkline = rolling.map((transaction) => {
    runningBalance += transaction.type === "income" ? transaction.amount : -transaction.amount;

    return {
      date: transaction.date,
      value: runningBalance,
    };
  });

  const monthBuckets = new Map<string, { date: string; income: number; expense: number; net: number }>();
  for (const transaction of transactions) {
    const date = new Date(transaction.date);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

    if (!monthBuckets.has(key)) {
      monthBuckets.set(key, {
        date: `${key}-01`,
        income: 0,
        expense: 0,
        net: 0,
      });
    }

    const bucket = monthBuckets.get(key);
    if (!bucket) {
      continue;
    }

    if (transaction.type === "income") {
      bucket.income += transaction.amount;
      bucket.net += transaction.amount;
    } else {
      bucket.expense += transaction.amount;
      bucket.net -= transaction.amount;
    }
  }

  const incomeVsExpense = [...monthBuckets.values()]
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(-6);

  return {
    totalBalance,
    monthlyIncome,
    monthlyExpense,
    monthlyNet: monthlyIncome - monthlyExpense,
    netWorthSparkline,
    spendingByCategory,
    incomeVsExpense,
  };
}

function calculateBudgetUsage(
  budget: Budget,
  transactions: Transaction[],
): Omit<BudgetWithUsage, keyof Budget> {
  const spent = transactions
    .filter(
      (transaction) =>
        transaction.type === "expense" &&
        transaction.category === budget.category &&
        inCurrentMonth(transaction.date),
    )
    .reduce((sum, transaction) => sum + transaction.amount, 0);

  const percentUsed = budget.limit_amount <= 0 ? 0 : Math.round((spent / budget.limit_amount) * 100);
  const status = percentUsed >= 90 ? "danger" : percentUsed >= 70 ? "warn" : "safe";

  return { spent, percentUsed, status };
}

export function listTransactions(
  filters: TransactionFilters = {},
  userId: string = DEFAULT_USER_ID,
): Transaction[] {
  const userStore = getUserStore(userId);
  const search = filters.search?.trim().toLowerCase();

  return userStore.transactions.filter((transaction) => {
    if (filters.type && filters.type !== "all" && transaction.type !== filters.type) {
      return false;
    }

    if (filters.category && filters.category !== "all" && transaction.category !== filters.category) {
      return false;
    }

    if (!search) {
      return true;
    }

    return `${transaction.description} ${transaction.category}`.toLowerCase().includes(search);
  });
}

export function createTransaction(
  input: CreateTransactionInput,
  userId: string = DEFAULT_USER_ID,
): Transaction {
  const userStore = getUserStore(userId);
  const resolvedCategory =
    input.category && input.category !== "Auto" ? input.category : autoCategorize(input.description);

  const transaction: Transaction = {
    id: crypto.randomUUID(),
    user_id: normalizeUserId(userId),
    amount: input.amount,
    category: resolvedCategory,
    date: new Date(input.date).toISOString(),
    type: input.type,
    description: input.description,
    note: input.note,
    is_recurring: input.is_recurring ?? false,
    recurring_interval: input.is_recurring ? input.recurring_interval ?? "monthly" : "none",
  };

  userStore.transactions = [transaction, ...userStore.transactions];
  return transaction;
}

export function updateTransaction(
  id: string,
  input: UpdateTransactionInput,
  userId: string = DEFAULT_USER_ID,
): Transaction | null {
  const userStore = getUserStore(userId);
  const index = userStore.transactions.findIndex((transaction) => transaction.id === id);
  if (index === -1) {
    return null;
  }

  const existing = userStore.transactions[index];
  const merged: Transaction = {
    ...existing,
    ...input,
    user_id: normalizeUserId(userId),
    date: input.date ? new Date(input.date).toISOString() : existing.date,
    category:
      input.category === "Auto"
        ? autoCategorize(input.description ?? existing.description)
        : input.category ?? existing.category,
    recurring_interval:
      input.is_recurring === false
        ? "none"
        : input.recurring_interval ?? existing.recurring_interval ?? "none",
  };

  userStore.transactions[index] = merged;
  return merged;
}

export function deleteTransaction(id: string, userId: string = DEFAULT_USER_ID): boolean {
  const userStore = getUserStore(userId);
  const countBefore = userStore.transactions.length;
  userStore.transactions = userStore.transactions.filter((transaction) => transaction.id !== id);
  return userStore.transactions.length < countBefore;
}

export function listBudgets(userId: string = DEFAULT_USER_ID): BudgetWithUsage[] {
  const userStore = getUserStore(userId);

  return userStore.budgets.map((budget) => ({
    ...budget,
    ...calculateBudgetUsage(budget, userStore.transactions),
  }));
}

export function createBudget(input: CreateBudgetInput, userId: string = DEFAULT_USER_ID): BudgetWithUsage {
  const userStore = getUserStore(userId);

  const budget: Budget = {
    id: crypto.randomUUID(),
    user_id: normalizeUserId(userId),
    category: input.category,
    limit_amount: input.limit_amount,
    period: input.period,
  };

  userStore.budgets = [budget, ...userStore.budgets];

  return {
    ...budget,
    ...calculateBudgetUsage(budget, userStore.transactions),
  };
}

export function updateBudget(
  id: string,
  input: UpdateBudgetInput,
  userId: string = DEFAULT_USER_ID,
): BudgetWithUsage | null {
  const userStore = getUserStore(userId);
  const index = userStore.budgets.findIndex((budget) => budget.id === id);
  if (index === -1) {
    return null;
  }

  const updated = { ...userStore.budgets[index], ...input, user_id: normalizeUserId(userId) };
  userStore.budgets[index] = updated;

  return {
    ...updated,
    ...calculateBudgetUsage(updated, userStore.transactions),
  };
}

export function deleteBudget(id: string, userId: string = DEFAULT_USER_ID): boolean {
  const userStore = getUserStore(userId);
  const countBefore = userStore.budgets.length;
  userStore.budgets = userStore.budgets.filter((budget) => budget.id !== id);
  return userStore.budgets.length < countBefore;
}

export function getDashboardMetrics(userId: string = DEFAULT_USER_ID): DashboardMetrics {
  const userStore = getUserStore(userId);
  return summarizeDashboard(userStore.transactions);
}

export function resetAllFinanceData(userId: string = DEFAULT_USER_ID) {
  const key = normalizeUserId(userId);
  store.users[key] = {
    transactions: seedTransactions(),
    budgets: seedBudgets(),
  };
}
