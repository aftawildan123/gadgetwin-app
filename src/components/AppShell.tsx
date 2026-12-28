"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  Smartphone,
  PlusCircle,
  Wallet,
  LogIn,
  LogOut,
  ShieldCheck,
} from "lucide-react";
import { useGadgetWin } from "@/context/GadgetWinContext";
import { isFirebaseConfigured } from "@/lib/firebase";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", mobileLabel: "Dashboard", icon: LayoutDashboard },
  { href: "/stok", label: "Stok HP", mobileLabel: "Stok", icon: Smartphone },
  { href: "/tambah", label: "Tambah Stok", mobileLabel: "Tambah", icon: PlusCircle },
  { href: "/kas", label: "Buku Kas", mobileLabel: "Kas", icon: Wallet },
];

const pillSpring = { type: "spring", stiffness: 560, damping: 42, mass: 0.7 } as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [pendingPath, setPendingPath] = useState<string | null>(null);
  const { units, settings, user, isDemoMode, signInGoogle, signOut, loading } =
    useGadgetWin();

  // Reset indikator pending begitu route baru selesai dimuat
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

  // Jika Firebase sudah dikonfigurasi tetapi user belum login
  if (!loading && isFirebaseConfigured && !user) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: [0.2, 0, 0, 1] }}
          className="bg-white border border-[#E2E8F0] rounded-2xl p-8 max-w-md w-full text-center shadow-sm"
        >
          <div className="w-14 h-14 rounded-2xl bg-[#D92D20] text-white font-heading font-extrabold text-2xl flex items-center justify-center mx-auto mb-4">
            GW
          </div>
          <h1 className="text-2xl font-bold text-[#0F172A] mb-2">
            GadgetWin Operations
          </h1>
          <p className="text-sm text-[#64748B] mb-6">
            Masuk dengan akun Google admin untuk mengakses stok HP, Buku Kas, dan
            Auto-Post Studio.
          </p>
          <motion.button
            whileTap={{ scale: 0.96 }}
            onClick={signInGoogle}
            className="w-full py-3 px-4 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            Masuk dengan Google
          </motion.button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col lg:flex-row">
      {/* Top Progress Bar saat berpindah halaman */}
      {pendingPath && pendingPath !== pathname && (
        <div className="fixed top-0 inset-x-0 z-50 h-0.5 bg-[#FEE4E2] overflow-hidden">
          <motion.div
            className="h-full bg-[#D92D20] w-1/2"
            initial={{ x: "-100%" }}
            animate={{ x: "200%" }}
            transition={{ repeat: Infinity, duration: 0.9, ease: "easeInOut" }}
          />
        </div>
      )}

      {/* Desktop Sidebar (240px) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[240px] lg:fixed lg:inset-y-0 bg-white border-r border-[#E2E8F0] z-30">
        <div className="p-5 border-b border-[#F1F5F9]">
          <Link href="/" prefetch={true} onClick={() => handleNavClick("/")} className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#D92D20] text-white font-heading font-extrabold text-lg flex items-center justify-center shadow-sm">
              GW
            </div>
            <div>
              <div className="font-heading font-bold text-base text-[#0F172A] leading-tight">
                GadgetWin
              </div>
              <div className="text-xs text-[#64748B]">Batu • Malang</div>
            </div>
          </Link>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={true}
                onClick={() => handleNavClick(item.href)}
                className={`relative flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? "text-[#D92D20] font-semibold"
                    : "text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="sidebar-pill"
                    className="absolute inset-0 rounded-xl bg-[#FEF3F2]"
                    transition={pillSpring}
                  />
                )}
                <span className="relative z-10 flex items-center gap-3">
                  <Icon
                    className={`w-[18px] h-[18px] ${
                      active ? "text-[#D92D20]" : "text-[#64748B]"
                    }`}
                  />
                  {item.label}
                </span>
                {item.href === "/stok" && (
                  <span
                    className={`relative z-10 text-xs font-semibold px-2 py-0.5 rounded-full tabular-nums ${
                      active
                        ? "bg-[#D92D20] text-white"
                        : "bg-[#F1F5F9] text-[#475569]"
                    }`}
                  >
                    {readyCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#F1F5F9]">
          <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3 text-xs space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[#0F172A] flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#10B981]" />
                {isDemoMode ? "Mode Demo Lokal" : "Cloud Terhubung"}
              </span>
            </div>
            <div className="text-[#64748B]">WA: {settings.whatsapp}</div>
            {user && (
              <motion.button
                whileTap={{ scale: 0.96 }}
                onClick={signOut}
                className="mt-1 w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F1F5F9] text-[#475569] font-medium transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Keluar
              </motion.button>
            )}
          </div>
        </div>
      </aside>

      {/* Mobile & Tablet Top Header (glassmorphism) */}
      <header className="lg:hidden sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-[#E2E8F0]/80 px-4 h-14 flex items-center justify-between pt-[env(safe-area-inset-top)]">
        <Link href="/" prefetch={true} onClick={() => handleNavClick("/")} className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#D92D20] text-white font-heading font-extrabold text-sm flex items-center justify-center">
            GW
          </div>
          <span className="font-heading font-bold text-base text-[#0F172A]">
            GadgetWin
          </span>
        </Link>
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#F1F5F9]/80 text-[#475569]">
            {isDemoMode ? "Mode Demo" : "Online"}
          </span>
          {user && (
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={signOut}
              title="Keluar"
              className="p-1.5 rounded-lg border border-[#E2E8F0] text-[#64748B] bg-white/60"
            >
              <LogOut className="w-4 h-4" />
            </motion.button>
          )}
        </div>
      </header>

      {/* Main Content dengan transisi halaman ringan & cepat */}
      <main className="flex-1 lg:pl-[240px] pb-24 lg:pb-8">
        <motion.div
          key={pathname}
          initial={{ opacity: 0.75, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.14, ease: [0.2, 0, 0, 1] }}
          className="max-w-[1280px] mx-auto px-4 sm:px-6 py-5 sm:py-6"
        >
          {children}
        </motion.div>
      </main>

      {/* Mobile & Tablet Sticky Bottom Navigation (glassmorphism, 4 Tab) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/80 backdrop-blur-md border-t border-[#E2E8F0]/80 px-2 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] grid grid-cols-4 gap-1 shadow-[0_-4px_16px_rgba(15,23,42,0.06)]">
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
                active ? "text-[#D92D20] font-semibold" : "text-[#64748B]"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="bottom-nav-pill"
                  className="absolute inset-x-2 inset-y-0 rounded-xl bg-[#FEF3F2]"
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
