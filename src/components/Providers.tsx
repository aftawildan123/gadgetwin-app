"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { MotionConfig } from "framer-motion";
import { Toaster } from "sonner";

export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

interface ThemeContextValue {
  theme: ThemePreference;
  resolvedTheme: ResolvedTheme;
  setTheme: (next: ThemePreference) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "system",
  resolvedTheme: "light",
  setTheme: () => {},
  toggleTheme: () => {},
});

const STORAGE_KEY = "gw_theme";

function applyThemeToDOM(resolved: ResolvedTheme) {
  const root = document.documentElement;
  root.setAttribute("data-theme", resolved);
  if (resolved === "dark") {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
  }

  let meta = document.querySelector('meta[name="theme-color"]') as HTMLMetaElement | null;
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "theme-color";
    document.head.appendChild(meta);
  }
  meta.content = resolved === "dark" ? "#111312" : "#F6F4F5";
}

export function useTheme() {
  return useContext(ThemeContext);
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [isDesktop, setIsDesktop] = useState(false);
  const [theme, setThemeState] = useState<ThemePreference>("system");
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>("light");

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // Baca preferensi tema dari localStorage & sinkronkan dengan prefers-color-scheme
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");

    const readPref = (): ThemePreference => {
      try {
        const s = localStorage.getItem(STORAGE_KEY);
        if (s === "light" || s === "dark" || s === "system") return s;
      } catch {
        /* abaikan */
      }
      return "system";
    };

    const initial = readPref();
    setThemeState(initial);
    const initialResolved: ResolvedTheme =
      initial === "system" ? (mq.matches ? "dark" : "light") : initial;
    setResolvedTheme(initialResolved);
    applyThemeToDOM(initialResolved);

    const onSystemChange = (e: MediaQueryListEvent) => {
      const currentPref = readPref();
      if (currentPref === "system") {
        const next: ResolvedTheme = e.matches ? "dark" : "light";
        setResolvedTheme(next);
        applyThemeToDOM(next);
      }
    };

    mq.addEventListener("change", onSystemChange);
    return () => mq.removeEventListener("change", onSystemChange);
  }, []);

  const setTheme = (next: ThemePreference) => {
    setThemeState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* abaikan */
    }
    const isDark =
      next === "dark" ||
      (next === "system" &&
        window.matchMedia("(prefers-color-scheme: dark)").matches);
    const resolved: ResolvedTheme = isDark ? "dark" : "light";
    setResolvedTheme(resolved);
    applyThemeToDOM(resolved);
  };

  const toggleTheme = () => {
    setTheme(resolvedTheme === "dark" ? "light" : "dark");
  };

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme, toggleTheme }}>
      <MotionConfig reducedMotion="user">
        {children}
        <Toaster
          theme={resolvedTheme}
          position={isDesktop ? "bottom-right" : "top-center"}
          richColors
          closeButton
          offset={isDesktop ? 24 : 16}
          toastOptions={{
            style: {
              borderRadius: "14px",
              fontFamily: "var(--font-body)",
              fontSize: "13px",
            },
          }}
        />
      </MotionConfig>
    </ThemeContext.Provider>
  );
}
