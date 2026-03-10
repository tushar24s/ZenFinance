"use client";

import { motion } from "framer-motion";
import { ArrowDownRight, ArrowUpRight, Pencil, Trash2, Wallet2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { AddTransactionDialog } from "@/components/add-transaction-dialog";
import { NetWorthSparkline, SpendingAreaChart } from "@/components/charts/finance-charts";
import { TransactionFeed } from "@/components/transaction-feed";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { convertFromUSD, convertToUSD } from "@/lib/currency";
import { useCurrency } from "@/lib/hooks/use-currency";
import {
  useCreateTransaction,
  useDashboardMetrics,
  useResetFinanceData,
  useTransactions,
} from "@/lib/hooks/use-finance-data";
import { clearStoredProfileAvatar, getStoredUserEmail, getZenStateStorageKey } from "@/lib/local-auth";
import { asISODate, formatCurrency } from "@/lib/utils";

const glide = {
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  transition: { type: "spring" as const, stiffness: 95, damping: 18, mass: 0.7 },
};

export default function DashboardPage() {
  const { currency } = useCurrency();
  const dashboard = useDashboardMetrics();
  const transactions = useTransactions({ type: "all" });
  const createTransaction = useCreateTransaction();
  const resetFinanceData = useResetFinanceData();
  const [netWorthDialogOpen, setNetWorthDialogOpen] = useState(false);
  const [deleteEverythingOpen, setDeleteEverythingOpen] = useState(false);
  const [targetNetWorth, setTargetNetWorth] = useState("");
  const [netWorthNote, setNetWorthNote] = useState("");

  const spendingLast30Days = useMemo(() => {
    const tx = transactions.data ?? [];
    const map = new Map<string, number>();

    for (const transaction of tx) {
      if (transaction.type !== "expense") {
        continue;
      }

      const key = transaction.date.slice(0, 10);
      map.set(key, (map.get(key) ?? 0) + transaction.amount);
    }

    return [...map.entries()]
      .map(([date, expense]) => ({ date, expense }))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .slice(-30);
  }, [transactions.data]);

  const recentTransactions = (transactions.data ?? []).slice(0, 8);

  if (dashboard.isLoading || transactions.isLoading) {
    return <div className="text-sm text-[color:var(--muted)]">Loading dashboard...</div>;
  }

  if (dashboard.error || transactions.error || !dashboard.data) {
    return <div className="text-sm text-rose-400">Unable to load dashboard data.</div>;
  }

  async function handleAdjustNetWorth() {
    const targetInSelectedCurrency = Number(targetNetWorth);
    if (!Number.isFinite(targetInSelectedCurrency)) {
      return;
    }

    const target = convertToUSD(targetInSelectedCurrency, currency);
    const current = dashboard.data?.totalBalance ?? 0;
    const delta = Math.round((target - current) * 100) / 100;

    if (delta === 0) {
      setNetWorthDialogOpen(false);
      return;
    }

    await createTransaction.mutateAsync({
      amount: Math.abs(delta),
      category: delta >= 0 ? "Investments" : "Misc",
      date: asISODate(new Date()),
      type: delta >= 0 ? "income" : "expense",
      description: "Manual Net Worth Adjustment",
      note:
        netWorthNote.trim() ||
        `Adjusted net worth from ${formatCurrency(current, currency)} to ${formatCurrency(target, currency)}`,
    });

    setNetWorthDialogOpen(false);
    setTargetNetWorth("");
    setNetWorthNote("");
  }

  async function handleDeleteEverything() {
    await resetFinanceData.mutateAsync();

    const email = getStoredUserEmail();
    localStorage.removeItem(getZenStateStorageKey(email));
    clearStoredProfileAvatar(email);
    localStorage.removeItem("zenfinance-currency");

    setDeleteEverythingOpen(false);
    window.location.reload();
  }

  return (
    <div className="space-y-4">
      <motion.section {...glide} className="surface glow-income rounded-3xl p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[color:var(--muted)]">Total Net Worth</p>
            <h2 className="mt-1 text-4xl font-semibold text-[color:var(--foreground)]">
              {formatCurrency(dashboard.data.totalBalance, currency)}
            </h2>
            <p className="mt-2 text-sm text-[color:var(--muted)]">
              Core dashboard view with net worth + spending overview.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => {
                const editableValue = Math.round(convertFromUSD(dashboard.data.totalBalance, currency) * 100) / 100;
                setTargetNetWorth(String(editableValue));
                setNetWorthDialogOpen(true);
              }}
            >
              <Pencil className="h-4 w-4" />
              Edit Net Worth
            </Button>
            <AddTransactionDialog buttonLabel="Add Transaction" />
            <Button asChild variant="outline">
              <Link href="/zen-lab">Open Salary + Zen</Link>
            </Button>
          </div>
        </div>
        <div className="mt-4">
          <NetWorthSparkline data={dashboard.data.netWorthSparkline} />
        </div>
      </motion.section>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <motion.div {...glide} transition={{ ...glide.transition, delay: 0.02 }}>
          <Card>
            <CardHeader>
              <CardDescription>Total Balance</CardDescription>
              <CardTitle className="text-2xl">{formatCurrency(dashboard.data.totalBalance, currency)}</CardTitle>
            </CardHeader>
            <CardContent className="flex items-center gap-2 text-xs text-[color:var(--muted)]">
              <Wallet2 className="h-4 w-4" />
              Current total across all tracked cash flows.
            </CardContent>
          </Card>
        </motion.div>

        <motion.div {...glide} transition={{ ...glide.transition, delay: 0.05 }}>
          <Card>
            <CardHeader>
              <CardDescription>Monthly Income</CardDescription>
              <CardTitle className="text-2xl text-emerald-500 dark:text-emerald-300">
                +{formatCurrency(dashboard.data.monthlyIncome, currency)}
              </CardTitle>
            </CardHeader>
            <CardContent className="flex items-center gap-2 text-xs text-[color:var(--muted)]">
              <ArrowUpRight className="h-4 w-4 text-emerald-500 dark:text-emerald-300" />
              Cash inflow this month.
            </CardContent>
          </Card>
        </motion.div>

        <motion.div {...glide} transition={{ ...glide.transition, delay: 0.08 }}>
          <Card>
            <CardHeader>
              <CardDescription>Monthly Spending</CardDescription>
              <CardTitle className="text-2xl text-rose-500 dark:text-rose-200">
                -{formatCurrency(dashboard.data.monthlyExpense, currency)}
              </CardTitle>
            </CardHeader>
            <CardContent className="flex items-center gap-2 text-xs text-[color:var(--muted)]">
              <ArrowDownRight className="h-4 w-4 text-rose-500 dark:text-rose-200" />
              Outgoing spend this month.
            </CardContent>
          </Card>
        </motion.div>
      </section>

      <motion.section {...glide} transition={{ ...glide.transition, delay: 0.11 }}>
        <Card>
          <CardHeader>
            <CardTitle>Spending Trend (Last 30 Days)</CardTitle>
            <CardDescription>Daily spend intensity with smooth transitions.</CardDescription>
          </CardHeader>
          <CardContent>
            <SpendingAreaChart data={spendingLast30Days} currency={currency} />
          </CardContent>
        </Card>
      </motion.section>

      <motion.section {...glide} transition={{ ...glide.transition, delay: 0.14 }}>
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle>Recent Transactions</CardTitle>
                <CardDescription>Latest activity grouped by date.</CardDescription>
              </div>
              <Button variant="rose" onClick={() => setDeleteEverythingOpen(true)}>
                <Trash2 className="h-4 w-4" />
                Delete Everything
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <TransactionFeed transactions={recentTransactions} compact />
          </CardContent>
        </Card>
      </motion.section>

      <Dialog open={netWorthDialogOpen} onOpenChange={setNetWorthDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Current Net Worth</DialogTitle>
            <DialogDescription>
              Set a new target value. ZenFinance will add an adjustment transaction to match it.
            </DialogDescription>
          </DialogHeader>
          <label className="space-y-1 text-sm">
            <span className="text-[color:var(--muted)]">Target Net Worth</span>
            <Input
              type="number"
              step="0.01"
              placeholder={`0.00 ${currency}`}
              value={targetNetWorth}
              onChange={(event) => setTargetNetWorth(event.target.value)}
            />
          </label>
          <label className="space-y-1 text-sm">
            <span className="text-[color:var(--muted)]">Note (Optional)</span>
            <Textarea
              value={netWorthNote}
              onChange={(event) => setNetWorthNote(event.target.value)}
              placeholder="Reason for manual adjustment"
            />
          </label>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNetWorthDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleAdjustNetWorth} disabled={createTransaction.isPending}>
              {createTransaction.isPending ? "Saving..." : "Save Net Worth"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteEverythingOpen} onOpenChange={setDeleteEverythingOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Everything</DialogTitle>
            <DialogDescription>
              This clears transactions, budgets, loans, subscriptions, planner goals, and local profile preferences.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            This action cannot be undone.
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteEverythingOpen(false)}>
              Cancel
            </Button>
            <Button variant="rose" onClick={handleDeleteEverything} disabled={resetFinanceData.isPending}>
              {resetFinanceData.isPending ? "Deleting..." : "Delete Everything"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
