"use client";

import { motion } from "framer-motion";
import { AlertTriangle, RotateCcw, UserCircle2 } from "lucide-react";
import { useEffect, useState } from "react";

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
import { useResetFinanceData } from "@/lib/hooks/use-finance-data";
import {
  AUTH_CHANGE_EVENT,
  clearStoredProfileAvatar,
  getStoredProfileAvatar,
  getStoredUserEmail,
  getZenStateStorageKey,
  PROFILE_AVATAR_CHANGE_EVENT,
  PROFILE_AVATAR_STORAGE_PREFIX,
  USER_EMAIL_STORAGE_KEY,
} from "@/lib/local-auth";

const glide = {
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  transition: { type: "spring" as const, stiffness: 95, damping: 18, mass: 0.7 },
};

export default function ProfilePage() {
  const resetFinanceData = useResetFinanceData();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [email, setEmail] = useState(() => getStoredUserEmail());
  const [avatar, setAvatar] = useState<string | null>(() => getStoredProfileAvatar());
  const [resetError, setResetError] = useState("");

  useEffect(() => {
    function refreshProfile() {
      const nextEmail = getStoredUserEmail();
      setEmail(nextEmail);
      setAvatar(getStoredProfileAvatar(nextEmail));
    }

    function handleStorage(event: StorageEvent) {
      if (
        event.key === null ||
        event.key === USER_EMAIL_STORAGE_KEY ||
        event.key.startsWith(PROFILE_AVATAR_STORAGE_PREFIX)
      ) {
        refreshProfile();
      }
    }

    window.addEventListener("storage", handleStorage);
    window.addEventListener(AUTH_CHANGE_EVENT, refreshProfile);
    window.addEventListener(PROFILE_AVATAR_CHANGE_EVENT, refreshProfile);

    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(AUTH_CHANGE_EVENT, refreshProfile);
      window.removeEventListener(PROFILE_AVATAR_CHANGE_EVENT, refreshProfile);
    };
  }, []);

  async function handleResetEverything() {
    try {
      setResetError("");
      await resetFinanceData.mutateAsync();

      localStorage.removeItem(getZenStateStorageKey(email));
      clearStoredProfileAvatar(email);
      localStorage.removeItem("zenfinance-currency");

      setConfirmOpen(false);
      window.location.href = "/";
    } catch {
      setResetError("Unable to reset right now. Please try again.");
    }
  }

  return (
    <div className="space-y-4">
      <motion.section {...glide} className="surface rounded-3xl p-6">
        <p className="text-xs uppercase tracking-[0.2em] text-[color:var(--muted)]">Profile</p>
        <h2 className="mt-2 text-3xl font-semibold text-[color:var(--foreground)]">Account & Data Controls</h2>
        <p className="mt-2 text-sm text-[color:var(--muted)]">
          Manage your profile details and reset all stats when you want to start fresh.
        </p>
      </motion.section>

      <motion.section {...glide} transition={{ ...glide.transition, delay: 0.04 }}>
        <Card>
          <CardHeader>
            <CardTitle>Your Account</CardTitle>
            <CardDescription>Profile identity used in this workspace.</CardDescription>
          </CardHeader>
          <CardContent className="flex items-center gap-4">
            <span className="inline-flex h-14 w-14 items-center justify-center overflow-hidden rounded-full border border-[color:var(--line)] bg-[color:var(--panel)]">
              {avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={avatar} alt="Profile avatar" className="h-full w-full object-cover" />
              ) : (
                <UserCircle2 className="h-8 w-8 text-[color:var(--muted)]" />
              )}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[color:var(--foreground)]">{email}</p>
              <p className="text-xs text-[color:var(--muted)]">Signed-in account</p>
            </div>
          </CardContent>
        </Card>
      </motion.section>

      <motion.section {...glide} transition={{ ...glide.transition, delay: 0.08 }}>
        <Card className="border-rose-500/30">
          <CardHeader>
            <CardTitle>Danger Zone</CardTitle>
            <CardDescription>Reset all finance stats, planners, and Zen history.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              Start afresh: this clears transactions, budgets, loans, subscriptions, trip/gadget goals, salary + zen
              stats, avatar, and selected currency.
            </div>
            {resetError ? <p className="text-xs text-rose-400">{resetError}</p> : null}
            <Button variant="rose" onClick={() => setConfirmOpen(true)}>
              <RotateCcw className="h-4 w-4" />
              Reset Everything
            </Button>
          </CardContent>
        </Card>
      </motion.section>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reset Everything?</DialogTitle>
            <DialogDescription>
              This will delete all tracked stats and planner data, then return you to a fresh dashboard.
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>This action cannot be undone.</p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button variant="rose" onClick={handleResetEverything} disabled={resetFinanceData.isPending}>
              {resetFinanceData.isPending ? "Resetting..." : "Yes, Reset"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
