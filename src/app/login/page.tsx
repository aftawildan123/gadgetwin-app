"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { LogIn, ShieldAlert, Loader2, Sun, Moon } from "lucide-react";
import { toast } from "sonner";
import { useGadgetWin } from "@/context/GadgetWinContext";
import { useTheme } from "@/components/Providers";
import { AUTH_DENIED_MESSAGE } from "@/lib/auth-allowlist";
import { haptic } from "@/lib/feedback";

export default function LoginPage() {
  const router = useRouter();
  const { signInGoogle, signingIn, authError } = useGadgetWin();
  const { resolvedTheme, toggleTheme } = useTheme();

  useEffect(() => {
    if (authError) {
      toast.error(authError);
    }
  }, [authError]);

  const handleSignIn = async () => {
    haptic(10);
    const ok = await signInGoogle();
    if (ok) {
      haptic(12);
      router.replace("/");
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-page)] flex items-center justify-center p-4 relative">
      <motion.button
        whileTap={{ scale: 0.92 }}
        type="button"
        onClick={() => {
          haptic(10);
          toggleTheme();
        }}
        aria-label={
          resolvedTheme === "dark"
            ? "Ganti ke Mode Terang"
            : "Ganti ke Mode Gelap"
        }
        className="fixed top-4 right-4 p-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs cursor-pointer"
      >
        {resolvedTheme === "dark" ? (
          <Sun className="w-4 h-4 text-[#BEF264]" />
        ) : (
          <Moon className="w-4 h-4 text-[#4A0E17]" />
        )}
      </motion.button>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
        className="gw-card p-7 sm:p-8 max-w-md w-full text-center shadow-sm"
      >
        <div className="w-14 h-14 rounded-2xl bg-[var(--nav-active-bg)] text-[var(--nav-active-text)] font-heading font-extrabold text-2xl flex items-center justify-center mx-auto mb-4 shadow-sm">
          GW
        </div>

        <h1 className="font-heading text-2xl font-bold text-[var(--text-primary)] mb-2">
          GadgetWin Operations
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mb-6">
          Masuk dengan akun Google admin terdaftar untuk mengakses stok HP, Buku
          Kas, dan Auto-Post Studio.
        </p>

        {authError && (
          <div
            role="alert"
            className="mb-5 p-3.5 rounded-xl bg-[var(--color-loss-bg)] border border-[var(--color-loss)]/30 text-[var(--color-loss)] text-xs sm:text-sm text-left flex items-start gap-2.5"
          >
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="leading-relaxed font-medium">
              {authError || AUTH_DENIED_MESSAGE}
            </div>
          </div>
        )}

        <motion.button
          whileTap={{ scale: 0.96 }}
          type="button"
          disabled={signingIn}
          onClick={handleSignIn}
          className="w-full py-3 px-4 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-60 text-[var(--accent-primary-text)] font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer touch-manipulation"
        >
          {signingIn ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Memverifikasi akun...
            </>
          ) : (
            <>
              <LogIn className="w-4 h-4" />
              Masuk dengan Google
            </>
          )}
        </motion.button>

        <p className="text-[11px] text-[var(--text-secondary)] mt-4">
          Hanya email admin yang terdaftar di sistem yang dapat masuk.
        </p>
      </motion.div>
    </div>
  );
}
