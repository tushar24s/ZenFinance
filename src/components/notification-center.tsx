"use client";

import { AnimatePresence, motion } from "framer-motion";
import { BellRing, CalendarCheck2, PiggyBank, Scissors, ShieldAlert, TrendingUp } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { Button } from "@/components/ui/button";
import { formatMoneyFromINR } from "@/lib/currency";
import { useCurrency } from "@/lib/hooks/use-currency";
import { useBudgets, useDashboardMetrics } from "@/lib/hooks/use-finance-data";
import { useZenState } from "@/lib/hooks/use-zen-state";

export function NotificationCenter() {
  const { currency } = useCurrency();
  const { state, analytics } = useZenState();
  const budgets = useBudgets();
  const dashboard = useDashboardMetrics();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const canPortal = typeof document !== "undefined";

  const messages = useMemo(() => {
    const remainingForTrip = Math.max(0, state.tripGoal.targetINR - state.tripGoal.savedINR);
    const daysLeft = Math.max(1, 30 - new Date().getDate() + 1);
    const safeDailySpend = Math.max(0, Math.round(remainingForTrip / daysLeft));
    const activeOptionalSubscriptions = state.subscriptions
      .filter((subscription) => subscription.status === "active" && !subscription.essential)
      .sort((a, b) => b.amountINR - a.amountINR);
    const topOptionalSubscription = activeOptionalSubscriptions[0];
    const incomeInr = state.salary.monthlyIncomeINR;
    const emiRatio = incomeInr > 0 ? analytics.totalMonthlyEmiINR / incomeInr : 0;
    const budgetItems = budgets.data ?? [];
    const criticalBudget = budgetItems
      .filter((budget) => budget.percentUsed >= 90)
      .sort((a, b) => b.percentUsed - a.percentUsed)[0];
    const closestBudget = [...budgetItems].sort((a, b) => b.percentUsed - a.percentUsed)[0];
    const monthlyNet = dashboard.data?.monthlyNet ?? null;

    const list: Array<{
      id: string;
      icon: typeof TrendingUp;
      title: string;
      body: string;
    }> = [];

    if (state.tripGoal.name.trim() && state.tripGoal.targetINR > state.tripGoal.savedINR) {
      list.push({
        id: "morning-reminder",
        icon: TrendingUp,
        title: "Morning Check-in",
        body: `Good morning! You have ${formatMoneyFromINR(
          safeDailySpend,
          currency,
        )} left for today to stay on track for your ${state.tripGoal.name} goal.`,
      });
    }

    if (state.zenStreak > 0 || state.lastZenCheckDate) {
      list.push({
        id: "zen-streak",
        icon: CalendarCheck2,
        title: "Daily Zen Reminder",
        body: "Did you save today? Keep non-essential spending at zero to extend your Zen streak.",
      });
    }

    if (criticalBudget) {
      list.push({
        id: "budget-critical",
        icon: ShieldAlert,
        title: "Budget Alert",
        body: `${criticalBudget.category} budget is at ${criticalBudget.percentUsed}%. Pause non-essential spend in this category today.`,
      });
    } else if (closestBudget && closestBudget.percentUsed >= 70) {
      list.push({
        id: "budget-watch",
        icon: ShieldAlert,
        title: "Budget Watch",
        body: `${closestBudget.category} is at ${closestBudget.percentUsed}%. Cap today's expense to stay under limit.`,
      });
    }

    if (topOptionalSubscription) {
      list.push({
        id: "subscription-prune",
        icon: Scissors,
        title: "Smart Saving Tip",
        body: `Pause ${topOptionalSubscription.name} and free ${formatMoneyFromINR(
          topOptionalSubscription.amountINR,
          currency,
        )} per month for goals.`,
      });
    }

    if (emiRatio >= 0.3) {
      list.push({
        id: "loan-ratio",
        icon: PiggyBank,
        title: "Loan Load Check",
        body: `Your EMI is ${Math.round(
          emiRatio * 100,
        )}% of income. Consider one extra prepayment this month to reduce future interest.`,
      });
    }

    if (monthlyNet !== null && monthlyNet < 0) {
      list.push({
        id: "monthly-net-negative",
        icon: TrendingUp,
        title: "Monthly Net Negative",
        body: `Current monthly balance is negative. Shift ${formatMoneyFromINR(
          Math.max(0, Math.round(Math.abs(monthlyNet) * 83)),
          currency,
        )} into savings discipline this cycle.`,
      });
    }

    if (state.salary.monthlyIncomeINR > 0 && new Date().getDate() === state.salary.salaryDay) {
      list.push({
        id: "salary-day",
        icon: BellRing,
        title: "Salary Day Prompt",
        body: `Salary detected! Shall we move ${formatMoneyFromINR(
          5000,
          currency,
        )} to your Emergency Fund before subscriptions kick in?`,
      });
    }

    return list.slice(0, 6);
  }, [
    analytics.totalMonthlyEmiINR,
    budgets.data,
    currency,
    dashboard.data?.monthlyNet,
    state.salary.monthlyIncomeINR,
    state.salary.salaryDay,
    state.subscriptions,
    state.zenStreak,
    state.lastZenCheckDate,
    state.tripGoal.name,
    state.tripGoal.savedINR,
    state.tripGoal.targetINR,
  ]);

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    function handlePointerDown(event: MouseEvent) {
      const target = event.target as Node;
      const isInsideTrigger = triggerRef.current?.contains(target);
      const isInsidePanel = panelRef.current?.contains(target);

      if (!isInsideTrigger && !isInsidePanel) {
        setOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  return (
    <>
      <Button
        ref={triggerRef}
        variant="ghost"
        size="icon"
        className="relative rounded-full"
        aria-label="Notifications"
        onClick={() => setOpen((previous) => !previous)}
      >
        <BellRing className="h-4 w-4" />
        {messages.length > 0 ? <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-rose-400" /> : null}
      </Button>

      {canPortal
        ? createPortal(
            <AnimatePresence>
              {open ? (
                <motion.div
                  ref={panelRef}
                  initial={{ opacity: 0, y: -10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -10, scale: 0.98 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="surface fixed right-4 top-24 z-[500] w-[340px] rounded-2xl p-3 shadow-xl sm:right-8"
                >
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-[color:var(--foreground)]">Zen Reminders</h3>
                    <span className="text-xs text-[color:var(--muted)]">{messages.length} active</span>
                  </div>

                  <div className="space-y-2">
                    {messages.length === 0 ? (
                      <article className="rounded-xl border border-[color:var(--line)] bg-[color:var(--panel)] px-3 py-3">
                        <p className="text-xs text-[color:var(--muted)]">
                          No reminders yet. Add goals or transactions to get smart suggestions.
                        </p>
                      </article>
                    ) : (
                      messages.map((message) => {
                        const Icon = message.icon;

                        return (
                          <article
                            key={message.id}
                            className="rounded-xl border border-[color:var(--line)] bg-[color:var(--panel)] px-3 py-2"
                          >
                            <div className="mb-1 flex items-center gap-2">
                              <Icon className="h-4 w-4 text-emerald-500 dark:text-emerald-300" />
                              <p className="text-xs font-semibold text-[color:var(--foreground)]">{message.title}</p>
                            </div>
                            <p className="text-xs leading-relaxed text-[color:var(--muted)]">{message.body}</p>
                          </article>
                        );
                      })
                    )}
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>,
            document.body,
          )
        : null}
    </>
  );
}
