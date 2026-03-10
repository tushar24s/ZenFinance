"use client";

import { LogIn, LogOut, ShieldCheck } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function AuthControls() {
  const [email, setEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [biometricAvailable, setBiometricAvailable] = useState(false);

  const supabase = useMemo(() => createSupabaseBrowserClient(), []);

  useEffect(() => {
    if (!supabase) {
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) {
        return;
      }

      setEmail(data.session?.user.email ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setEmail(session?.user.email ?? null);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [supabase]);

  useEffect(() => {
    if (typeof window === "undefined" || typeof PublicKeyCredential === "undefined") {
      return;
    }

    PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
      .then((available) => {
        setBiometricAvailable(available);
      })
      .catch(() => {
        setBiometricAvailable(false);
      });
  }, []);

  async function signInWithGoogle() {
    if (!supabase) {
      return;
    }

    setLoading(true);
    await supabase.auth.signInWithOAuth({ provider: "google" });
    setLoading(false);
  }

  async function signOut() {
    if (!supabase) {
      return;
    }

    setLoading(true);
    await supabase.auth.signOut();
    setLoading(false);
  }

  if (!supabase) {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-zinc-300">
        <ShieldCheck className="h-4 w-4 text-emerald-300" />
        Supabase auth is not configured
      </div>
    );
  }

  if (email) {
    return (
      <div className="flex items-center gap-2">
        {biometricAvailable ? (
          <span className="hidden rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2 py-1 text-[11px] text-emerald-300 lg:inline">
            Biometric Ready
          </span>
        ) : null}
        <span className="hidden text-xs text-zinc-400 sm:block">{email}</span>
        <Button variant="outline" size="sm" disabled={loading} onClick={signOut}>
          <LogOut className="h-4 w-4" />
          Sign out
        </Button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      {biometricAvailable ? (
        <span className="hidden rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2 py-1 text-[11px] text-emerald-300 lg:inline">
          Biometric Ready
        </span>
      ) : null}
      <Button size="sm" variant="ghost" disabled={loading} onClick={signInWithGoogle}>
        <LogIn className="h-4 w-4" />
        Continue with Google
      </Button>
    </div>
  );
}
