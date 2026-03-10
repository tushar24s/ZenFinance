"use client";

import { ArrowRight, KeyRound, LockKeyhole, Mail, ShieldCheck, UserCircle2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { clearStoredAuth, setStoredAuth } from "@/lib/local-auth";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type AuthMode = "signin" | "signup" | "forgot";

type LoadingAction =
  | "signin"
  | "google"
  | "signup_send"
  | "signup_verify"
  | "signup_resend"
  | "forgot_send"
  | "forgot_reset"
  | "forgot_resend"
  | null;

function isValidEmail(value: string) {
  return EMAIL_REGEX.test(value.trim());
}

function isValidPassword(value: string) {
  return value.length >= 8;
}

function persistLocalAuth(email: string) {
  setStoredAuth(email);
}

function clearLocalAuth() {
  clearStoredAuth();
}

function getAuthErrorMessage(error: unknown) {
  if (error instanceof Error) {
    const message = error.message?.trim() || "Authentication request failed.";
    if (message.toLowerCase().includes("failed to fetch")) {
      return "Unable to reach Supabase. Check your internet connection and Supabase URL.";
    }

    return message;
  }

  return "Authentication request failed.";
}

export default function LoginPage() {
  const router = useRouter();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);

  const [mode, setMode] = useState<AuthMode>("signin");
  const [loadingAction, setLoadingAction] = useState<LoadingAction>(null);
  const [formError, setFormError] = useState("");
  const [formNotice, setFormNotice] = useState("");

  const [signInEmail, setSignInEmail] = useState("");
  const [signInPassword, setSignInPassword] = useState("");

  const [signUpName, setSignUpName] = useState("");
  const [signUpEmail, setSignUpEmail] = useState("");
  const [signUpOtp, setSignUpOtp] = useState("");
  const [signUpPassword, setSignUpPassword] = useState("");
  const [signUpConfirmPassword, setSignUpConfirmPassword] = useState("");
  const [signUpStep, setSignUpStep] = useState<"details" | "verify">("details");

  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotOtp, setForgotOtp] = useState("");
  const [forgotNewPassword, setForgotNewPassword] = useState("");
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState("");
  const [forgotStep, setForgotStep] = useState<"email" | "reset">("email");

  useEffect(() => {
    if (!supabase) {
      return;
    }

    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active || !data.session?.user) {
        return;
      }

      persistLocalAuth(data.session.user.email ?? "user@zenfinance.app");
      router.replace("/");
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session?.user) {
        return;
      }

      persistLocalAuth(session.user.email ?? "user@zenfinance.app");
      router.replace("/");
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [router, supabase]);

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode);
    setFormError("");
    setFormNotice("");
  }

  async function handleSignIn(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    setFormNotice("");

    if (!isValidEmail(signInEmail)) {
      setFormError("Enter a valid email address.");
      return;
    }

    if (!isValidPassword(signInPassword)) {
      setFormError("Password must be at least 8 characters.");
      return;
    }

    if (!supabase) {
      setFormError("Supabase is not configured.");
      return;
    }

    setLoadingAction("signin");

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: signInEmail.trim(),
        password: signInPassword,
      });

      if (error) {
        setFormError(error.message);
        return;
      }

      persistLocalAuth(data.user.email ?? signInEmail.trim());
      router.push("/");
    } catch (error) {
      setFormError(getAuthErrorMessage(error));
    } finally {
      setLoadingAction(null);
    }
  }

  async function handleGoogleSignIn() {
    setFormError("");
    setFormNotice("");

    if (!supabase) {
      setFormError("Supabase is not configured. Add env keys to enable Google sign-in.");
      return;
    }

    setLoadingAction("google");

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/login`,
        },
      });

      if (error) {
        setLoadingAction(null);
        setFormError(error.message);
      }
    } catch (error) {
      setFormError(getAuthErrorMessage(error));
      setLoadingAction(null);
    }
  }

  async function handleSendSignupCode(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    setFormNotice("");

    if (!signUpName.trim()) {
      setFormError("Name is required.");
      return;
    }

    if (!isValidEmail(signUpEmail)) {
      setFormError("Enter a valid email address.");
      return;
    }

    if (!supabase) {
      setFormError("Supabase is not configured. Add env keys to enable account creation.");
      return;
    }

    setLoadingAction("signup_send");

    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: signUpEmail.trim(),
        options: {
          shouldCreateUser: true,
          data: {
            full_name: signUpName.trim(),
          },
        },
      });

      if (error) {
        setFormError(error.message);
        return;
      }

      setSignUpStep("verify");
      setFormNotice("Verification code sent. Enter OTP and set a password.");
    } catch (error) {
      setFormError(getAuthErrorMessage(error));
    } finally {
      setLoadingAction(null);
    }
  }

  async function handleVerifySignupOtp(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    setFormNotice("");

    if (!signUpOtp.trim()) {
      setFormError("Verification code is required.");
      return;
    }

    if (!isValidPassword(signUpPassword)) {
      setFormError("Password must be at least 8 characters.");
      return;
    }

    if (signUpPassword !== signUpConfirmPassword) {
      setFormError("Passwords do not match.");
      return;
    }

    if (!supabase) {
      setFormError("Supabase is not configured.");
      return;
    }

    setLoadingAction("signup_verify");

    try {
      const verifyAttempt = await supabase.auth.verifyOtp({
        email: signUpEmail.trim(),
        token: signUpOtp.trim(),
        type: "email",
      });

      if (verifyAttempt.error) {
        setFormError(verifyAttempt.error.message);
        return;
      }

      const updateAttempt = await supabase.auth.updateUser({
        password: signUpPassword,
        data: {
          full_name: signUpName.trim(),
        },
      });

      if (updateAttempt.error) {
        setFormError(updateAttempt.error.message);
        return;
      }

      persistLocalAuth(updateAttempt.data.user?.email ?? signUpEmail.trim());
      router.push("/");
    } catch (error) {
      setFormError(getAuthErrorMessage(error));
    } finally {
      setLoadingAction(null);
    }
  }

  async function handleResendSignupCode() {
    setFormError("");
    setFormNotice("");

    if (!supabase) {
      setFormError("Supabase is not configured.");
      return;
    }

    setLoadingAction("signup_resend");

    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: signUpEmail.trim(),
        options: {
          shouldCreateUser: true,
          data: {
            full_name: signUpName.trim(),
          },
        },
      });

      if (error) {
        setFormError(error.message);
        return;
      }

      setFormNotice("A new verification code was sent to your email.");
    } catch (error) {
      setFormError(getAuthErrorMessage(error));
    } finally {
      setLoadingAction(null);
    }
  }

  async function handleSendForgotCode(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    setFormNotice("");

    if (!isValidEmail(forgotEmail)) {
      setFormError("Enter a valid email address.");
      return;
    }

    if (!supabase) {
      setFormError("Supabase is not configured. Add env keys to enable reset flow.");
      return;
    }

    setLoadingAction("forgot_send");

    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: forgotEmail.trim(),
        options: {
          shouldCreateUser: false,
        },
      });

      if (error) {
        setFormError(error.message);
        return;
      }

      setForgotStep("reset");
      setFormNotice("Reset code sent. Enter OTP and set your new password.");
    } catch (error) {
      setFormError(getAuthErrorMessage(error));
    } finally {
      setLoadingAction(null);
    }
  }

  async function handleResetPassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    setFormNotice("");

    if (!forgotOtp.trim()) {
      setFormError("OTP is required.");
      return;
    }

    if (!isValidPassword(forgotNewPassword)) {
      setFormError("New password must be at least 8 characters.");
      return;
    }

    if (forgotNewPassword !== forgotConfirmPassword) {
      setFormError("Passwords do not match.");
      return;
    }

    if (!supabase) {
      setFormError("Supabase is not configured.");
      return;
    }

    setLoadingAction("forgot_reset");

    try {
      const verifyEmailOtp = await supabase.auth.verifyOtp({
        email: forgotEmail.trim(),
        token: forgotOtp.trim(),
        type: "email",
      });

      if (verifyEmailOtp.error) {
        const verifyRecoveryOtp = await supabase.auth.verifyOtp({
          email: forgotEmail.trim(),
          token: forgotOtp.trim(),
          type: "recovery",
        });

        if (verifyRecoveryOtp.error) {
          setFormError(verifyRecoveryOtp.error.message);
          return;
        }
      }

      const updateAttempt = await supabase.auth.updateUser({
        password: forgotNewPassword,
      });

      if (updateAttempt.error) {
        setFormError(updateAttempt.error.message);
        return;
      }

      await supabase.auth.signOut();
      clearLocalAuth();

      setMode("signin");
      setForgotStep("email");
      setSignInEmail(forgotEmail.trim());
      setSignInPassword("");
      setForgotOtp("");
      setForgotNewPassword("");
      setForgotConfirmPassword("");

      setFormNotice("Password updated. Sign in with your new password.");
    } catch (error) {
      setFormError(getAuthErrorMessage(error));
    } finally {
      setLoadingAction(null);
    }
  }

  async function handleResendForgotCode() {
    setFormError("");
    setFormNotice("");

    if (!supabase) {
      setFormError("Supabase is not configured.");
      return;
    }

    setLoadingAction("forgot_resend");

    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: forgotEmail.trim(),
        options: {
          shouldCreateUser: false,
        },
      });

      if (error) {
        setFormError(error.message);
        return;
      }

      setFormNotice("A new reset code was sent.");
    } catch (error) {
      setFormError(getAuthErrorMessage(error));
    } finally {
      setLoadingAction(null);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_0%,rgba(16,185,129,0.25),transparent_32%),radial-gradient(circle_at_90%_10%,rgba(251,113,133,0.22),transparent_35%)]" />
      <div className="absolute right-4 top-4 z-10">
        <ThemeToggle />
      </div>

      <div className="surface relative w-full max-w-lg rounded-3xl p-8 shadow-2xl">
        <div className="mb-6 text-center">
          <p className="text-xs uppercase tracking-[0.28em] text-[color:var(--muted)]">Welcome to ZenFinance</p>
          <h1 className="mt-2 text-3xl font-semibold text-[color:var(--foreground)]">Secure Access</h1>
          <p className="mt-2 text-sm text-[color:var(--muted)]">
            Sign in, create account with OTP, or reset password using email verification code.
          </p>
        </div>

        <div className="mb-5 grid grid-cols-3 gap-2 rounded-2xl border border-[color:var(--line)] bg-[color:var(--panel)] p-1">
          <button
            type="button"
            className={`rounded-xl px-3 py-2 text-xs font-semibold transition ${
              mode === "signin"
                ? "bg-emerald-500 text-black"
                : "text-[color:var(--muted)] hover:bg-[color:var(--panel-strong)]"
            }`}
            onClick={() => switchMode("signin")}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`rounded-xl px-3 py-2 text-xs font-semibold transition ${
              mode === "signup"
                ? "bg-emerald-500 text-black"
                : "text-[color:var(--muted)] hover:bg-[color:var(--panel-strong)]"
            }`}
            onClick={() => switchMode("signup")}
          >
            Create Account
          </button>
          <button
            type="button"
            className={`rounded-xl px-3 py-2 text-xs font-semibold transition ${
              mode === "forgot"
                ? "bg-emerald-500 text-black"
                : "text-[color:var(--muted)] hover:bg-[color:var(--panel-strong)]"
            }`}
            onClick={() => switchMode("forgot")}
          >
            Forgot Password
          </button>
        </div>

        {mode === "signin" ? (
          <form className="space-y-4" onSubmit={handleSignIn} noValidate>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[color:var(--muted)]">Email</span>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[color:var(--muted)]" />
                <Input
                  type="email"
                  placeholder="you@example.com"
                  className="pl-9"
                  value={signInEmail}
                  onChange={(event) => setSignInEmail(event.target.value)}
                />
              </div>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[color:var(--muted)]">Password</span>
              <div className="relative">
                <LockKeyhole className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[color:var(--muted)]" />
                <Input
                  type="password"
                  placeholder="••••••••"
                  className="pl-9"
                  value={signInPassword}
                  onChange={(event) => setSignInPassword(event.target.value)}
                />
              </div>
            </label>

            <Button type="submit" className="w-full" disabled={Boolean(loadingAction)}>
              {loadingAction === "signin" ? "Signing in..." : "Continue"}
              <ArrowRight className="h-4 w-4" />
            </Button>

            <div className="my-3 flex items-center gap-3">
              <div className="h-px flex-1 bg-[color:var(--line)]" />
              <span className="text-[11px] uppercase tracking-[0.2em] text-[color:var(--muted)]">or</span>
              <div className="h-px flex-1 bg-[color:var(--line)]" />
            </div>

            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={handleGoogleSignIn}
              disabled={Boolean(loadingAction)}
            >
              {loadingAction === "google" ? "Redirecting..." : "Continue with Google"}
            </Button>
          </form>
        ) : null}

        {mode === "signup" ? (
          <>
            {signUpStep === "details" ? (
              <form className="space-y-4" onSubmit={handleSendSignupCode} noValidate>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[color:var(--muted)]">Full Name</span>
                  <div className="relative">
                    <UserCircle2 className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[color:var(--muted)]" />
                    <Input
                      type="text"
                      placeholder="Tushar Singh"
                      className="pl-9"
                      value={signUpName}
                      onChange={(event) => setSignUpName(event.target.value)}
                    />
                  </div>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[color:var(--muted)]">Email</span>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[color:var(--muted)]" />
                    <Input
                      type="email"
                      placeholder="you@example.com"
                      className="pl-9"
                      value={signUpEmail}
                      onChange={(event) => setSignUpEmail(event.target.value)}
                    />
                  </div>
                </label>

                <Button type="submit" className="w-full" disabled={Boolean(loadingAction)}>
                  {loadingAction === "signup_send" ? "Sending code..." : "Send Verification Code"}
                  <ShieldCheck className="h-4 w-4" />
                </Button>
              </form>
            ) : (
              <form className="space-y-4" onSubmit={handleVerifySignupOtp} noValidate>
                <p className="text-xs text-[color:var(--muted)]">
                  Enter the OTP sent to <span className="font-semibold text-[color:var(--foreground)]">{signUpEmail}</span>
                  , then create your password.
                </p>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[color:var(--muted)]">Verification Code (OTP)</span>
                  <div className="relative">
                    <KeyRound className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[color:var(--muted)]" />
                    <Input
                      type="text"
                      placeholder="123456"
                      className="pl-9"
                      value={signUpOtp}
                      onChange={(event) => setSignUpOtp(event.target.value)}
                    />
                  </div>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[color:var(--muted)]">Create Password</span>
                  <div className="relative">
                    <LockKeyhole className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[color:var(--muted)]" />
                    <Input
                      type="password"
                      placeholder="At least 8 characters"
                      className="pl-9"
                      value={signUpPassword}
                      onChange={(event) => setSignUpPassword(event.target.value)}
                    />
                  </div>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[color:var(--muted)]">Confirm Password</span>
                  <div className="relative">
                    <LockKeyhole className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[color:var(--muted)]" />
                    <Input
                      type="password"
                      placeholder="Re-enter password"
                      className="pl-9"
                      value={signUpConfirmPassword}
                      onChange={(event) => setSignUpConfirmPassword(event.target.value)}
                    />
                  </div>
                </label>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <Button type="submit" disabled={Boolean(loadingAction)}>
                    {loadingAction === "signup_verify" ? "Verifying..." : "Verify OTP & Create"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleResendSignupCode}
                    disabled={Boolean(loadingAction)}
                  >
                    {loadingAction === "signup_resend" ? "Resending..." : "Resend Code"}
                  </Button>
                </div>
              </form>
            )}
          </>
        ) : null}

        {mode === "forgot" ? (
          <>
            {forgotStep === "email" ? (
              <form className="space-y-4" onSubmit={handleSendForgotCode} noValidate>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[color:var(--muted)]">Account Email</span>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[color:var(--muted)]" />
                    <Input
                      type="email"
                      placeholder="you@example.com"
                      className="pl-9"
                      value={forgotEmail}
                      onChange={(event) => setForgotEmail(event.target.value)}
                    />
                  </div>
                </label>

                <Button type="submit" className="w-full" disabled={Boolean(loadingAction)}>
                  {loadingAction === "forgot_send" ? "Sending code..." : "Send Password Reset OTP"}
                </Button>
              </form>
            ) : (
              <form className="space-y-4" onSubmit={handleResetPassword} noValidate>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[color:var(--muted)]">Reset OTP</span>
                  <div className="relative">
                    <KeyRound className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[color:var(--muted)]" />
                    <Input
                      type="text"
                      placeholder="123456"
                      className="pl-9"
                      value={forgotOtp}
                      onChange={(event) => setForgotOtp(event.target.value)}
                    />
                  </div>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[color:var(--muted)]">New Password</span>
                  <div className="relative">
                    <LockKeyhole className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[color:var(--muted)]" />
                    <Input
                      type="password"
                      placeholder="At least 8 characters"
                      className="pl-9"
                      value={forgotNewPassword}
                      onChange={(event) => setForgotNewPassword(event.target.value)}
                    />
                  </div>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[color:var(--muted)]">Confirm New Password</span>
                  <div className="relative">
                    <LockKeyhole className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[color:var(--muted)]" />
                    <Input
                      type="password"
                      placeholder="Re-enter new password"
                      className="pl-9"
                      value={forgotConfirmPassword}
                      onChange={(event) => setForgotConfirmPassword(event.target.value)}
                    />
                  </div>
                </label>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <Button type="submit" disabled={Boolean(loadingAction)}>
                    {loadingAction === "forgot_reset" ? "Resetting..." : "Verify OTP & Reset"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleResendForgotCode}
                    disabled={Boolean(loadingAction)}
                  >
                    {loadingAction === "forgot_resend" ? "Resending..." : "Resend OTP"}
                  </Button>
                </div>
              </form>
            )}
          </>
        ) : null}

        {formError ? <p className="mt-4 rounded-xl bg-rose-500/10 px-3 py-2 text-xs text-rose-400">{formError}</p> : null}
        {formNotice ? (
          <p className="mt-4 rounded-xl bg-emerald-500/10 px-3 py-2 text-xs text-emerald-500 dark:text-emerald-300">
            {formNotice}
          </p>
        ) : null}

        <p className="mt-4 text-xs text-[color:var(--muted)]">
          If OTP is not arriving, configure Supabase email templates to send OTP codes instead of magic links.
        </p>
      </div>
    </div>
  );
}
