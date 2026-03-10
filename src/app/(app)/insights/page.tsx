"use client";

import { motion } from "framer-motion";

import {
  IncomeExpenseBarChart,
  SpendingDonutChart,
} from "@/components/charts/finance-charts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useCurrency } from "@/lib/hooks/use-currency";
import { useDashboardMetrics } from "@/lib/hooks/use-finance-data";
import { formatCurrency } from "@/lib/utils";

export default function InsightsPage() {
  const { currency } = useCurrency();
  const dashboard = useDashboardMetrics();

  if (dashboard.isLoading) {
    return <div className="text-sm text-[color:var(--muted)]">Loading insights...</div>;
  }

  if (dashboard.error || !dashboard.data) {
    return <div className="text-sm text-rose-300">Unable to load insights.</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 95, damping: 18, mass: 0.75 }}
      className="grid grid-cols-1 gap-4 xl:grid-cols-2"
    >
      <Card>
        <CardHeader>
          <CardTitle>Spending Distribution</CardTitle>
          <CardDescription>Donut chart by category for this month.</CardDescription>
        </CardHeader>
        <CardContent>
          <SpendingDonutChart data={dashboard.data.spendingByCategory} currency={currency} />
          <ul className="mt-3 space-y-2 text-sm text-[color:var(--muted)]">
            {dashboard.data.spendingByCategory.map((item) => (
              <li key={item.category} className="flex items-center justify-between">
                <span>{item.category}</span>
                <span>{formatCurrency(item.value, currency)}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Income vs Expense Trends</CardTitle>
          <CardDescription>Monthly performance bars over recent periods.</CardDescription>
        </CardHeader>
        <CardContent>
          <IncomeExpenseBarChart data={dashboard.data.incomeVsExpense} currency={currency} />
        </CardContent>
      </Card>
    </motion.div>
  );
}
