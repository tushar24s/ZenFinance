"use client";

import { motion } from "framer-motion";
import { ArrowDownRight, ReceiptText, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { AddTransactionDialog } from "@/components/add-transaction-dialog";
import { TransactionFeed } from "@/components/transaction-feed";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CATEGORIES } from "@/lib/constants";
import { useCurrency } from "@/lib/hooks/use-currency";
import { useDeleteTransaction, useTransactions } from "@/lib/hooks/use-finance-data";
import { formatCurrency } from "@/lib/utils";

export default function ExpensesPage() {
  const { currency } = useCurrency();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [category, setCategory] = useState("all");

  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedSearch(search);
    }, 220);

    return () => clearTimeout(timeout);
  }, [search]);

  const expenses = useTransactions({
    search: debouncedSearch,
    category,
    type: "expense",
  });
  const deleteTransaction = useDeleteTransaction();

  const expenseItems = useMemo(() => expenses.data ?? [], [expenses.data]);

  const expenseSummary = useMemo(() => {
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);

    const monthlyItems = expenseItems.filter((transaction) => new Date(transaction.date) >= monthStart);
    const monthlySpend = monthlyItems.reduce((sum, transaction) => sum + transaction.amount, 0);
    const averageSpend = expenseItems.length > 0 ? monthlySpend / Math.max(monthlyItems.length, 1) : 0;

    return {
      monthlySpend,
      monthlyCount: monthlyItems.length,
      averageSpend,
    };
  }, [expenseItems]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 95, damping: 18, mass: 0.75 }}
      className="space-y-4"
    >
      <Card>
        <CardHeader className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <CardTitle>Expenses</CardTitle>
            <CardDescription>Focused view for outgoing payments, bills, and day-to-day spend.</CardDescription>
          </div>
          <AddTransactionDialog buttonLabel="Add Expense" buttonVariant="rose" initialType="expense" />
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-[color:var(--line)] bg-[color:var(--panel-strong)] p-4">
            <p className="text-xs uppercase tracking-[0.18em] text-[color:var(--muted)]">Spent This Month</p>
            <p className="mt-2 text-2xl font-semibold text-rose-500 dark:text-rose-200">
              {formatCurrency(expenseSummary.monthlySpend, currency)}
            </p>
          </div>
          <div className="rounded-2xl border border-[color:var(--line)] bg-[color:var(--panel-strong)] p-4">
            <p className="text-xs uppercase tracking-[0.18em] text-[color:var(--muted)]">Expense Entries</p>
            <p className="mt-2 text-2xl font-semibold text-[color:var(--foreground)]">{expenseSummary.monthlyCount}</p>
          </div>
          <div className="rounded-2xl border border-[color:var(--line)] bg-[color:var(--panel-strong)] p-4">
            <p className="text-xs uppercase tracking-[0.18em] text-[color:var(--muted)]">Average Ticket</p>
            <p className="mt-2 text-2xl font-semibold text-[color:var(--foreground)]">
              {formatCurrency(expenseSummary.averageSpend, currency)}
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Expense Feed</CardTitle>
          <CardDescription>Search and filter only outgoing transactions.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1fr_220px_120px]">
            <label className="relative">
              <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-[color:var(--muted)]" />
              <Input
                placeholder="Search merchant or category"
                className="pl-9"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>

            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger>
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                {CATEGORIES.map((entry) => (
                  <SelectItem key={entry} value={entry}>
                    {entry}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              variant="outline"
              onClick={() => {
                setSearch("");
                setCategory("all");
              }}
            >
              Reset
            </Button>
          </div>

          {expenses.isLoading ? (
            <div className="rounded-2xl border border-[color:var(--line)] bg-[color:var(--panel)] p-6 text-sm text-[color:var(--muted)]">
              Loading expenses...
            </div>
          ) : expenseItems.length === 0 ? (
            <div className="rounded-2xl border border-[color:var(--line)] bg-[color:var(--panel)] p-6">
              <div className="flex items-start gap-3">
                <div className="rounded-2xl border border-rose-400/20 bg-rose-400/10 p-2">
                  <ReceiptText className="h-5 w-5 text-rose-400" />
                </div>
                <div className="space-y-2">
                  <p className="text-sm font-medium text-[color:var(--foreground)]">No expenses match these filters.</p>
                  <p className="text-sm text-[color:var(--muted)]">
                    Track your first outgoing payment to start building the expense history.
                  </p>
                  <div className="pt-1">
                    <AddTransactionDialog buttonLabel="Add Expense" buttonVariant="rose" initialType="expense" />
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <TransactionFeed transactions={expenseItems} onDelete={(id) => deleteTransaction.mutate(id)} />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Expense View</CardTitle>
          <CardDescription>Everything here is already filtered to expense-only entries.</CardDescription>
        </CardHeader>
        <CardContent className="flex items-center gap-2 text-sm text-[color:var(--muted)]">
          <ArrowDownRight className="h-4 w-4 text-rose-500 dark:text-rose-200" />
          Use this page when you want to review outgoing cash flow without income mixed into the feed.
        </CardContent>
      </Card>
    </motion.div>
  );
}
