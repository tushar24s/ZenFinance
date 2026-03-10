"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiRequest } from "@/lib/api-client";
import { AUTH_CHANGE_EVENT, getStoredUserEmail, USER_EMAIL_STORAGE_KEY } from "@/lib/local-auth";
import {
  type BudgetWithUsage,
  type CreateBudgetInput,
  type CreateTransactionInput,
  type DashboardMetrics,
  type Transaction,
  type TransactionFilters,
} from "@/lib/types";

function useAuthScope() {
  const [scope, setScope] = useState(() => getStoredUserEmail());

  useEffect(() => {
    function refreshScope() {
      setScope(getStoredUserEmail());
    }

    function handleStorage(event: StorageEvent) {
      if (event.key && event.key !== USER_EMAIL_STORAGE_KEY) {
        return;
      }

      refreshScope();
    }

    window.addEventListener("storage", handleStorage);
    window.addEventListener(AUTH_CHANGE_EVENT, refreshScope);

    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(AUTH_CHANGE_EVENT, refreshScope);
    };
  }, []);

  return scope;
}

const transactionKeys = {
  list: (scope: string, filters: TransactionFilters) => ["transactions", scope, filters] as const,
};

const budgetKeys = {
  list: (scope: string) => ["budgets", scope] as const,
};

const dashboardKeys = {
  metrics: (scope: string) => ["dashboard", scope] as const,
};

function createSearchParams(filters: TransactionFilters) {
  const params = new URLSearchParams();

  if (filters.search) {
    params.set("search", filters.search);
  }

  if (filters.category && filters.category !== "all") {
    params.set("category", filters.category);
  }

  if (filters.type && filters.type !== "all") {
    params.set("type", filters.type);
  }

  return params.toString();
}

export function useDashboardMetrics() {
  const scope = useAuthScope();

  return useQuery({
    queryKey: dashboardKeys.metrics(scope),
    queryFn: () => apiRequest<DashboardMetrics>("/api/dashboard"),
    enabled: scope !== "guest",
    staleTime: 3 * 60 * 1000,
    refetchInterval: 20_000,
    refetchIntervalInBackground: true,
  });
}

export function useTransactions(filters: TransactionFilters) {
  const scope = useAuthScope();
  const hasActiveFilters = Boolean(
    filters.search ||
      (filters.category && filters.category !== "all") ||
      (filters.type && filters.type !== "all"),
  );

  return useQuery({
    queryKey: transactionKeys.list(scope, filters),
    queryFn: async () => {
      const query = createSearchParams(filters);
      const endpoint = query ? `/api/transactions?${query}` : "/api/transactions";
      const response = await apiRequest<{ items: Transaction[]; total: number }>(endpoint);
      return response.items;
    },
    enabled: scope !== "guest",
    staleTime: 2 * 60 * 1000,
    refetchInterval: hasActiveFilters ? false : 20_000,
    refetchIntervalInBackground: true,
  });
}

export function useCreateTransaction() {
  const scope = useAuthScope();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateTransactionInput) =>
      apiRequest<Transaction>("/api/transactions", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["transactions", scope] }),
        queryClient.invalidateQueries({ queryKey: dashboardKeys.metrics(scope) }),
        queryClient.invalidateQueries({ queryKey: budgetKeys.list(scope) }),
      ]);
    },
  });
}

export function useDeleteTransaction() {
  const scope = useAuthScope();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) =>
      apiRequest<{ success: boolean }>(`/api/transactions/${id}`, {
        method: "DELETE",
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["transactions", scope] }),
        queryClient.invalidateQueries({ queryKey: dashboardKeys.metrics(scope) }),
        queryClient.invalidateQueries({ queryKey: budgetKeys.list(scope) }),
      ]);
    },
  });
}

export function useBudgets() {
  const scope = useAuthScope();

  return useQuery({
    queryKey: budgetKeys.list(scope),
    queryFn: async () => {
      const response = await apiRequest<{ items: BudgetWithUsage[]; total: number }>("/api/budgets");
      return response.items;
    },
    enabled: scope !== "guest",
    staleTime: 2 * 60 * 1000,
    refetchInterval: 20_000,
    refetchIntervalInBackground: true,
  });
}

export function useCreateBudget() {
  const scope = useAuthScope();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateBudgetInput) =>
      apiRequest<BudgetWithUsage>("/api/budgets", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: budgetKeys.list(scope) });
    },
  });
}

export function useUpdateBudget() {
  const scope = useAuthScope();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: Partial<CreateBudgetInput>;
    }) =>
      apiRequest<BudgetWithUsage>(`/api/budgets/${id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: budgetKeys.list(scope) }),
        queryClient.invalidateQueries({ queryKey: dashboardKeys.metrics(scope) }),
      ]);
    },
  });
}

export function useResetFinanceData() {
  const scope = useAuthScope();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () =>
      apiRequest<{ success: boolean }>("/api/reset", {
        method: "DELETE",
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["transactions", scope] }),
        queryClient.invalidateQueries({ queryKey: budgetKeys.list(scope) }),
        queryClient.invalidateQueries({ queryKey: dashboardKeys.metrics(scope) }),
      ]);
    },
  });
}
