"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  BarChart3,
  BellRing,
  CreditCard,
  HandCoins,
  LayoutGrid,
  Landmark,
  Laptop,
  Menu,
  PiggyBank,
  Plane,
  Sparkles,
  Trophy,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type PropsWithChildren, useEffect, useMemo, useState } from "react";

import { AddTransactionDialog } from "@/components/add-transaction-dialog";
import { CurrencySelector } from "@/components/currency-selector";
import { NotificationCenter } from "@/components/notification-center";
import { ProfileMenu } from "@/components/profile-menu";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { APP_NAME } from "@/lib/constants";
import { clearStoredAuth, setStoredAuth } from "@/lib/local-auth";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutGrid },
  { href: "/zen-lab", label: "Salary + Zen", icon: Sparkles },
  { href: "/loans", label: "Loans", icon: Landmark },
  { href: "/trips", label: "Trips", icon: Plane },
  { href: "/gadgets", label: "Gadgets", icon: Laptop },
  { href: "/subscriptions", label: "Subscriptions", icon: BellRing },
  { href: "/transactions", label: "Transactions", icon: CreditCard },
  { href: "/expenses", label: "Expenses", icon: HandCoins },
  { href: "/budgets", label: "Budgets", icon: PiggyBank },
  { href: "/insights", label: "Insights", icon: BarChart3 },
  { href: "/challenges", label: "Challenges", icon: Trophy },
];

export function AppShell({ children }: PropsWithChildren) {
  const pathname = usePathname();
  const router = useRouter();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [hasAuth, setHasAuth] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);

  const sidebarWidth = useMemo(() => (isCollapsed ? "lg:w-[92px]" : "lg:w-[260px]"), [isCollapsed]);

  useEffect(() => {
    if (!supabase) {
      router.replace("/login");
      return;
    }

    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) {
        return;
      }

      const user = data.session?.user ?? null;
      const userEmail = user?.email ?? "user@zenfinance.app";

      if (user) {
        setStoredAuth(userEmail);
      } else {
        clearStoredAuth();
        router.replace("/login");
      }

      setHasAuth(Boolean(user));
      setAuthReady(true);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) {
        return;
      }

      const user = session?.user ?? null;
      const userEmail = user?.email ?? "user@zenfinance.app";

      if (user) {
        setStoredAuth(userEmail);
      } else {
        clearStoredAuth();
        router.replace("/login");
      }

      setHasAuth(Boolean(user));
      setAuthReady(true);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [router, supabase]);

  if (!authReady || !hasAuth) {
    return null;
  }

  return (
    <div className="min-h-screen p-4 sm:p-6 lg:p-8">
      <div className="mx-auto flex w-full max-w-7xl gap-4">
        <aside
          className={cn(
            "surface fixed inset-y-4 left-4 z-50 flex w-[260px] flex-col rounded-3xl p-4 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] lg:static lg:inset-auto lg:h-auto",
            sidebarWidth,
            mobileOpen ? "translate-x-0" : "-translate-x-[115%] lg:translate-x-0",
          )}
        >
          <div className="mb-4 flex items-center justify-between gap-2 px-1">
            <div
              className={cn(
                "overflow-hidden transition-all duration-300",
                isCollapsed ? "w-0 opacity-0" : "w-auto opacity-100",
              )}
            >
              <p className="text-[11px] uppercase tracking-[0.2em] text-[color:var(--muted)]">Personal Finance</p>
              <h1 className="mt-1 text-xl font-semibold text-[color:var(--foreground)]">{APP_NAME}</h1>
            </div>

            <Button
              variant="ghost"
              size="icon"
              className="rounded-full lg:hidden"
              onClick={() => setMobileOpen(false)}
              aria-label="Close sidebar"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              const Icon = item.icon;

              return (
                <Button
                  key={item.href}
                  asChild
                  variant={active ? "default" : "ghost"}
                  className={cn(
                    "h-11 w-full justify-start rounded-2xl transition-all",
                    isCollapsed && "justify-center px-0",
                    active && "text-black",
                  )}
                >
                  <Link href={item.href} onClick={() => setMobileOpen(false)}>
                    <Icon className="h-4 w-4" />
                    <span
                      className={cn(
                        "overflow-hidden whitespace-nowrap text-sm transition-all duration-300",
                        isCollapsed ? "w-0 opacity-0" : "w-auto opacity-100",
                      )}
                    >
                      {item.label}
                    </span>
                  </Link>
                </Button>
              );
            })}
          </nav>
        </aside>

        {mobileOpen ? (
          <button
            type="button"
            className="fixed inset-0 z-40 bg-black/40 lg:hidden"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation overlay"
          />
        ) : null}

        <div className="min-w-0 flex-1 space-y-4">
          <header className="surface flex flex-wrap items-center justify-between gap-3 rounded-3xl p-4">
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                className="rounded-full lg:hidden"
                onClick={() => setMobileOpen((previous) => !previous)}
                aria-label="Open navigation"
              >
                <Menu className="h-5 w-5" />
              </Button>

              <Button
                variant="ghost"
                size="icon"
                className="hidden rounded-full lg:inline-flex"
                onClick={() => setIsCollapsed((previous) => !previous)}
                aria-label="Toggle sidebar collapse"
              >
                <Menu className="h-5 w-5" />
              </Button>

              <div>
                <p className="text-xs uppercase tracking-[0.24em] text-[color:var(--muted)]">Post Login Workspace</p>
                <p className="text-sm text-[color:var(--muted)]">Responsive finance dashboard layout.</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <AddTransactionDialog buttonLabel="Add Transaction" />
              <AddTransactionDialog buttonLabel="Add Expense" buttonVariant="rose" initialType="expense" />
              <CurrencySelector />
              <ThemeToggle />
              <NotificationCenter />
              <ProfileMenu />
            </div>
          </header>

          <AnimatePresence mode="wait">
            <motion.main
              key={pathname}
              layout
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ type: "spring", stiffness: 86, damping: 20, mass: 0.8 }}
              className="space-y-4"
            >
              {children}
            </motion.main>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
