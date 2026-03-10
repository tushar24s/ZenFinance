"use client";

import { motion } from "framer-motion";
import { Landmark, Pencil, Plus, Trash2 } from "lucide-react";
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
import { formatMoneyFromINR } from "@/lib/currency";
import { useCurrency } from "@/lib/hooks/use-currency";
import { type LoanItem, useZenState } from "@/lib/hooks/use-zen-state";

type LoanForm = {
  name: string;
  balanceINR: string;
  emiINR: string;
  durationMonths: string;
};

const EMPTY_FORM: LoanForm = {
  name: "",
  balanceINR: "",
  emiINR: "",
  durationMonths: "",
};

export default function LoansPage() {
  const { currency } = useCurrency();
  const { state, analytics, addLoan, updateLoan, deleteLoan } = useZenState();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<LoanForm>(EMPTY_FORM);

  const isEditing = Boolean(editingId);

  const totalLoanBalance = useMemo(
    () => state.loans.reduce((sum, loan) => sum + loan.balanceINR, 0),
    [state.loans],
  );

  function openCreateDialog() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setDialogOpen(true);
  }

  function openEditDialog(loan: LoanItem) {
    setEditingId(loan.id);
    setForm({
      name: loan.name,
      balanceINR: String(loan.balanceINR),
      emiINR: String(loan.emiINR),
      durationMonths: String(loan.durationMonths),
    });
    setDialogOpen(true);
  }

  function closeDialog() {
    setDialogOpen(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const name = form.name.trim();
    const balanceINR = Number(form.balanceINR);
    const emiINR = Number(form.emiINR);
    const durationMonths = Number(form.durationMonths);
    if (!name || !Number.isFinite(balanceINR) || !Number.isFinite(emiINR) || !Number.isFinite(durationMonths)) {
      return;
    }

    if (editingId) {
      updateLoan(editingId, { name, balanceINR, emiINR, durationMonths });
    } else {
      addLoan({ name, balanceINR, emiINR, durationMonths });
    }

    closeDialog();
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 95, damping: 18, mass: 0.75 }}
      className="space-y-4"
    >
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Landmark className="h-4 w-4 text-rose-500" />
              Loans
            </CardTitle>
            <CardDescription>Manage all ongoing loans with edit and add controls.</CardDescription>
          </div>
          <Button onClick={openCreateDialog}>
            <Plus className="h-4 w-4" />
            Add Loan
          </Button>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="rounded-2xl border border-[color:var(--line)] bg-[color:var(--panel)] p-4">
            <p className="text-xs uppercase tracking-[0.15em] text-[color:var(--muted)]">Total Balance</p>
            <p className="mt-2 text-xl font-semibold text-[color:var(--foreground)]">
              {formatMoneyFromINR(totalLoanBalance, currency)}
            </p>
          </div>
          <div className="rounded-2xl border border-[color:var(--line)] bg-[color:var(--panel)] p-4">
            <p className="text-xs uppercase tracking-[0.15em] text-[color:var(--muted)]">Monthly EMI</p>
            <p className="mt-2 text-xl font-semibold text-[color:var(--foreground)]">
              {formatMoneyFromINR(analytics.totalMonthlyEmiINR, currency)}
            </p>
          </div>
          <div className="rounded-2xl border border-[color:var(--line)] bg-[color:var(--panel)] p-4">
            <p className="text-xs uppercase tracking-[0.15em] text-[color:var(--muted)]">Avg Duration</p>
            <p className="mt-2 text-xl font-semibold text-[color:var(--foreground)]">
              {analytics.averageLoanDurationMonths} months
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {state.loans.map((loan) => (
          <Card key={loan.id}>
            <CardHeader className="flex flex-row items-start justify-between gap-2">
              <div>
                <CardTitle className="text-base">{loan.name}</CardTitle>
                <CardDescription>Balance {formatMoneyFromINR(loan.balanceINR, currency)}</CardDescription>
              </div>
              <div className="flex items-center gap-1">
                <Button size="icon" variant="ghost" onClick={() => openEditDialog(loan)} aria-label="Edit loan">
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => deleteLoan(loan.id)}
                  aria-label="Delete loan"
                >
                  <Trash2 className="h-4 w-4 text-rose-400" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-[color:var(--muted)]">
                EMI:{" "}
                <span className="font-semibold text-[color:var(--foreground)]">
                  {formatMoneyFromINR(loan.emiINR, currency)}
                </span>
              </p>
              <p className="mt-1 text-sm text-[color:var(--muted)]">
                Duration:{" "}
                <span className="font-semibold text-[color:var(--foreground)]">{loan.durationMonths} months</span>
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{isEditing ? "Edit Loan" : "Add Loan"}</DialogTitle>
            <DialogDescription>Use the pencil for edits or add a custom loan entry.</DialogDescription>
          </DialogHeader>
          <form className="space-y-3" onSubmit={handleSubmit}>
            <label className="space-y-1 text-sm">
              <span className="text-[color:var(--muted)]">Loan Name</span>
              <Input
                value={form.name}
                onChange={(event) => setForm((previous) => ({ ...previous, name: event.target.value }))}
                placeholder="Home Loan"
              />
            </label>
            <label className="space-y-1 text-sm">
              <span className="text-[color:var(--muted)]">Outstanding Balance (INR)</span>
              <Input
                type="number"
                min={0}
                value={form.balanceINR}
                onChange={(event) => setForm((previous) => ({ ...previous, balanceINR: event.target.value }))}
              />
            </label>
            <label className="space-y-1 text-sm">
              <span className="text-[color:var(--muted)]">Monthly EMI (INR)</span>
              <Input
                type="number"
                min={0}
                value={form.emiINR}
                onChange={(event) => setForm((previous) => ({ ...previous, emiINR: event.target.value }))}
              />
            </label>
            <label className="space-y-1 text-sm">
              <span className="text-[color:var(--muted)]">Loan Duration (Months)</span>
              <Input
                type="number"
                min={1}
                value={form.durationMonths}
                onChange={(event) => setForm((previous) => ({ ...previous, durationMonths: event.target.value }))}
              />
            </label>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={closeDialog}>
                Cancel
              </Button>
              <Button type="submit">{isEditing ? "Save Changes" : "Add Loan"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
