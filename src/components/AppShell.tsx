"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  Smartphone,
  PlusCircle,
  Wallet,
  LogOut,
  ShieldCheck,
  Sun,
  Moon,
  Loader2,
} from "lucide-react";
import { useGadgetWin } from "@/context/GadgetWinContext";
import { isFirebaseConfigured } from "@/lib/firebase";
import { isAllowedAdminEmail } from "@/lib/auth-allowlist";
import { PulseDot } from "@/components/ui/PulseDot";
import { useTheme } from "@/components/Providers";
import { haptic } from "@/lib/feedback";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", mobileLabel: "Dashboard", icon: LayoutDashboard },
  { href: "/stok", label: "Stok HP", mobileLabel: "Stok", icon: Smartphone },
  { href: "/tambah", label: "Tambah Stok", mobileLabel: "Tambah", icon: PlusCircle },
  { href: "/kas", label: "Buku Kas", mobileLabel: "Kas", icon: Wallet },
];

const SIDEBAR_KEY = "gw_sidebar_collapsed";
const pillSpring = { type: "spring", stiffness: 560, damping: 42, mass: 0.7 } as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [pendingPath, setPendingPath] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState(false);

  const { resolvedTheme, setTheme, toggleTheme } = useTheme();
  const { units, settings, user, isDemoMode, signOut, loading } =
    useGadgetWin();

  const isLoginPage = pathname === "/login";
  const isAuthorized =
    !isFirebaseConfigured ||
    (Boolean(user) && isAllowedAdminEmail(user?.email, user?.emailVerified));

  // Redirect ketat ke /login untuk user belum terotorisasi & ke / jika sudah login di /login
  useEffect(() => {
    if (isFirebaseConfigured && !loading && !isAuthorized && !isLoginPage) {
      router.replace("/login");
    } else if (
      isLoginPage &&
      (!isFirebaseConfigured || (!loading && isAuthorized))
    ) {
      router.replace("/");
    }
  }, [loading, isAuthorized, isLoginPage, router]);

  // Muat preferensi sidebar: default collapsed di iPad/tablet (768-1023px), expanded di desktop (>=1024px)
  useEffect(() => {
    try {
      const saved = localStorage.getItem(SIDEBAR_KEY);
      if (saved === "1" || saved === "0") {
        setCollapsed(saved === "1");
      } else {
        setCollapsed(window.innerWidth >= 768 && window.innerWidth < 1024);
      }
    } catch {
      /* abaikan */
    }
  }, []);

  const toggleSidebar = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_KEY, next ? "1" : "0");
      } catch {
        /* abaikan */
      }
      return next;
    });
  };

  useEffect(() => {
    setPendingPath(null);
  }, [pathname]);

  const activePath = pendingPath ?? pathname;
  const readyCount = units.filter((u) => u.status === "READY").length;
  const isActive = (href: string) =>
    href === "/" ? activePath === "/" : activePath.startsWith(href);

  const handleNavClick = (href: string) => {
    if (href !== pathname) {
      setPendingPath(href);
    }
  };

  const handleSwitchTheme = (next: "light" | "dark") => {
    haptic(10);
    setTheme(next);
  };

  const handleToggleTheme = () => {
    haptic(10);
    toggleTheme();
  };

  // Halaman /login dirender tanpa sidebar/bottom-nav
  if (isLoginPage) {
    if (isFirebaseConfigured && (loading || isAuthorized)) {
      return (
        <div className="min-h-screen bg-[var(--bg-page)] flex flex-col items-center justify-center p-4 gap-3 text-[var(--text-secondary)]">
          <Loader2 className="w-6 h-6 animate-spin text-[var(--accent-primary)]" />
          <p className="text-sm font-medium">Memeriksa sesi admin...</p>
        </div>
      );
    }
    return <>{children}</>;
  }

  // Fail-closed gate: JANGAN pernah render halaman/data internal saat masih loading atau belum terotorisasi
  if (isFirebaseConfigured && (loading || !isAuthorized)) {
    return (
      <div className="min-h-screen bg-[var(--bg-page)] flex flex-col items-center justify-center p-4 gap-3 text-[var(--text-secondary)]">
        <div className="w-12 h-12 rounded-2xl bg-[var(--nav-active-bg)] text-[var(--nav-active-text)] font-heading font-extrabold text-xl flex items-center justify-center shadow-sm">
          GW
        </div>
        <div className="flex items-center gap-2 text-sm font-medium">
          <Loader2 className="w-4 h-4 animate-spin text-[var(--accent-primary)]" />
          <span>
            {loading ? "Memverifikasi akses admin..." : "Mengarahkan ke halaman login..."}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-primary)] flex flex-col md:flex-row">
      {/* Top Progress Bar saat berpindah halaman */}
      {pendingPath && pendingPath !== pathname && (
        <div className="fixed top-0 inset-x-0 z-50 h-0.5 bg-[var(--accent-soft-bg)] overflow-hidden">
          <motion.div
            className="h-full bg-[var(--accent-primary)] w-1/2"
            initial={{ x: "-100%" }}
            animate={{ x: "200%" }}
            transition={{ repeat: Infinity, duration: 0.9, ease: "easeInOut" }}
          />
        </div>
      )}

      {/* Tablet/iPad & Desktop Collapsible Sidebar Rail (76px <-> 240px) */}
      <aside
        className={`hidden md:flex md:flex-col md:fixed md:inset-y-0 bg-[var(--bg-card)] border-r border-[var(--border-subtle)] z-30 transition-[width] duration-200 ease-out ${
          collapsed ? "md:w-[76px]" : "md:w-[240px]"
        }`}
      >
        {/* Header Logo (Klik area logo GW untuk toggle collapse / expand sidebar) */}
        <div
          className={`h-[72px] border-b border-[var(--border-subtle)] flex items-center ${
            collapsed ? "justify-center px-2" : "px-4"
          }`}
        >
          <motion.button
            whileTap={{ scale: 0.95 }}
            type="button"
            onClick={toggleSidebar}
            title={collapsed ? "Perluas sidebar" : "Perkecil sidebar"}
            aria-label={collapsed ? "Perluas sidebar" : "Perkecil sidebar"}
            className={`flex items-center gap-3 min-w-0 rounded-xl p-1.5 -m-1.5 hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer text-left ${
              collapsed ? "justify-center" : "w-full"
            }`}
          >
            <div className="w-10 h-10 shrink-0 rounded-xl bg-[var(--nav-active-bg)] text-[var(--nav-active-text)] font-heading font-extrabold text-lg flex items-center justify-center shadow-sm">
              GW
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="font-heading font-bold text-base text-[var(--text-primary)] leading-tight truncate">
                  GadgetWin
                </div>
                <div className="text-xs text-[var(--text-secondary)] truncate">
                  Batu • Malang
                </div>
              </div>
            )}
          </motion.button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={true}
                title={collapsed ? item.label : undefined}
                onClick={() => handleNavClick(item.href)}
                className={`relative flex items-center rounded-xl text-sm font-medium transition-colors ${
                  collapsed
                    ? "justify-center h-11 w-full px-0"
                    : "justify-between px-3.5 py-2.5"
                } ${
                  active
                    ? "text-[var(--nav-active-text)] font-semibold"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="sidebar-pill"
                    className="absolute inset-0 rounded-xl bg-[var(--nav-active-bg)]"
                    transition={pillSpring}
                  />
                )}
                <span className="relative z-10 flex items-center gap-3">
                  <Icon
                    className={`w-[19px] h-[19px] shrink-0 ${
                      active
                        ? "text-[var(--nav-active-text)]"
                        : "text-[var(--text-secondary)]"
                    }`}
                  />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </span>

                {item.href === "/stok" &&
                  (collapsed ? (
                    <span className="absolute top-1.5 right-2.5 z-10">
                      <PulseDot
                        color="emerald"
                        size="xs"
                        title={`${readyCount} unit Ready`}
                      />
                    </span>
                  ) : (
                    <span
                      className={`relative z-10 inline-flex items-center gap-1.5 text-xs font-semibold px-2 py-0.5 rounded-full tabular-nums ${
                        active
                          ? "bg-black/15 text-[var(--nav-active-text)]"
                          : "bg-[var(--color-profit-bg)] text-[var(--color-profit)]"
                      }`}
                    >
                      <PulseDot color="emerald" size="xs" />
                      {readyCount}
                    </span>
                  ))}
              </Link>
            );
          })}
        </nav>

        {/* Bottom Theme Switch + Store Info */}
        <div className="p-3 border-t border-[var(--border-subtle)] space-y-2.5">
          {collapsed ? (
            <div className="flex flex-col items-center gap-2">
              <motion.button
                whileTap={{ scale: 0.92 }}
                type="button"
                onClick={handleToggleTheme}
                title={
                  resolvedTheme === "dark"
                    ? "Ganti ke Mode Terang"
                    : "Ganti ke Mode Gelap"
                }
                aria-label="Ganti tema"
                className="w-10 h-10 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)] text-[var(--text-primary)] flex items-center justify-center hover:border-[var(--border-strong)] transition-colors cursor-pointer"
              >
                {resolvedTheme === "dark" ? (
                  <Sun className="w-4 h-4 text-[#BEF264]" />
                ) : (
                  <Moon className="w-4 h-4 text-[#4A0E17]" />
                )}
              </motion.button>

              <div
                title={
                  isDemoMode
                    ? "Mode Demo Lokal"
                    : `Cloud Terhubung • WA: ${settings.whatsapp}`
                }
                className="w-10 h-10 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)] flex items-center justify-center"
              >
                <ShieldCheck className="w-4 h-4 text-[var(--color-profit)]" />
              </div>

              {user && (
                <motion.button
                  whileTap={{ scale: 0.92 }}
                  onClick={signOut}
                  title="Keluar"
                  aria-label="Keluar"
                  className="w-10 h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </motion.button>
              )}
            </div>
          ) : (
            <>
              {/* Switch Tema Terang / Gelap */}
              <div
                role="group"
                aria-label="Pilihan tema"
                className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)]"
              >
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  type="button"
                  onClick={() => handleSwitchTheme("light")}
                  className={`relative flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    resolvedTheme === "light"
                      ? "bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                  Terang
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  type="button"
                  onClick={() => handleSwitchTheme("dark")}
                  className={`relative flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    resolvedTheme === "dark"
                      ? "bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  Gelap
                </motion.button>
              </div>

              <div className="bg-[var(--bg-subtle)] border border-[var(--border-subtle)] rounded-xl p-3 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-[var(--color-profit)]" />
                    {isDemoMode ? "Mode Demo Lokal" : "Cloud Terhubung"}
                  </span>
                </div>
                <div className="text-[var(--text-secondary)]">
                  WA: {settings.whatsapp}
                </div>
                {user && (
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    onClick={signOut}
                    className="mt-1 w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-page)] text-[var(--text-secondary)] font-medium transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Keluar
                  </motion.button>
                )}
              </div>
            </>
          )}
        </div>
      </aside>

      {/* Mobile Top Header (hanya < md, glassmorphism + tombol switch tema) */}
      <header className="md:hidden sticky top-0 z-30 bg-[var(--bg-elevated)] backdrop-blur-md border-b border-[var(--border-subtle)] px-4 h-14 flex items-center justify-between pt-[env(safe-area-inset-top)]">
        <Link
          href="/"
          prefetch={true}
          onClick={() => handleNavClick("/")}
          className="flex items-center gap-2.5"
        >
          <div className="w-8 h-8 rounded-lg bg-[var(--nav-active-bg)] text-[var(--nav-active-text)] font-heading font-extrabold text-sm flex items-center justify-center">
            GW
          </div>
          <span className="font-heading font-bold text-base text-[var(--text-primary)]">
            GadgetWin
          </span>
        </Link>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[var(--color-profit-bg)] text-[var(--color-profit)]">
            <PulseDot color="emerald" size="xs" />
            {readyCount} Ready
          </span>
          <motion.button
            whileTap={{ scale: 0.9 }}
            type="button"
            onClick={handleToggleTheme}
            aria-label={
              resolvedTheme === "dark"
                ? "Ganti ke Mode Terang"
                : "Ganti ke Mode Gelap"
            }
            className="p-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-primary)] cursor-pointer"
          >
            {resolvedTheme === "dark" ? (
              <Sun className="w-4 h-4 text-[#BEF264]" />
            ) : (
              <Moon className="w-4 h-4 text-[#4A0E17]" />
            )}
          </motion.button>
          {user && (
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={signOut}
              title="Keluar"
              className="p-1.5 rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] bg-[var(--bg-card)]"
            >
              <LogOut className="w-4 h-4" />
            </motion.button>
          )}
        </div>
      </header>

      {/* Main Content (bergeser mulus mengikuti lebar sidebar rail) */}
      <main
        className={`flex-1 pb-24 md:pb-8 transition-[padding-left] duration-200 ease-out ${
          collapsed ? "md:pl-[76px]" : "md:pl-[240px]"
        }`}
      >
        <motion.div
          key={pathname}
          initial={{ opacity: 0.75, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.14, ease: [0.2, 0, 0, 1] }}
          className="max-w-[1400px] mx-auto px-4 sm:px-6 py-5 sm:py-6"
        >
          {children}
        </motion.div>
      </main>

      {/* Mobile Sticky Bottom Navigation (hanya < md, glassmorphism, 4 Tab) */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[var(--bg-elevated)] backdrop-blur-md border-t border-[var(--border-subtle)] px-2 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] grid grid-cols-4 gap-1 shadow-[0_-4px_16px_rgba(0,0,0,0.12)]">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch={true}
              onClick={() => handleNavClick(item.href)}
              className={`relative flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-medium transition-colors ${
                active
                  ? "text-[var(--nav-active-text)] font-semibold"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="bottom-nav-pill"
                  className="absolute inset-x-1.5 inset-y-0 rounded-xl bg-[var(--nav-active-bg)]"
                  transition={pillSpring}
                />
              )}
              <motion.span
                whileTap={{ scale: 0.9 }}
                className="relative z-10 flex flex-col items-center"
              >
                <Icon className="w-5 h-5 mb-0.5" />
                <span>{item.mobileLabel}</span>
              </motion.span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
