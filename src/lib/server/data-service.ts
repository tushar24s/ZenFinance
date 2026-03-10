import { autoCategorize } from "@/lib/categorization";
import { DEFAULT_USER_ID } from "@/lib/constants";
import {
  createBudget as createMockBudget,
  createTransaction as createMockTransaction,
  deleteBudget as deleteMockBudget,
  deleteTransaction as deleteMockTransaction,
  getDashboardMetrics as getMockDashboardMetrics,
  listBudgets as listMockBudgets,
  listTransactions as listMockTransactions,
  resetAllFinanceData as resetMockFinanceData,
  updateBudget as updateMockBudget,
  updateTransaction as updateMockTransaction,
} from "@/lib/server/mock-db";
import { hasSupabaseAdmin, supabaseAdmin } from "@/lib/supabase/admin";
import {
  type BudgetWithUsage,
  type CreateBudgetInput,
  type CreateTransactionInput,
  type DashboardMetrics,
  type Transaction,
  type TransactionFilters,
  type UpdateBudgetInput,
  type UpdateTransactionInput,
} from "@/lib/types";

type SupabaseTransactionRecord = {
  id: string;
  user_id: string;
  amount: number | string;
  category: string;
  date: string;
  type: "income" | "expense";
  description: string;
  note: string | null;
  is_recurring: boolean | null;
  recurring_interval: "none" | "monthly" | null;
};

function normalizeTransaction(record: SupabaseTransactionRecord): Transaction {
  return {
    id: record.id,
    user_id: record.user_id,
    amount: Number(record.amount),
    category: record.category,
    date: record.date,
    type: record.type,
    description: record.description,
    note: record.note ?? undefined,
    is_recurring: record.is_recurring ?? false,
    recurring_interval: record.recurring_interval ?? "none",
  };
}

