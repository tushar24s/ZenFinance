"use client";

import { Camera, ChevronDown, LogOut, Settings, UserCircle2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { Button } from "@/components/ui/button";
import {
  AUTH_CHANGE_EVENT,
  clearStoredAuth,
  getStoredProfileAvatar,
  getStoredUserEmail,
  PROFILE_AVATAR_CHANGE_EVENT,
  PROFILE_AVATAR_STORAGE_PREFIX,
  USER_EMAIL_STORAGE_KEY,
  setStoredProfileAvatar,
} from "@/lib/local-auth";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

export function ProfileMenu() {
  const triggerRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);

  const [open, setOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState({ top: 92, left: 16 });
  const [email, setEmail] = useState(() => getStoredUserEmail());
  const [avatar, setAvatar] = useState<string | null>(() => getStoredProfileAvatar());
  const canPortal = typeof document !== "undefined";

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    function updatePosition() {
      const rect = triggerRef.current?.getBoundingClientRect();
      if (!rect) {
        return;
      }

      const width = 240;
      const left = Math.max(12, Math.min(rect.right - width, window.innerWidth - width - 12));
      const top = rect.bottom + 8;

      setMenuPosition({ top, left });
    }

    updatePosition();

    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);

    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    function onClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      const insideTrigger = triggerRef.current?.contains(target);
      const insidePanel = panelRef.current?.contains(target);

      if (!insideTrigger && !insidePanel) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [open]);

  useEffect(() => {
    function refreshProfileState() {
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
        refreshProfileState();
      }
    }

    window.addEventListener("storage", handleStorage);
    window.addEventListener(AUTH_CHANGE_EVENT, refreshProfileState);
    window.addEventListener(PROFILE_AVATAR_CHANGE_EVENT, refreshProfileState);

    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(AUTH_CHANGE_EVENT, refreshProfileState);
      window.removeEventListener(PROFILE_AVATAR_CHANGE_EVENT, refreshProfileState);
    };
  }, []);

  function handleFileUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const data = typeof reader.result === "string" ? reader.result : null;
      if (!data) {
        return;
      }

      setAvatar(data);
      setStoredProfileAvatar(data, email);
    };

    reader.readAsDataURL(file);
  }

  async function handleSignOut() {
    if (supabase) {
      await supabase.auth.signOut();
    }

    clearStoredAuth();
    window.location.href = "/login";
  }

  return (
    <>
      <div ref={triggerRef}>
        <Button
          variant="ghost"
          className="rounded-full border border-[color:var(--line)] bg-[color:var(--panel)]/70 px-2"
          onClick={() => setOpen((previous) => !previous)}
        >
          <span className="inline-flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border border-[color:var(--line)] bg-[color:var(--panel-strong)]">
            {avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatar} alt="Profile avatar" className="h-full w-full object-cover" />
            ) : (
              <UserCircle2 className="h-5 w-5 text-[color:var(--muted)]" />
            )}
          </span>
          <span className="hidden max-w-24 truncate text-xs font-medium sm:inline">{email}</span>
          <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
        </Button>
      </div>

      {open && canPortal
        ? createPortal(
            <div
              ref={panelRef}
              className="surface fixed z-[520] w-60 rounded-2xl p-2 shadow-2xl"
              style={{ top: menuPosition.top, left: menuPosition.left }}
            >
              <div className="border-b border-[color:var(--line)] px-3 py-2">
                <p className="text-sm font-semibold text-[color:var(--foreground)]">Your Profile</p>
                <p className="truncate text-xs text-[color:var(--muted)]">{email}</p>
              </div>

              <div className="space-y-1 p-2">
                <button
                  type="button"
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-[color:var(--foreground)] hover:bg-[color:var(--panel-strong)]"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Camera className="h-4 w-4" />
                  Add Profile Pic
                </button>

                <Link
                  href="/profile"
                  className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-[color:var(--foreground)] hover:bg-[color:var(--panel-strong)]"
                  onClick={() => setOpen(false)}
                >
                  <Settings className="h-4 w-4" />
                  Profile Settings
                </Link>

                <button
                  type="button"
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium text-emerald-600 hover:bg-emerald-500/10 dark:text-emerald-300"
                  onClick={() => {
                    setOpen(false);
                    window.location.href = "/?zenPro=1";
                  }}
                >
                  <Settings className="h-4 w-4" />
                  Unlock Zen Pro
                </button>

                <button
                  type="button"
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-rose-400 hover:bg-rose-500/10"
                  onClick={handleSignOut}
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileUpload}
              />
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
