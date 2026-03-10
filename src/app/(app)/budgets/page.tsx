"use client";

import { motion } from "framer-motion";
import { Pencil } from "lucide-react";
import { useState } from "react";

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
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CATEGORIES } from "@/lib/constants";
import { convertFromUSD, convertToUSD } from "@/lib/currency";
import { useCurrency } from "@/lib/hooks/use-currency";
import { useBudgets, useCreateBudget, useUpdateBudget } from "@/lib/hooks/use-finance-data";
import { formatCurrency } from "@/lib/utils";

function progressClass(percentUsed: number) {
  if (percentUsed >= 90) {
    return "bg-rose-300";
  }

  if (percentUsed >= 70) {
    return "bg-orange-300";
  }

  return "bg-emerald-300";
}

export default function BudgetsPage() {
  const { currency } = useCurrency();
  const budgets = useBudgets();
  const createBudget = useCreateBudget();
  const updateBudget = useUpdateBudget();

  const [category, setCategory] = useState("Food & Drink");
  const [limit, setLimit] = useState("500");
  const [editingBudgetId, setEditingBudgetId] = useState<string | null>(null);
  const [editingLimit, setEditingLimit] = useState("");

  async function handleCreateBudget(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextLimit = Number(limit);
    if (!Number.isFinite(nextLimit) || nextLimit <= 0) {
      return;
    }

    await createBudget.mutateAsync({
      category,
      limit_amount: convertToUSD(nextLimit, currency),
      period: "monthly",
    });

    setLimit("500");
  }

  function openEditBudget(id: string, limitAmount: number) {
    setEditingBudgetId(id);
    setEditingLimit(String(Math.round(convertFromUSD(limitAmount, currency) * 100) / 100));
  }

  async function handleUpdateBudget(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingBudgetId) {
      return;
    }

    const nextLimit = Number(editingLimit);
    if (!Number.isFinite(nextLimit) || nextLimit <= 0) {
      return;
    }

    await updateBudget.mutateAsync({
      id: editingBudgetId,
      payload: {
        limit_amount: convertToUSD(nextLimit, currency),
      },
    });

    setEditingBudgetId(null);
    setEditingLimit("");
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 95, damping: 18, mass: 0.75 }}
      className="space-y-4"
    >
      <Card>
        <CardHeader>
          <CardTitle>Budget Goals</CardTitle>
          <CardDescription>
            Progress bars shift from green to orange to red as you approach limits.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_180px_120px]" onSubmit={handleCreateBudget}>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.filter((entry) => entry !== "Salary" && entry !== "Investments").map((entry) => (
                  <SelectItem key={entry} value={entry}>
                    {entry}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Input
              min={1}
              step="1"
              type="number"
              placeholder={`Monthly limit (${currency})`}
              value={limit}
              onChange={(event) => setLimit(event.target.value)}
            />

            <Button type="submit" disabled={createBudget.isPending}>
              {createBudget.isPending ? "Saving..." : "Set Budget"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {(budgets.data ?? []).map((budget) => (
          <Card key={budget.id}>
            <CardHeader className="flex flex-row items-start justify-between gap-2">
              <div>
                <CardTitle className="text-base">{budget.category}</CardTitle>
                <CardDescription>
                  {formatCurrency(budget.spent, currency)} used of {formatCurrency(budget.limit_amount, currency)}
                </CardDescription>
              </div>
              <Button
                size="icon"
                variant="ghost"
                onClick={() => openEditBudget(budget.id, budget.limit_amount)}
                aria-label={`Edit ${budget.category} budget`}
              >
                <Pencil className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent>
              <Progress
                value={Math.min(100, budget.percentUsed)}
                indicatorClassName={progressClass(budget.percentUsed)}
              />
              <p className="mt-2 text-sm text-[color:var(--muted)]">
                {budget.percentUsed}% of monthly budget used
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={Boolean(editingBudgetId)} onOpenChange={(open) => !open && setEditingBudgetId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Budget Limit</DialogTitle>
            <DialogDescription>Update the monthly limit amount for this category.</DialogDescription>
          </DialogHeader>
          <form className="space-y-3" onSubmit={handleUpdateBudget}>
            <label className="space-y-1 text-sm">
              <span className="text-[color:var(--muted)]">Limit Amount</span>
              <Input
                type="number"
                min={1}
                step="1"
                placeholder={`Amount in ${currency}`}
                value={editingLimit}
                onChange={(event) => setEditingLimit(event.target.value)}
              />
            </label>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditingBudgetId(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={updateBudget.isPending}>
                {updateBudget.isPending ? "Saving..." : "Save Limit"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
