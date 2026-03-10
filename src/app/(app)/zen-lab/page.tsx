"use client";

import { motion } from "framer-motion";
import {
  BellRing,
  CalendarDays,
  HandCoins,
  Pencil,
  Trophy,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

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
import { convertFromINR, formatMoneyFromINR } from "@/lib/currency";
import { useCurrency } from "@/lib/hooks/use-currency";
import { useCreateTransaction, useTransactions } from "@/lib/hooks/use-finance-data";
import { useZenState } from "@/lib/hooks/use-zen-state";
import { asISODate, formatCurrency } from "@/lib/utils";

type RecapMode = "monthly" | "yearly";

const cardMotion = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  transition: { type: "spring" as const, stiffness: 92, damping: 18, mass: 0.78 },
};

const NON_ESSENTIAL_CATEGORIES = new Set([
  "Food & Drink",
  "Entertainment",
  "Shopping",
  "Travel",
  "Subscriptions",
]);

function monthKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function AllocationRing({
  label,
  amountINR,
  ratio,
  color,
  currency,
}: {
  label: string;
  amountINR: number;
  ratio: number;
  color: string;
  currency: ReturnType<typeof useCurrency>["currency"];
}) {
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - ratio * circumference;

  return (
    <div className="flex flex-col items-center gap-2">
      <svg className="h-28 w-28 -rotate-90" viewBox="0 0 110 110">
        <circle cx="55" cy="55" r={radius} stroke="rgba(148,163,184,0.18)" strokeWidth="10" fill="none" />
        <circle
          cx="55"
          cy="55"
          r={radius}
          stroke={color}
          strokeWidth="10"
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[color:var(--muted)]">{label}</p>
      <p className="text-sm font-semibold text-[color:var(--foreground)]">{formatMoneyFromINR(amountINR, currency)}</p>
    </div>
  );
}

