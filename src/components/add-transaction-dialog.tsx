"use client";

import { PlusCircle } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { CATEGORIES } from "@/lib/constants";
import { convertToUSD } from "@/lib/currency";
import { useCurrency } from "@/lib/hooks/use-currency";
import { useCreateTransaction } from "@/lib/hooks/use-finance-data";
import { asISODate } from "@/lib/utils";

type AddTransactionDialogProps = {
  buttonLabel?: string;
  buttonVariant?: "default" | "ghost" | "outline" | "rose";
  initialType?: "income" | "expense";
};

export function AddTransactionDialog({
  buttonLabel = "Add Transaction",
  buttonVariant = "default",
  initialType = "expense",
}: AddTransactionDialogProps) {
  const { currency } = useCurrency();
  const createTransaction = useCreateTransaction();

  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState<string>("");
  const [description, setDescription] = useState("");
  const [note, setNote] = useState("");
  const [category, setCategory] = useState("Auto");
  const [date, setDate] = useState(() => asISODate(new Date()));
  const [type, setType] = useState<"income" | "expense">(initialType);
  const [isRecurring, setIsRecurring] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState("");

  const disableSubmit = useMemo(
    () => !amount || !description.trim() || !date || createTransaction.isPending,
    [amount, createTransaction.isPending, date, description],
  );

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setNotice("");

    try {
      const amountInSelectedCurrency = Number(amount);

      await createTransaction.mutateAsync({
        amount: convertToUSD(amountInSelectedCurrency, currency),
        category,
        date,
        type,
        description: description.trim(),
        note: note.trim() || undefined,
        is_recurring: isRecurring,
        recurring_interval: isRecurring ? "monthly" : "none",
      });

      setAmount("");
      setDescription("");
      setNote("");
      setCategory("Auto");
      setDate(asISODate(new Date()));
      setType(initialType);
      setIsRecurring(false);
      setNotice("Transaction added successfully.");
      setTimeout(() => setOpen(false), 400);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Unable to add transaction.");
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant={buttonVariant}>
          <PlusCircle className="h-4 w-4" />
          {buttonLabel}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{initialType === "expense" ? "Add a New Expense" : "Add a New Transaction"}</DialogTitle>
          <DialogDescription>
            {initialType === "expense"
              ? "Log a new expense with category, notes, and recurring monthly support."
              : "Quick entry with optional auto-categorization and recurring monthly support."}
          </DialogDescription>
        </DialogHeader>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-sm">
              <span className="text-[color:var(--muted)]">Amount ({currency})</span>
              <Input
                required
                min={0}
                step="0.01"
                type="number"
                placeholder="0.00"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
              />
            </label>

            <label className="space-y-1 text-sm">
              <span className="text-[color:var(--muted)]">Date</span>
              <Input
                required
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-sm">
              <span className="text-[color:var(--muted)]">Type</span>
              <Select value={type} onValueChange={(value: "income" | "expense") => setType(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="income">Income</SelectItem>
                  <SelectItem value="expense">Expense</SelectItem>
                </SelectContent>
              </Select>
            </label>

            <label className="space-y-1 text-sm">
              <span className="text-[color:var(--muted)]">Category</span>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Auto">Auto (Smart)</SelectItem>
                  {CATEGORIES.map((entry) => (
                    <SelectItem key={entry} value={entry}>
                      {entry}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
          </div>

          <label className="space-y-1 text-sm">
            <span className="text-[color:var(--muted)]">Description</span>
            <Input
              required
              placeholder="Starbucks Downtown"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </label>

          <label className="space-y-1 text-sm">
            <span className="text-[color:var(--muted)]">Note</span>
            <Textarea
              placeholder="Optional context"
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </label>

          <label className="flex items-center gap-2 text-sm text-[color:var(--muted)]">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border border-[color:var(--line)] bg-[color:var(--panel-strong)]"
              checked={isRecurring}
              onChange={(event) => setIsRecurring(event.target.checked)}
            />
            Mark as recurring monthly
          </label>

          {errorMessage ? (
            <p className="rounded-xl bg-rose-500/10 px-3 py-2 text-xs text-rose-400">{errorMessage}</p>
          ) : null}
          {notice ? (
            <p className="rounded-xl bg-emerald-500/10 px-3 py-2 text-xs text-emerald-500 dark:text-emerald-300">
              {notice}
            </p>
          ) : null}

          <DialogFooter>
            <Button type="submit" disabled={disableSubmit}>
              {createTransaction.isPending ? "Saving..." : "Save transaction"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
