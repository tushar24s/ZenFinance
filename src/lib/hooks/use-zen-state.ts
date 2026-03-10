"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AUTH_CHANGE_EVENT,
  getStoredUserEmail,
  USER_EMAIL_STORAGE_KEY,
  ZEN_STATE_STORAGE_PREFIX,
} from "@/lib/local-auth";

export type SubscriptionStatus = "active" | "cancelled";

export interface SubscriptionItem {
  id: string;
  name: string;
  amountINR: number;
  status: SubscriptionStatus;
  essential: boolean;
  cancelledAt?: string;
}

export interface LoanItem {
  id: string;
  name: string;
  balanceINR: number;
  emiINR: number;
  durationMonths: number;
}

export interface PlannerGoal {
  name: string;
  targetINR: number;
  savedINR: number;
}

export interface SalaryEngineState {
  salaryDay: number;
  monthlyIncomeINR: number;
  lastDepositMonth: string | null;
}

export interface ZenState {
  salary: SalaryEngineState;
  subscriptions: SubscriptionItem[];
  loans: LoanItem[];
  tripGoal: PlannerGoal;
  gadgetGoal: PlannerGoal;
  zenStreak: number;
  lastZenCheckDate: string | null;
  auditUnlocked: boolean;
}

function resolveStorageKey() {
  return `${ZEN_STATE_STORAGE_PREFIX}:${getStoredUserEmail()}`;
}

const DEFAULT_STATE: ZenState = {
  salary: {
    salaryDay: 1,
    monthlyIncomeINR: 0,
    lastDepositMonth: null,
  },
  subscriptions: [],
  loans: [],
  tripGoal: {
    name: "",
    targetINR: 0,
    savedINR: 0,
  },
  gadgetGoal: {
    name: "",
    targetINR: 0,
    savedINR: 0,
  },
  zenStreak: 0,
  lastZenCheckDate: null,
  auditUnlocked: false,
};

function readZenState(storageKey: string = resolveStorageKey()): ZenState {
  if (typeof window === "undefined") {
    return DEFAULT_STATE;
  }

  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) {
      return DEFAULT_STATE;
    }

    const parsed = JSON.parse(raw) as Partial<ZenState>;

    const normalizedLoans = (parsed.loans ?? []).map((loan, index) => {
      const fallback = DEFAULT_STATE.loans[index] ?? {
        id: createId("loan"),
        name: "Loan",
        balanceINR: 0,
        emiINR: 0,
        durationMonths: 1,
      };
      const rawDuration = Number((loan as Partial<LoanItem>).durationMonths ?? fallback.durationMonths);

      return {
        id: loan.id ?? createId("loan"),
        name: loan.name ?? fallback.name,
        balanceINR: Number.isFinite(Number(loan.balanceINR)) ? Number(loan.balanceINR) : fallback.balanceINR,
        emiINR: Number.isFinite(Number(loan.emiINR)) ? Number(loan.emiINR) : fallback.emiINR,
        durationMonths: Number.isFinite(rawDuration) ? Math.max(1, Math.floor(rawDuration)) : fallback.durationMonths,
      };
    });

    return {
      ...DEFAULT_STATE,
      ...parsed,
      salary: {
        ...DEFAULT_STATE.salary,
        ...(parsed.salary ?? {}),
      },
      subscriptions: parsed.subscriptions ?? DEFAULT_STATE.subscriptions,
      loans: normalizedLoans,
      tripGoal: {
        ...DEFAULT_STATE.tripGoal,
        ...(parsed.tripGoal ?? {}),
      },
      gadgetGoal: {
        ...DEFAULT_STATE.gadgetGoal,
        ...(parsed.gadgetGoal ?? {}),
      },
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function currentMonthKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function createId(prefix: string) {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}-${crypto.randomUUID()}`;
  }

  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1_000_000)}`;
}

