"use client";

import { motion } from "framer-motion";
import { Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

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
import { useDeleteTransaction, useTransactions } from "@/lib/hooks/use-finance-data";
import { type TransactionFilters } from "@/lib/types";

export default function TransactionsPage() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [type, setType] = useState<"all" | "income" | "expense">("all");

  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedSearch(search);
    }, 220);

    return () => clearTimeout(timeout);
  }, [search]);

  const filters = useMemo<TransactionFilters>(
    () => ({
      search: debouncedSearch,
      category,
      type,
    }),
    [category, debouncedSearch, type],
  );

  const transactions = useTransactions(filters);
  const deleteTransaction = useDeleteTransaction();

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 95, damping: 18, mass: 0.75 }}
      className="space-y-4"
    >
      <Card>
        <CardHeader>
          <CardTitle>Transaction Feed</CardTitle>
          <CardDescription>Search, filter, and audit every movement grouped by date.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1fr_180px_160px_120px]">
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

            <Select value={type} onValueChange={(value: "all" | "income" | "expense") => setType(value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All types</SelectItem>
                <SelectItem value="income">Income</SelectItem>
                <SelectItem value="expense">Expense</SelectItem>
              </SelectContent>
            </Select>

            <Button
              variant="outline"
              onClick={() => {
                setSearch("");
                setCategory("all");
                setType("all");
              }}
            >
              Reset
            </Button>
          </div>

          {transactions.isLoading ? (
            <div className="text-sm text-[color:var(--muted)]">Loading transactions...</div>
          ) : (
            <TransactionFeed
              transactions={transactions.data ?? []}
              onDelete={(id) => deleteTransaction.mutate(id)}
            />
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