export default function ZenLabPage() {
  const { currency } = useCurrency();
  const {
    state,
    analytics,
    updateSalarySettings,
    recordSalaryDeposit,
    updateDailyZenStreak,
    unlockAudit,
  } = useZenState();
  const transactions = useTransactions({ type: "all" });
  const createTransaction = useCreateTransaction();

  const [recapMode, setRecapMode] = useState<RecapMode>("monthly");
  const [salaryAmountINR, setSalaryAmountINR] = useState(String(state.salary.monthlyIncomeINR || 68000));
  const [allocationSlider, setAllocationSlider] = useState(50);
  const [manualSalaryDialogOpen, setManualSalaryDialogOpen] = useState(false);
  const [salarySettingsOpen, setSalarySettingsOpen] = useState(false);
  const [dismissedSalaryPromptMonth, setDismissedSalaryPromptMonth] = useState<string | null>(null);
  const [editingSalaryDay, setEditingSalaryDay] = useState(String(state.salary.salaryDay));
  const [editingSalaryAmount, setEditingSalaryAmount] = useState(String(state.salary.monthlyIncomeINR));
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [paying, setPaying] = useState(false);
  const [streakNotice, setStreakNotice] = useState("");

  const currentMonth = monthKey();
  const shouldPromptSalaryDeposit =
    new Date().getDate() === state.salary.salaryDay &&
    state.salary.lastDepositMonth !== currentMonth &&
    dismissedSalaryPromptMonth !== currentMonth;
  const salaryDialogOpen = manualSalaryDialogOpen || shouldPromptSalaryDeposit;

  const txItems = useMemo(() => transactions.data ?? [], [transactions.data]);

  const recap = useMemo(() => {
    const now = new Date();

    const filtered = txItems.filter((transaction) => {
      const date = new Date(transaction.date);
      if (recapMode === "monthly") {
        return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
      }

      return date.getFullYear() === now.getFullYear();
    });

    const income = filtered
      .filter((transaction) => transaction.type === "income")
      .reduce((sum, transaction) => sum + transaction.amount, 0);

    const expense = filtered
      .filter((transaction) => transaction.type === "expense")
      .reduce((sum, transaction) => sum + transaction.amount, 0);

    return {
      income,
      expense,
      savings: income - expense,
    };
  }, [recapMode, txItems]);

  const nonEssentialToday = useMemo(() => {
    const todayIso = asISODate(new Date());

    return txItems
      .filter(
        (transaction) =>
          transaction.type === "expense" &&
          transaction.date.slice(0, 10) === todayIso &&
          NON_ESSENTIAL_CATEGORIES.has(transaction.category),
      )
      .reduce((sum, transaction) => sum + transaction.amount, 0);
  }, [txItems]);

  const savingsRate = recap.income > 0 ? Math.max(0, Math.min(1, recap.savings / recap.income)) : 0;
  const subscriptionPruningRate = Math.min(1, analytics.cancelledThisMonth / 2);
  const streakRate = Math.min(1, state.zenStreak / 30);
  const zenScore = Math.round(savingsRate * 45 + subscriptionPruningRate * 30 + streakRate * 25);

  const wantsPct = 30;
  const savingsPct = Math.round(10 + (allocationSlider / 100) * 20);
  const needsPct = 100 - wantsPct - savingsPct;

  const needsINR = Math.round(state.salary.monthlyIncomeINR * (needsPct / 100));
  const wantsINR = Math.round(state.salary.monthlyIncomeINR * (wantsPct / 100));
  const savingsINR = Math.round(state.salary.monthlyIncomeINR * (savingsPct / 100));

  if (transactions.isLoading) {
    return <div className="text-sm text-[color:var(--muted)]">Loading Salary + Zen workspace...</div>;
  }

  if (transactions.error) {
    return <div className="text-sm text-rose-400">Unable to load Salary + Zen data.</div>;
  }

  async function handleSalaryDeposit() {
    const amountInr = Number(salaryAmountINR);
    if (!Number.isFinite(amountInr) || amountInr <= 0) {
      return;
    }

    await createTransaction.mutateAsync({
      amount: convertFromINR(amountInr, "USD"),
      category: "Salary",
      date: asISODate(new Date()),
      type: "income",
      description: "Salary Day Deposit",
      note: "Auto-deposit from Salary Engine",
      is_recurring: true,
      recurring_interval: "monthly",
    });

    recordSalaryDeposit(amountInr);
    setManualSalaryDialogOpen(false);
    setDismissedSalaryPromptMonth(null);
  }

  function openSalarySettings() {
    setEditingSalaryDay(String(state.salary.salaryDay));
    setEditingSalaryAmount(String(state.salary.monthlyIncomeINR));
    setSalarySettingsOpen(true);
  }

  function handleSaveSalarySettings() {
    const salaryDay = Number(editingSalaryDay);
    const monthlyIncomeINR = Number(editingSalaryAmount);

    if (!Number.isFinite(salaryDay) || !Number.isFinite(monthlyIncomeINR)) {
      return;
    }

    updateSalarySettings({ salaryDay, monthlyIncomeINR });
    setSalaryAmountINR(String(Math.max(0, Math.round(monthlyIncomeINR))));
    setSalarySettingsOpen(false);
  }

  function handleZenStreakCheck() {
    const savedToday = nonEssentialToday === 0;
    updateDailyZenStreak(savedToday);
    setStreakNotice(
      savedToday
        ? "Great job. Streak increased because no non-essential expense was recorded today."
        : "Non-essential spending detected today. Keep tomorrow clean to rebuild your streak.",
    );
  }

  function handleUnlockAudit() {
    setPaying(true);

    setTimeout(() => {
      unlockAudit();
      setPaying(false);
      setPaywallOpen(false);
    }, 1300);
  }

  return (
    <div className="space-y-4">
      <motion.section {...cardMotion} className="surface rounded-3xl p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[color:var(--muted)]">Salary + Zen</p>
            <h2 className="mt-1 text-2xl font-semibold text-[color:var(--foreground)]">
              Salary Engine, Streaks, and Smart Allocation
            </h2>
            <p className="mt-1 text-sm text-[color:var(--muted)]">
              Dashboard is clean now. This tab handles automation and habit-forming finance.
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() => {
              setSalaryAmountINR(String(state.salary.monthlyIncomeINR));
              setManualSalaryDialogOpen(true);
            }}
          >
            <HandCoins className="h-4 w-4" />
            Salary Deposit
          </Button>
        </div>
      </motion.section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <motion.div {...cardMotion} transition={{ ...cardMotion.transition, delay: 0.02 }} className="xl:col-span-8">
          <Card className="h-full">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle>Recap Model</CardTitle>
                  <CardDescription>Monthly or yearly snapshot without cluttering the dashboard.</CardDescription>
                </div>
                <div className="flex rounded-2xl border border-[color:var(--line)] bg-[color:var(--panel)] p-1">
                  <button
                    type="button"
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                      recapMode === "monthly"
                        ? "bg-emerald-500 text-black"
                        : "text-[color:var(--muted)] hover:bg-[color:var(--panel-strong)]"
                    }`}
                    onClick={() => setRecapMode("monthly")}
                  >
                    Monthly
                  </button>
                  <button
                    type="button"
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                      recapMode === "yearly"
                        ? "bg-emerald-500 text-black"
                        : "text-[color:var(--muted)] hover:bg-[color:var(--panel-strong)]"
                    }`}
                    onClick={() => setRecapMode("yearly")}
                  >
                    Yearly
                  </button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div className="rounded-2xl border border-[color:var(--line)] bg-[color:var(--panel)] p-4">
                <p className="text-xs uppercase tracking-[0.16em] text-[color:var(--muted)]">Income</p>
                <p className="mt-2 text-xl font-semibold text-emerald-500 dark:text-emerald-300">
                  {formatCurrency(recap.income, currency)}
                </p>
              </div>
              <div className="rounded-2xl border border-[color:var(--line)] bg-[color:var(--panel)] p-4">
                <p className="text-xs uppercase tracking-[0.16em] text-[color:var(--muted)]">Expense</p>
                <p className="mt-2 text-xl font-semibold text-rose-500 dark:text-rose-200">
                  {formatCurrency(recap.expense, currency)}
                </p>
              </div>
              <div className="rounded-2xl border border-[color:var(--line)] bg-[color:var(--panel)] p-4">
                <p className="text-xs uppercase tracking-[0.16em] text-[color:var(--muted)]">Savings</p>
                <p className="mt-2 text-xl font-semibold text-[color:var(--foreground)]">
                  {formatCurrency(recap.savings, currency)}
                </p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div {...cardMotion} transition={{ ...cardMotion.transition, delay: 0.05 }} className="xl:col-span-4">
          <Card className="h-full">
            <CardHeader>
              <CardTitle>Zen Score</CardTitle>
              <CardDescription>Out of 100 from savings rate, pruning, and streak length.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="mb-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-center">
                <p className="text-4xl font-semibold text-emerald-600 dark:text-emerald-300">{zenScore}</p>
                <p className="text-xs uppercase tracking-[0.16em] text-[color:var(--muted)]">Zen Score</p>
              </div>
              <div className="space-y-2 text-xs text-[color:var(--muted)]">
                <p>Savings rate contribution: {Math.round(savingsRate * 45)} / 45</p>
                <p>Subscription pruning: {Math.round(subscriptionPruningRate * 30)} / 30</p>
                <p>Daily streak bonus: {Math.round(streakRate * 25)} / 25</p>
              </div>
              <div className="mt-4 rounded-2xl border border-[color:var(--line)] bg-[color:var(--panel)] p-3">
                <p className="text-sm font-semibold text-[color:var(--foreground)]">Daily Zen Streak: {state.zenStreak} days</p>
                <p className="mt-1 text-xs text-[color:var(--muted)]">
                  Non-essential spend today: {formatCurrency(nonEssentialToday, currency)}
                </p>
                <Button size="sm" className="mt-3 w-full" onClick={handleZenStreakCheck}>
                  Did you save today?
                </Button>
                {streakNotice ? <p className="mt-2 text-xs text-[color:var(--muted)]">{streakNotice}</p> : null}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <motion.div {...cardMotion} transition={{ ...cardMotion.transition, delay: 0.08 }} className="xl:col-span-8">
          <Card className="h-full">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle>Salary Engine (INR)</CardTitle>
                  <CardDescription>
                    Salary day prompt + adjustable split around the 50/30/20 allocation model.
                  </CardDescription>
                </div>
                <Button size="icon" variant="ghost" onClick={openSalarySettings} aria-label="Edit salary settings">
                  <Pencil className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-[180px_1fr]">
                <div className="rounded-2xl border border-[color:var(--line)] bg-[color:var(--panel)] p-3 text-xs text-[color:var(--muted)]">
                  <p className="font-semibold text-[color:var(--foreground)]">Current Salary Settings</p>
                  <p className="mt-1">Monthly salary: {formatMoneyFromINR(state.salary.monthlyIncomeINR, currency)}</p>
                  <p className="mt-1">Salary day: {state.salary.salaryDay}</p>
                </div>
                <div className="rounded-2xl border border-[color:var(--line)] bg-[color:var(--panel)] p-3 text-xs text-[color:var(--muted)]">
                  <p className="font-semibold text-[color:var(--foreground)]">Salary Day Notification</p>
                  <p className="mt-1">
                    On day {state.salary.salaryDay}, ZenFinance prompts you to deposit salary and pre-allocate savings.
                  </p>
                </div>
              </div>

              <div className="mb-4 rounded-2xl border border-[color:var(--line)] bg-[color:var(--panel)] p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[color:var(--muted)]">
                    Allocation Slider
                  </p>
                  <p className="text-xs text-[color:var(--foreground)]">
                    Needs/Wants/Savings: {needsPct}/{wantsPct}/{savingsPct}
                  </p>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={allocationSlider}
                  onChange={(event) => setAllocationSlider(Number(event.target.value))}
                  className="h-2 w-full cursor-pointer appearance-none rounded-full bg-[color:var(--panel-strong)]"
                />
                <div className="mt-2 flex items-center justify-between text-[11px] text-[color:var(--muted)]">
                  <span>Conservative (60/30/10)</span>
                  <span>Balanced (50/30/20)</span>
                  <span>Aggressive (40/30/30)</span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <AllocationRing
                  label={`Needs ${needsPct}%`}
                  amountINR={needsINR}
                  ratio={needsPct / 100}
                  color="#10b981"
                  currency={currency}
                />
                <AllocationRing
                  label={`Wants ${wantsPct}%`}
                  amountINR={wantsINR}
                  ratio={wantsPct / 100}
                  color="#f97316"
                  currency={currency}
                />
                <AllocationRing
                  label={`Savings ${savingsPct}%`}
                  amountINR={savingsINR}
                  ratio={savingsPct / 100}
                  color="#6366f1"
                  currency={currency}
                />
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div {...cardMotion} transition={{ ...cardMotion.transition, delay: 0.1 }} className="xl:col-span-4">
          <Card className="h-full">
            <CardHeader>
              <CardTitle>Challenge Mode</CardTitle>
              <CardDescription>High-energy goals with confetti and success sounds.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-2xl border border-[color:var(--line)] bg-[color:var(--panel)] p-3">
                <p className="text-sm font-semibold text-[color:var(--foreground)]">The Purge</p>
                <p className="mt-1 text-sm text-[color:var(--muted)]">
                  Cancel 2 subscriptions this month. Progress: {analytics.cancelledThisMonth}/2.
                </p>
              </div>
              <div className="rounded-2xl border border-[color:var(--line)] bg-[color:var(--panel)] p-3">
                <p className="text-sm font-semibold text-[color:var(--foreground)]">Weekend Warrior</p>
                <p className="mt-1 text-sm text-[color:var(--muted)]">
                  Spend {formatMoneyFromINR(0, currency)} on dining from Friday night to Sunday.
                </p>
              </div>
              <Button asChild className="w-full">
                <Link href="/challenges">
                  <Trophy className="h-4 w-4" />
                  Open Challenges Tab
                </Link>
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <motion.div {...cardMotion} transition={{ ...cardMotion.transition, delay: 0.12 }} className="xl:col-span-4">
          <Card className="h-full">
            <CardHeader>
              <CardTitle>Planning Tabs</CardTitle>
              <CardDescription>Loans, trips, gadgets and subscriptions moved to dedicated tabs.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-1">
              <Button asChild variant="outline">
                <Link href="/loans">Open Loans</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/trips">Open Trips</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/gadgets">Open Gadgets</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/subscriptions">Open Subscriptions</Link>
              </Button>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div {...cardMotion} transition={{ ...cardMotion.transition, delay: 0.16 }} className="xl:col-span-8">
          <Card className="h-full">
            <CardHeader>
              <CardTitle>Zen Pro: Financial Health Audit</CardTitle>
              <CardDescription>
                Soft paywall preview. Users like you saved {formatMoneyFromINR(2400, currency)} last month.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {state.auditUnlocked ? (
                <div className="space-y-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm">
                  <p className="font-semibold text-emerald-700 dark:text-emerald-300">Audit Unlocked</p>
                  <p className="text-[color:var(--foreground)]">
                    1. Cut redundant subscriptions by {formatMoneyFromINR(768, currency)}.
                  </p>
                  <p className="text-[color:var(--foreground)]">
                    2. Redirect {formatMoneyFromINR(5000, currency)} from salary day to Emergency Fund.
                  </p>
                  <p className="text-[color:var(--foreground)]">
                    3. Refactor loan EMI plan to save {formatMoneyFromINR(1200, currency)}/month.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="relative overflow-hidden rounded-2xl border border-[color:var(--line)] bg-[color:var(--panel)] p-4">
                    <div className="pointer-events-none absolute inset-0 bg-white/30 backdrop-blur-sm dark:bg-black/25" />
                    <p className="text-sm font-semibold text-[color:var(--foreground)]">Savings Opportunity Graph</p>
                    <div className="mt-3 grid grid-cols-4 gap-2">
                      {Array.from({ length: 8 }).map((_, index) => (
                        <div key={index} className="h-8 rounded-lg bg-[color:var(--panel-strong)]" />
                      ))}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-[color:var(--line)] bg-[color:var(--panel)] p-3 text-xs text-[color:var(--muted)]">
                    See your data first, pay only to unlock the full report.
                  </div>
                  <Button className="w-full" onClick={() => setPaywallOpen(true)}>
                    Unlock Zen Pro Audit ({formatMoneyFromINR(99, currency)} one-time)
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </section>

      <div className="rounded-2xl border border-[color:var(--line)] bg-[color:var(--panel)] p-3 text-xs text-[color:var(--muted)]">
        <div className="flex items-center gap-2">
          <BellRing className="h-4 w-4 text-emerald-500" />
          <p>Retention reminders active: morning budget guidance and salary-day emergency fund prompt.</p>
        </div>
        <div className="mt-2 flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-sky-500" />
          <p>Challenge celebrations trigger confetti and success tones in the Challenges tab.</p>
        </div>
      </div>

      <Dialog
        open={salaryDialogOpen}
        onOpenChange={(open) => {
          if (!open && shouldPromptSalaryDeposit) {
            setDismissedSalaryPromptMonth(currentMonth);
          }

          setManualSalaryDialogOpen(open);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Salary Day Deposit</DialogTitle>
            <DialogDescription>
              Salary day is here. Enter income in INR and auto-split with the 50/30/20 model.
            </DialogDescription>
          </DialogHeader>
          <label className="space-y-1 text-sm">
            <span className="text-[color:var(--muted)]">Monthly Income (INR)</span>
            <Input type="number" value={salaryAmountINR} onChange={(event) => setSalaryAmountINR(event.target.value)} />
          </label>
          <DialogFooter>
            <Button variant="outline" onClick={() => setManualSalaryDialogOpen(false)}>
              Later
            </Button>
            <Button onClick={handleSalaryDeposit} disabled={createTransaction.isPending}>
              {createTransaction.isPending ? "Depositing..." : "Deposit & Allocate"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={salarySettingsOpen} onOpenChange={setSalarySettingsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Salary Settings</DialogTitle>
            <DialogDescription>Update monthly salary and salary day from this panel.</DialogDescription>
          </DialogHeader>
          <label className="space-y-1 text-sm">
            <span className="text-[color:var(--muted)]">Monthly Salary (INR)</span>
            <Input
              type="number"
              min={0}
              value={editingSalaryAmount}
              onChange={(event) => setEditingSalaryAmount(event.target.value)}
            />
          </label>
          <label className="space-y-1 text-sm">
            <span className="text-[color:var(--muted)]">Salary Day (1-28)</span>
            <Input
              type="number"
              min={1}
              max={28}
              value={editingSalaryDay}
              onChange={(event) => setEditingSalaryDay(event.target.value)}
            />
          </label>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSalarySettingsOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveSalarySettings}>Save Salary</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={paywallOpen} onOpenChange={setPaywallOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Unlock Zen Pro</DialogTitle>
            <DialogDescription>
              One-time Financial Health Audit unlock for {formatMoneyFromINR(99, currency)}.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-2xl border border-[color:var(--line)] bg-[color:var(--panel)] p-3 text-sm text-[color:var(--muted)]">
            Mock payment gateway trigger. No real charge is made in this build.
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPaywallOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleUnlockAudit} disabled={paying}>
              {paying ? "Processing..." : "Pay & Unlock"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
