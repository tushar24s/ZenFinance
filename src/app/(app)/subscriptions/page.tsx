"use client";

import { motion } from "framer-motion";
import { BellRing, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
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
import { type SubscriptionItem, useZenState } from "@/lib/hooks/use-zen-state";

type SubscriptionForm = {
  name: string;
  amountINR: string;
  essential: boolean;
};

const EMPTY_FORM: SubscriptionForm = {
  name: "",
  amountINR: "",
  essential: false,
};

export default function SubscriptionsPage() {
  const { currency } = useCurrency();
  const {
    state,
    analytics,
    addSubscription,
    updateSubscription,
    deleteSubscription,
    toggleSubscriptionStatus,
  } = useZenState();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<SubscriptionForm>(EMPTY_FORM);

  const isEditing = Boolean(editingId);

  function openCreateDialog() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setDialogOpen(true);
  }

  function openEditDialog(item: SubscriptionItem) {
    setEditingId(item.id);
    setForm({
      name: item.name,
      amountINR: String(item.amountINR),
      essential: item.essential,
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
    const amountINR = Number(form.amountINR);

    if (!name || !Number.isFinite(amountINR)) {
      return;
    }

    if (editingId) {
      updateSubscription(editingId, {
        name,
        amountINR,
        essential: form.essential,
      });
    } else {
      addSubscription({
        name,
        amountINR,
        essential: form.essential,
        status: "active",
      });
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
              <BellRing className="h-4 w-4 text-emerald-500" />
              Subscription Tracker
            </CardTitle>
            <CardDescription>Add custom subscriptions and edit them with the pencil icon.</CardDescription>
          </div>
          <Button onClick={openCreateDialog}>
            <Plus className="h-4 w-4" />
            Add Subscription
          </Button>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="rounded-2xl border border-[color:var(--line)] bg-[color:var(--panel)] p-4">
            <p className="text-xs uppercase tracking-[0.15em] text-[color:var(--muted)]">Active Cost / Month</p>
            <p className="mt-2 text-xl font-semibold text-[color:var(--foreground)]">
              {formatMoneyFromINR(analytics.activeSubscriptionCostINR, currency)}
            </p>
          </div>
          <div className="rounded-2xl border border-[color:var(--line)] bg-[color:var(--panel)] p-4">
            <p className="text-xs uppercase tracking-[0.15em] text-[color:var(--muted)]">Cancelled This Month</p>
            <p className="mt-2 text-xl font-semibold text-[color:var(--foreground)]">{analytics.cancelledThisMonth}</p>
          </div>
          <div className="rounded-2xl border border-[color:var(--line)] bg-[color:var(--panel)] p-4">
            <p className="text-xs uppercase tracking-[0.15em] text-[color:var(--muted)]">Total Entries</p>
            <p className="mt-2 text-xl font-semibold text-[color:var(--foreground)]">{state.subscriptions.length}</p>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {state.subscriptions.map((subscription) => (
          <Card key={subscription.id}>
            <CardHeader className="flex flex-row items-start justify-between gap-2">
              <div>
                <CardTitle className="text-base">{subscription.name}</CardTitle>
                <CardDescription>{formatMoneyFromINR(subscription.amountINR, currency)} / month</CardDescription>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => openEditDialog(subscription)}
                  aria-label="Edit subscription"
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => deleteSubscription(subscription.id)}
                  aria-label="Delete subscription"
                >
                  <Trash2 className="h-4 w-4 text-rose-400" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Badge variant={subscription.status === "active" ? "default" : "expense"}>
                  {subscription.status}
                </Badge>
                <Badge variant="neutral">{subscription.essential ? "Essential" : "Optional"}</Badge>
              </div>
              <Button
                size="sm"
                variant={subscription.status === "active" ? "outline" : "default"}
                onClick={() => toggleSubscriptionStatus(subscription.id)}
              >
                {subscription.status === "active" ? "Cancel" : "Restore"}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{isEditing ? "Edit Subscription" : "Add Subscription"}</DialogTitle>
            <DialogDescription>Create your custom list and maintain it from this tab.</DialogDescription>
          </DialogHeader>
          <form className="space-y-3" onSubmit={handleSubmit}>
            <label className="space-y-1 text-sm">
              <span className="text-[color:var(--muted)]">Name</span>
              <Input
                value={form.name}
                onChange={(event) => setForm((previous) => ({ ...previous, name: event.target.value }))}
                placeholder="YouTube Premium"
              />
            </label>
            <label className="space-y-1 text-sm">
              <span className="text-[color:var(--muted)]">Monthly Amount (INR)</span>
              <Input
                type="number"
                min={0}
                value={form.amountINR}
                onChange={(event) => setForm((previous) => ({ ...previous, amountINR: event.target.value }))}
              />
            </label>
            <label className="flex items-center gap-2 text-sm text-[color:var(--muted)]">
              <input
                type="checkbox"
                checked={form.essential}
                onChange={(event) => setForm((previous) => ({ ...previous, essential: event.target.checked }))}
              />
              Mark as essential
            </label>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={closeDialog}>
                Cancel
              </Button>
              <Button type="submit">{isEditing ? "Save Changes" : "Add Subscription"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
