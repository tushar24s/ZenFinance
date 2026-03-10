"use client";

import { AnimatePresence, motion } from "framer-motion";
import { PartyPopper, Sword, Target } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useCurrency } from "@/lib/hooks/use-currency";
import { useTransactions } from "@/lib/hooks/use-finance-data";
import { useZenState } from "@/lib/hooks/use-zen-state";
import { formatCurrency } from "@/lib/utils";

function playSuccessTone() {
  if (typeof window === "undefined") {
    return;
  }

  const context = new AudioContext();
  const oscillator = context.createOscillator();
  const gainNode = context.createGain();

  oscillator.type = "triangle";
  oscillator.frequency.value = 740;
  gainNode.gain.value = 0.08;

  oscillator.connect(gainNode);
  gainNode.connect(context.destination);

  oscillator.start();
  oscillator.frequency.exponentialRampToValueAtTime(1240, context.currentTime + 0.18);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.22);
  oscillator.stop(context.currentTime + 0.24);
}

function WinBurst({ token }: { token: number }) {
  const particles = useMemo(
    () =>
      Array.from({ length: 26 }, (_, index) => {
        const angle = (index / 26) * Math.PI * 2;
        const distance = 140 + ((index * 37 + token * 13) % 120);

        return {
          id: `${token}-${index}`,
          x: Math.cos(angle) * distance,
          y: Math.sin(angle) * distance,
          hue: (index * 19) % 360,
          size: 6 + ((index * 17 + token * 7) % 8),
        };
      }),
    [token],
  );

  return (
    <div className="pointer-events-none fixed inset-0 z-[80] flex items-center justify-center">
      {particles.map((particle) => (
        <motion.span
          key={particle.id}
          initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
          animate={{ x: particle.x, y: particle.y, opacity: 0, scale: 0.3, rotate: 360 }}
          transition={{ duration: 1, ease: "easeOut" }}
          className="absolute rounded-full"
          style={{
            width: particle.size,
            height: particle.size,
            backgroundColor: `hsl(${particle.hue}, 95%, 58%)`,
          }}
        />
      ))}
    </div>
  );
}

function isWeekendWindow(date: Date) {
  const day = date.getDay();
  return day === 5 || day === 6 || day === 0;
}

export default function ChallengesPage() {
  const { currency } = useCurrency();
  const { state, analytics, toggleSubscriptionStatus } = useZenState();
  const transactions = useTransactions({ type: "all" });

  const [burstToken, setBurstToken] = useState(0);
  const [burstVisible, setBurstVisible] = useState(false);

  const weekendDiningSpend = useMemo(() => {
    const tx = transactions.data ?? [];

    return tx
      .filter(
        (transaction) =>
          transaction.type === "expense" &&
          transaction.category === "Food & Drink" &&
          isWeekendWindow(new Date(transaction.date)),
      )
      .reduce((sum, transaction) => sum + transaction.amount, 0);
  }, [transactions.data]);

  const purgeComplete = analytics.cancelledThisMonth >= 2;
  const weekendWarriorComplete = weekendDiningSpend === 0;

  function triggerCelebration() {
    setBurstToken((previous) => previous + 1);
    setBurstVisible(true);
    playSuccessTone();

    setTimeout(() => {
      setBurstVisible(false);
    }, 1000);
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 95, damping: 18, mass: 0.75 }}
      className="space-y-4"
    >
      <AnimatePresence>{burstVisible ? <WinBurst token={burstToken} /> : null}</AnimatePresence>

      <Card>
        <CardHeader>
          <CardTitle>Challenge Mode</CardTitle>
          <CardDescription>
            Habit-forming finance challenges with high-energy win moments.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <article className="rounded-2xl border border-[color:var(--line)] bg-[color:var(--panel)] p-4">
            <div className="mb-2 flex items-center gap-2">
              <Sword className="h-4 w-4 text-rose-500" />
              <h3 className="text-sm font-semibold text-[color:var(--foreground)]">The Purge</h3>
            </div>
            <p className="text-sm text-[color:var(--muted)]">Goal: Cancel 2 subscriptions this month.</p>
            <p className="mt-2 text-sm font-semibold text-[color:var(--foreground)]">
              Progress: {analytics.cancelledThisMonth}/2
            </p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-[color:var(--panel-strong)]">
              <div
                className="h-full bg-emerald-500 transition-all"
                style={{ width: `${Math.min(100, (analytics.cancelledThisMonth / 2) * 100)}%` }}
              />
            </div>
            {purgeComplete ? (
              <Button className="mt-4 w-full" onClick={triggerCelebration}>
                <PartyPopper className="h-4 w-4" />
                Celebrate Win
              </Button>
            ) : null}
          </article>

          <article className="rounded-2xl border border-[color:var(--line)] bg-[color:var(--panel)] p-4">
            <div className="mb-2 flex items-center gap-2">
              <Target className="h-4 w-4 text-sky-500" />
              <h3 className="text-sm font-semibold text-[color:var(--foreground)]">Weekend Warrior</h3>
            </div>
            <p className="text-sm text-[color:var(--muted)]">
              Goal: Spend {formatCurrency(0, currency)} on dining from Friday night to Sunday.
            </p>
            <p className="mt-2 text-sm font-semibold text-[color:var(--foreground)]">
              Weekend dining spend: {formatCurrency(weekendDiningSpend, currency)}
            </p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-[color:var(--panel-strong)]">
              <div
                className={`h-full transition-all ${weekendWarriorComplete ? "bg-emerald-500" : "bg-rose-500"}`}
                style={{ width: `${weekendWarriorComplete ? 100 : Math.min(100, weekendDiningSpend * 6)}%` }}
              />
            </div>
            {weekendWarriorComplete ? (
              <Button className="mt-4 w-full" onClick={triggerCelebration}>
                <PartyPopper className="h-4 w-4" />
                Celebrate Win
              </Button>
            ) : null}
          </article>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Subscription Control Center</CardTitle>
          <CardDescription>
            Cancel recurring tools here to progress The Purge challenge.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {state.subscriptions.map((subscription) => (
            <div
              key={subscription.id}
              className="flex items-center justify-between rounded-2xl border border-[color:var(--line)] bg-[color:var(--panel)] px-3 py-2"
            >
              <div>
                <p className="text-sm font-semibold text-[color:var(--foreground)]">{subscription.name}</p>
                <p className="text-xs text-[color:var(--muted)]">
                  {formatCurrency(subscription.amountINR / 83, currency)} / month
                </p>
              </div>

              <Button
                size="sm"
                variant={subscription.status === "active" ? "outline" : "default"}
                onClick={() => toggleSubscriptionStatus(subscription.id)}
              >
                {subscription.status === "active" ? "Cancel" : "Restore"}
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>
    </motion.div>
  );
}