export function useZenState() {
  const [storageKey, setStorageKey] = useState(() => resolveStorageKey());
  const [state, setState] = useState<ZenState>(() => readZenState(storageKey));

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(state));
  }, [state, storageKey]);

  useEffect(() => {
    function refreshState() {
      const nextKey = resolveStorageKey();
      setStorageKey(nextKey);
      setState(readZenState(nextKey));
    }

    function handleStorage(event: StorageEvent) {
      if (event.key === null) {
        refreshState();
        return;
      }

      if (event.key === USER_EMAIL_STORAGE_KEY) {
        const nextKey = resolveStorageKey();
        setStorageKey(nextKey);
        setState(readZenState(nextKey));
        return;
      }

      if (event.key !== storageKey || !event.newValue) {
        return;
      }

      setState(readZenState(storageKey));
    }

    window.addEventListener("storage", handleStorage);
    window.addEventListener(AUTH_CHANGE_EVENT, refreshState);

    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(AUTH_CHANGE_EVENT, refreshState);
    };
  }, [storageKey]);

  const setSalaryDay = useCallback((salaryDay: number) => {
    const normalized = Math.min(28, Math.max(1, Math.floor(salaryDay)));
    setState((previous) => ({
      ...previous,
      salary: {
        ...previous.salary,
        salaryDay: normalized,
      },
    }));
  }, []);

  const updateSalarySettings = useCallback(
    ({
      salaryDay,
      monthlyIncomeINR,
    }: {
      salaryDay: number;
      monthlyIncomeINR: number;
    }) => {
      const normalizedDay = Math.min(28, Math.max(1, Math.floor(salaryDay)));
      const normalizedIncome = Math.max(0, Math.round(monthlyIncomeINR));

      setState((previous) => ({
        ...previous,
        salary: {
          ...previous.salary,
          salaryDay: normalizedDay,
          monthlyIncomeINR: normalizedIncome,
        },
      }));
    },
    [],
  );

  const recordSalaryDeposit = useCallback((monthlyIncomeINR: number) => {
    setState((previous) => ({
      ...previous,
      salary: {
        ...previous.salary,
        monthlyIncomeINR,
        lastDepositMonth: currentMonthKey(),
      },
    }));
  }, []);

  const setTripSaved = useCallback((savedINR: number) => {
    setState((previous) => ({
      ...previous,
      tripGoal: {
        ...previous.tripGoal,
        savedINR: Math.max(0, savedINR),
      },
    }));
  }, []);

  const updateTripGoal = useCallback((goal: PlannerGoal) => {
    setState((previous) => ({
      ...previous,
      tripGoal: {
        name: goal.name.trim() || previous.tripGoal.name,
        targetINR: Math.max(0, goal.targetINR),
        savedINR: Math.max(0, goal.savedINR),
      },
    }));
  }, []);

  const setGadgetSaved = useCallback((savedINR: number) => {
    setState((previous) => ({
      ...previous,
      gadgetGoal: {
        ...previous.gadgetGoal,
        savedINR: Math.max(0, savedINR),
      },
    }));
  }, []);

  const updateGadgetGoal = useCallback((goal: PlannerGoal) => {
    setState((previous) => ({
      ...previous,
      gadgetGoal: {
        name: goal.name.trim() || previous.gadgetGoal.name,
        targetINR: Math.max(0, goal.targetINR),
        savedINR: Math.max(0, goal.savedINR),
      },
    }));
  }, []);

  const addLoan = useCallback((loan: Omit<LoanItem, "id">) => {
    const normalizedDuration = Math.max(1, Math.floor(loan.durationMonths || 1));

    setState((previous) => ({
      ...previous,
      loans: [
        ...previous.loans,
        {
          id: createId("loan"),
          name: loan.name.trim() || "New Loan",
          balanceINR: Math.max(0, loan.balanceINR),
          emiINR: Math.max(0, loan.emiINR),
          durationMonths: normalizedDuration,
        },
      ],
    }));
  }, []);

  const updateLoan = useCallback((id: string, updates: Partial<Omit<LoanItem, "id">>) => {
    setState((previous) => ({
      ...previous,
      loans: previous.loans.map((loan) => {
        if (loan.id !== id) {
          return loan;
        }

        return {
          ...loan,
          name: updates.name?.trim() || loan.name,
          balanceINR:
            typeof updates.balanceINR === "number" ? Math.max(0, updates.balanceINR) : loan.balanceINR,
          emiINR: typeof updates.emiINR === "number" ? Math.max(0, updates.emiINR) : loan.emiINR,
          durationMonths:
            typeof updates.durationMonths === "number"
              ? Math.max(1, Math.floor(updates.durationMonths))
              : loan.durationMonths,
        };
      }),
    }));
  }, []);

  const deleteLoan = useCallback((id: string) => {
    setState((previous) => ({
      ...previous,
      loans: previous.loans.filter((loan) => loan.id !== id),
    }));
  }, []);

  const addSubscription = useCallback(
    (subscription: Omit<SubscriptionItem, "id" | "cancelledAt"> & { cancelledAt?: string }) => {
      const status: SubscriptionStatus = subscription.status === "cancelled" ? "cancelled" : "active";

      setState((previous) => ({
        ...previous,
        subscriptions: [
          ...previous.subscriptions,
          {
            id: createId("sub"),
            name: subscription.name.trim() || "New Subscription",
            amountINR: Math.max(0, subscription.amountINR),
            essential: Boolean(subscription.essential),
            status,
            cancelledAt: status === "cancelled" ? subscription.cancelledAt ?? new Date().toISOString() : undefined,
          },
        ],
      }));
    },
    [],
  );

  const updateSubscription = useCallback(
    (
      id: string,
      updates: Partial<Omit<SubscriptionItem, "id" | "cancelledAt">> & { cancelledAt?: string | undefined },
    ) => {
      setState((previous) => ({
        ...previous,
        subscriptions: previous.subscriptions.map((subscription) => {
          if (subscription.id !== id) {
            return subscription;
          }

          const nextStatus: SubscriptionStatus =
            updates.status === "cancelled"
              ? "cancelled"
              : updates.status === "active"
                ? "active"
                : subscription.status;

          return {
            ...subscription,
            name: updates.name?.trim() || subscription.name,
            amountINR:
              typeof updates.amountINR === "number"
                ? Math.max(0, updates.amountINR)
                : subscription.amountINR,
            essential: typeof updates.essential === "boolean" ? updates.essential : subscription.essential,
            status: nextStatus,
            cancelledAt:
              nextStatus === "cancelled"
                ? updates.cancelledAt ?? subscription.cancelledAt ?? new Date().toISOString()
                : undefined,
          };
        }),
      }));
    },
    [],
  );

  const deleteSubscription = useCallback((id: string) => {
    setState((previous) => ({
      ...previous,
      subscriptions: previous.subscriptions.filter((subscription) => subscription.id !== id),
    }));
  }, []);

  const toggleSubscriptionStatus = useCallback((id: string) => {
    setState((previous) => ({
      ...previous,
      subscriptions: previous.subscriptions.map((subscription) => {
        if (subscription.id !== id) {
          return subscription;
        }

        const nextStatus: SubscriptionStatus = subscription.status === "active" ? "cancelled" : "active";

        return {
          ...subscription,
          status: nextStatus,
          cancelledAt: nextStatus === "cancelled" ? new Date().toISOString() : undefined,
        };
      }),
    }));
  }, []);

  const updateDailyZenStreak = useCallback((savedToday: boolean) => {
    setState((previous) => {
      const todayKey = new Date().toISOString().slice(0, 10);
      if (previous.lastZenCheckDate === todayKey) {
        return previous;
      }

      return {
        ...previous,
        zenStreak: savedToday ? previous.zenStreak + 1 : 0,
        lastZenCheckDate: todayKey,
      };
    });
  }, []);

  const unlockAudit = useCallback(() => {
    setState((previous) => ({
      ...previous,
      auditUnlocked: true,
    }));
  }, []);

  const analytics = useMemo(() => {
    const activeSubscriptions = state.subscriptions.filter((subscription) => subscription.status === "active");
    const cancelledThisMonth = state.subscriptions.filter((subscription) => {
      if (subscription.status !== "cancelled" || !subscription.cancelledAt) {
        return false;
      }

      return subscription.cancelledAt.startsWith(currentMonthKey());
    }).length;

    return {
      activeSubscriptionCostINR: activeSubscriptions.reduce(
        (sum, subscription) => sum + subscription.amountINR,
        0,
      ),
      cancelledThisMonth,
      totalMonthlyEmiINR: state.loans.reduce((sum, loan) => sum + loan.emiINR, 0),
      averageLoanDurationMonths:
        state.loans.length === 0
          ? 0
          : Math.round(
              state.loans.reduce((sum, loan) => sum + loan.durationMonths, 0) / state.loans.length,
            ),
    };
  }, [state]);

  return {
    state,
    analytics,
    setSalaryDay,
    updateSalarySettings,
    recordSalaryDeposit,
    setTripSaved,
    updateTripGoal,
    setGadgetSaved,
    updateGadgetGoal,
    addLoan,
    updateLoan,
    deleteLoan,
    addSubscription,
    updateSubscription,
    deleteSubscription,
    toggleSubscriptionStatus,
    updateDailyZenStreak,
    unlockAudit,
  };
}