async function listTransactionsFromSupabase(
  filters: TransactionFilters = {},
  userId: string = DEFAULT_USER_ID,
): Promise<Transaction[]> {
  const client = supabaseAdmin;
  if (!client) {
    return listMockTransactions(filters, userId);
  }

  let query = client
    .from("transactions")
    .select("*")
    .eq("user_id", userId)
    .order("date", { ascending: false });

  if (filters.type && filters.type !== "all") {
    query = query.eq("type", filters.type);
  }

  if (filters.category && filters.category !== "all") {
    query = query.eq("category", filters.category);
  }

  if (filters.search?.trim()) {
    const pattern = `%${filters.search.trim()}%`;
    query = query.or(`description.ilike.${pattern},category.ilike.${pattern}`);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map((record) => normalizeTransaction(record as SupabaseTransactionRecord));
}

async function listBudgetsFromSupabase(userId: string = DEFAULT_USER_ID): Promise<BudgetWithUsage[]> {
  const client = supabaseAdmin;
  if (!client) {
    return listMockBudgets(userId);
  }

  const [{ data: budgetRows, error: budgetsError }, { data: txRows, error: transactionsError }] =
    await Promise.all([
      client.from("budgets").select("*").eq("user_id", userId),
      client.from("transactions").select("amount,category,date,type").eq("user_id", userId),
    ]);

  if (budgetsError) {
    throw new Error(budgetsError.message);
  }

  if (transactionsError) {
    throw new Error(transactionsError.message);
  }

  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const monthlyExpensesByCategory = (txRows ?? []).reduce<Record<string, number>>((acc, row) => {
    if (row.type !== "expense" || new Date(row.date).getTime() < monthStart.getTime()) {
      return acc;
    }

    acc[row.category] = (acc[row.category] ?? 0) + Number(row.amount);
    return acc;
  }, {});

  return (budgetRows ?? []).map((row) => {
    const spent = monthlyExpensesByCategory[row.category] ?? 0;
    const percentUsed = row.limit_amount <= 0 ? 0 : Math.round((spent / Number(row.limit_amount)) * 100);

    return {
      id: row.id,
      user_id: row.user_id,
      category: row.category,
      limit_amount: Number(row.limit_amount),
      period: "monthly",
      spent,
      percentUsed,
      status: percentUsed >= 90 ? "danger" : percentUsed >= 70 ? "warn" : "safe",
    };
  });
}

function buildDashboardMetrics(transactions: Transaction[]): DashboardMetrics {
  const totalBalance = transactions.reduce(
    (sum, transaction) => (transaction.type === "income" ? sum + transaction.amount : sum - transaction.amount),
    0,
  );

  const thisMonth = new Date();
  const monthStart = new Date(thisMonth.getFullYear(), thisMonth.getMonth(), 1);

  const monthlyIncome = transactions
    .filter((transaction) => transaction.type === "income" && new Date(transaction.date) >= monthStart)
    .reduce((sum, transaction) => sum + transaction.amount, 0);

  const monthlyExpense = transactions
    .filter((transaction) => transaction.type === "expense" && new Date(transaction.date) >= monthStart)
    .reduce((sum, transaction) => sum + transaction.amount, 0);

  const sparkline = [...transactions]
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(-30)
    .reduce<Array<{ date: string; value: number }>>((acc, transaction) => {
      const previous = acc.length > 0 ? acc[acc.length - 1].value : 0;
      const next = previous + (transaction.type === "income" ? transaction.amount : -transaction.amount);
      acc.push({ date: transaction.date, value: next });
      return acc;
    }, []);

  const spendingByCategoryMap = new Map<string, number>();
  for (const transaction of transactions) {
    if (transaction.type !== "expense" || new Date(transaction.date) < monthStart) {
      continue;
    }

    spendingByCategoryMap.set(
      transaction.category,
      (spendingByCategoryMap.get(transaction.category) ?? 0) + transaction.amount,
    );
  }

  const spendingByCategory = [...spendingByCategoryMap.entries()]
    .map(([category, value]) => ({ category, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);

  const monthBucket = new Map<string, { date: string; income: number; expense: number; net: number }>();
  for (const transaction of transactions) {
    const date = new Date(transaction.date);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

    if (!monthBucket.has(key)) {
      monthBucket.set(key, { date: `${key}-01`, income: 0, expense: 0, net: 0 });
    }

    const bucket = monthBucket.get(key);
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

  const incomeVsExpense = [...monthBucket.values()]
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(-6);

  return {
    totalBalance,
    monthlyIncome,
    monthlyExpense,
    monthlyNet: monthlyIncome - monthlyExpense,
    netWorthSparkline: sparkline,
    spendingByCategory,
    incomeVsExpense,
  };
}

export async function listTransactions(
  filters: TransactionFilters = {},
  userId: string = DEFAULT_USER_ID,
): Promise<Transaction[]> {
  if (!hasSupabaseAdmin) {
    return listMockTransactions(filters, userId);
  }

  try {
    return await listTransactionsFromSupabase(filters, userId);
  } catch (error) {
    console.error("Falling back to mock transactions:", error);
    return listMockTransactions(filters, userId);
  }
}

export async function createTransaction(
  input: CreateTransactionInput,
  userId: string = DEFAULT_USER_ID,
): Promise<Transaction> {
  const category = input.category && input.category !== "Auto" ? input.category : autoCategorize(input.description);

  if (!hasSupabaseAdmin || !supabaseAdmin) {
    return createMockTransaction({ ...input, category }, userId);
  }

  const payload = {
    user_id: userId,
    amount: input.amount,
    category,
    date: new Date(input.date).toISOString(),
    type: input.type,
    description: input.description,
    note: input.note ?? null,
    is_recurring: input.is_recurring ?? false,
    recurring_interval: input.is_recurring ? input.recurring_interval ?? "monthly" : "none",
  };

  try {
    const { data, error } = await supabaseAdmin.from("transactions").insert(payload).select().single();

    if (error || !data) {
      throw new Error(error?.message ?? "Unable to create transaction");
    }

    return normalizeTransaction(data as SupabaseTransactionRecord);
  } catch (error) {
    console.error("Supabase create transaction failed, using mock fallback:", error);
    return createMockTransaction({ ...input, category }, userId);
  }
}

export async function updateTransaction(
  id: string,
  input: UpdateTransactionInput,
  userId: string = DEFAULT_USER_ID,
): Promise<Transaction | null> {
  if (!hasSupabaseAdmin || !supabaseAdmin) {
    return updateMockTransaction(id, input, userId);
  }

  const updates: Record<string, unknown> = { ...input };

  if (input.category === "Auto") {
    updates.category = autoCategorize(input.description ?? "");
  }

  if (input.date) {
    updates.date = new Date(input.date).toISOString();
  }

  if (input.is_recurring === false) {
    updates.recurring_interval = "none";
  }

  try {
    const { data, error } = await supabaseAdmin
      .from("transactions")
      .update(updates)
      .eq("id", id)
      .eq("user_id", userId)
      .select()
      .maybeSingle();

    if (error) {
      throw new Error(error.message);
    }

    if (!data) {
      return null;
    }

    return normalizeTransaction(data as SupabaseTransactionRecord);
  } catch (error) {
    console.error("Supabase update transaction failed, using mock fallback:", error);
    return updateMockTransaction(id, input, userId);
  }
}

export async function deleteTransaction(id: string, userId: string = DEFAULT_USER_ID): Promise<boolean> {
  if (!hasSupabaseAdmin || !supabaseAdmin) {
    return deleteMockTransaction(id, userId);
  }

  try {
    const { error } = await supabaseAdmin
      .from("transactions")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);

    if (error) {
      throw new Error(error.message);
    }

    return true;
  } catch (error) {
    console.error("Supabase delete transaction failed, using mock fallback:", error);
    return deleteMockTransaction(id, userId);
  }
}

export async function listBudgets(userId: string = DEFAULT_USER_ID): Promise<BudgetWithUsage[]> {
  if (!hasSupabaseAdmin) {
    return listMockBudgets(userId);
  }

  try {
    return await listBudgetsFromSupabase(userId);
  } catch (error) {
    console.error("Falling back to mock budgets:", error);
    return listMockBudgets(userId);
  }
}

export async function createBudget(
  input: CreateBudgetInput,
  userId: string = DEFAULT_USER_ID,
): Promise<BudgetWithUsage> {
  if (!hasSupabaseAdmin || !supabaseAdmin) {
    return createMockBudget(input, userId);
  }

  try {
    const { data, error } = await supabaseAdmin
      .from("budgets")
      .insert({
        ...input,
        user_id: userId,
      })
      .select()
      .single();

    if (error || !data) {
      throw new Error(error?.message ?? "Unable to create budget");
    }

    const budgets = await listBudgetsFromSupabase(userId);
    const budget = budgets.find((item) => item.id === data.id);

    if (!budget) {
      throw new Error("Unable to load created budget");
    }

    return budget;
  } catch (error) {
    console.error("Supabase create budget failed, using mock fallback:", error);
    return createMockBudget(input, userId);
  }
}

export async function updateBudget(
  id: string,
  input: UpdateBudgetInput,
  userId: string = DEFAULT_USER_ID,
): Promise<BudgetWithUsage | null> {
  if (!hasSupabaseAdmin || !supabaseAdmin) {
    return updateMockBudget(id, input, userId);
  }

  try {
    const { error } = await supabaseAdmin
      .from("budgets")
      .update(input)
      .eq("id", id)
      .eq("user_id", userId);

    if (error) {
      throw new Error(error.message);
    }

    const budgets = await listBudgetsFromSupabase(userId);
    return budgets.find((budget) => budget.id === id) ?? null;
  } catch (error) {
    console.error("Supabase update budget failed, using mock fallback:", error);
    return updateMockBudget(id, input, userId);
  }
}

export async function deleteBudget(id: string, userId: string = DEFAULT_USER_ID): Promise<boolean> {
  if (!hasSupabaseAdmin || !supabaseAdmin) {
    return deleteMockBudget(id, userId);
  }

  try {
    const { error } = await supabaseAdmin
      .from("budgets")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);

    if (error) {
      throw new Error(error.message);
    }

    return true;
  } catch (error) {
    console.error("Supabase delete budget failed, using mock fallback:", error);
    return deleteMockBudget(id, userId);
  }
}

export async function resetAllFinanceData(userId: string = DEFAULT_USER_ID): Promise<boolean> {
  if (!hasSupabaseAdmin || !supabaseAdmin) {
    resetMockFinanceData(userId);
    return true;
  }

  try {
    const [txResult, budgetResult] = await Promise.all([
      supabaseAdmin.from("transactions").delete().eq("user_id", userId),
      supabaseAdmin.from("budgets").delete().eq("user_id", userId),
    ]);

    if (txResult.error) {
      throw new Error(txResult.error.message);
    }

    if (budgetResult.error) {
      throw new Error(budgetResult.error.message);
    }

    return true;
  } catch (error) {
    console.error("Supabase reset failed, using mock reset fallback:", error);
    resetMockFinanceData(userId);
    return true;
  }
}

export async function getDashboardMetrics(userId: string = DEFAULT_USER_ID): Promise<DashboardMetrics> {
  if (!hasSupabaseAdmin) {
    return getMockDashboardMetrics(userId);
  }

  try {
    const transactions = await listTransactionsFromSupabase({}, userId);
    return buildDashboardMetrics(transactions);
  } catch (error) {
    console.error("Supabase dashboard read failed, using mock fallback:", error);
    return getMockDashboardMetrics(userId);
  }
}
