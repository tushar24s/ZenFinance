"use client";

import { Trash2 } from "lucide-react";

import { CategoryIcon } from "@/components/category-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { type Transaction } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";
import { useCurrency } from "@/lib/hooks/use-currency";

function groupByDate(transactions: Transaction[]) {
  const groups = new Map<string, Transaction[]>();

  for (const transaction of transactions) {
    const key = new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(new Date(transaction.date));

    if (!groups.has(key)) {
      groups.set(key, []);
    }

    groups.get(key)?.push(transaction);
  }

  return [...groups.entries()];
}

export function TransactionFeed({
  transactions,
  onDelete,
  compact,
}: {
  transactions: Transaction[];
  onDelete?: (id: string) => void;
  compact?: boolean;
}) {
  const { currency } = useCurrency();
  const groups = groupByDate(transactions);

  if (transactions.length === 0) {
    return (
      <div className="rounded-2xl border border-[color:var(--line)] bg-[color:var(--panel)] p-6 text-sm text-[color:var(--muted)]">
        No transactions found for the current filters.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {groups.map(([label, items]) => (
        <section key={label} className="space-y-2">
          <h3 className="text-xs font-medium uppercase tracking-[0.15em] text-[color:var(--muted)]">{label}</h3>
          <div className="overflow-hidden rounded-2xl border border-[color:var(--line)] bg-[color:var(--panel)]">
            <Table>
              {!compact && (
                <TableHeader>
                  <TableRow>
                    <TableHead>Description</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    {onDelete ? <TableHead className="w-12" /> : null}
                  </TableRow>
                </TableHeader>
              )}
              <TableBody>
                {items.map((transaction) => (
                  <TableRow key={transaction.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <CategoryIcon
                          category={transaction.category}
                          className="h-4 w-4 text-[color:var(--muted)]"
                        />
                        <div>
                          <p className="font-medium text-[color:var(--foreground)]">{transaction.description}</p>
                          {transaction.note ? (
                            <p className="text-xs text-[color:var(--muted)]">{transaction.note}</p>
                          ) : null}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="neutral">{transaction.category}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={transaction.type === "income" ? "default" : "expense"}>
                        {transaction.type}
                      </Badge>
                    </TableCell>
                    <TableCell
                      className={`text-right font-semibold ${
                        transaction.type === "income" ? "text-emerald-500 dark:text-emerald-300" : "text-rose-500 dark:text-rose-200"
                      }`}
                    >
                      {transaction.type === "income" ? "+" : "-"}
                      {formatCurrency(transaction.amount, currency)}
                    </TableCell>
                    {onDelete ? (
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onDelete(transaction.id)}
                          aria-label="Delete transaction"
                        >
                          <Trash2 className="h-4 w-4 text-[color:var(--muted)]" />
                        </Button>
                      </TableCell>
                    ) : null}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </section>
      ))}
    </div>
  );
}
