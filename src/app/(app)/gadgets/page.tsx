"use client";

import { motion } from "framer-motion";
import { Pencil, Plus, Sparkles } from "lucide-react";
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
import { Progress } from "@/components/ui/progress";
import { formatMoneyFromINR } from "@/lib/currency";
import { useCurrency } from "@/lib/hooks/use-currency";
import { useZenState } from "@/lib/hooks/use-zen-state";

type GoalForm = {
  name: string;
  targetINR: string;
  savedINR: string;
};

export default function GadgetsPage() {
  const { currency } = useCurrency();
  const { state, updateGadgetGoal } = useZenState();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState<GoalForm>({
    name: state.gadgetGoal.name,
    targetINR: String(state.gadgetGoal.targetINR),
    savedINR: String(state.gadgetGoal.savedINR),
  });

  const progress = useMemo(() => {
    if (state.gadgetGoal.targetINR <= 0) {
      return 0;
    }

    return Math.min(100, Math.round((state.gadgetGoal.savedINR / state.gadgetGoal.targetINR) * 100));
  }, [state.gadgetGoal.savedINR, state.gadgetGoal.targetINR]);

  function openDialog() {
    setForm({
      name: state.gadgetGoal.name,
      targetINR: String(state.gadgetGoal.targetINR),
      savedINR: String(state.gadgetGoal.savedINR),
    });
    setDialogOpen(true);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const targetINR = Number(form.targetINR);
    const savedINR = Number(form.savedINR);
    if (!form.name.trim() || !Number.isFinite(targetINR) || !Number.isFinite(savedINR)) {
      return;
    }

    updateGadgetGoal({
      name: form.name,
      targetINR,
      savedINR,
    });
    setDialogOpen(false);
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
              <Sparkles className="h-4 w-4 text-violet-500" />
              Gadget Planner
            </CardTitle>
            <CardDescription>Set your custom gadget purchase target and progress.</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" onClick={openDialog} aria-label="Edit gadget goal">
              <Pencil className="h-4 w-4" />
            </Button>
            <Button onClick={openDialog}>
              <Plus className="h-4 w-4" />
              Add / Update Goal
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-2xl border border-[color:var(--line)] bg-[color:var(--panel)] p-4">
            <p className="text-xs uppercase tracking-[0.15em] text-[color:var(--muted)]">Goal Name</p>
            <p className="mt-2 text-xl font-semibold text-[color:var(--foreground)]">{state.gadgetGoal.name}</p>
            <Progress value={progress} className="mt-4" />
            <p className="mt-2 text-sm text-[color:var(--muted)]">
              {formatMoneyFromINR(state.gadgetGoal.savedINR, currency)} saved of{" "}
              {formatMoneyFromINR(state.gadgetGoal.targetINR, currency)} ({progress}%)
            </p>
          </div>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Gadget Goal</DialogTitle>
            <DialogDescription>Create or edit your gadget saving goal.</DialogDescription>
          </DialogHeader>
          <form className="space-y-3" onSubmit={handleSubmit}>
            <label className="space-y-1 text-sm">
              <span className="text-[color:var(--muted)]">Gadget Name</span>
              <Input
                value={form.name}
                onChange={(event) => setForm((previous) => ({ ...previous, name: event.target.value }))}
              />
            </label>
            <label className="space-y-1 text-sm">
              <span className="text-[color:var(--muted)]">Target Amount (INR)</span>
              <Input
                type="number"
                min={0}
                value={form.targetINR}
                onChange={(event) => setForm((previous) => ({ ...previous, targetINR: event.target.value }))}
              />
            </label>
            <label className="space-y-1 text-sm">
              <span className="text-[color:var(--muted)]">Saved Amount (INR)</span>
              <Input
                type="number"
                min={0}
                value={form.savedINR}
                onChange={(event) => setForm((previous) => ({ ...previous, savedINR: event.target.value }))}
              />
            </label>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Save Goal</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
