"use client";

import React, { useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowDown, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { haptic } from "@/lib/feedback";

interface PullToRefreshProps {
  onRefresh: () => Promise<void>;
  children: React.ReactNode;
}

const THRESHOLD = 72;
const DAMPING = 0.45;
const MAX_PULL = 112;

function hasOpenOverlay(): boolean {
  if (typeof document === "undefined") return false;
  return Boolean(
    document.querySelector('[role="dialog"], [aria-modal="true"]')
  );
}

function isTouchDevice(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768;
}

export function PullToRefresh({ onRefresh, children }: PullToRefreshProps) {
  const reduce = useReducedMotion();
  const [pullDist, setPullDist] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const startYRef = useRef<number | null>(null);
  const armedRef = useRef(false);
  const activeRef = useRef(false);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (refreshing || !isTouchDevice() || hasOpenOverlay()) return;
    if (window.scrollY > 0) return;
    if (e.touches.length !== 1) return;
    startYRef.current = e.touches[0].clientY;
    armedRef.current = false;
    activeRef.current = false;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (refreshing || startYRef.current === null) return;
    if (window.scrollY > 0 || hasOpenOverlay()) {
      startYRef.current = null;
      setPullDist(0);
      return;
    }

    const deltaY = e.touches[0].clientY - startYRef.current;
    if (deltaY <= 0) {
      if (activeRef.current) setPullDist(0);
      return;
    }

    activeRef.current = true;
    const damped = Math.min(MAX_PULL, deltaY * DAMPING);
    setPullDist(damped);

    if (damped >= THRESHOLD && !armedRef.current) {
      armedRef.current = true;
      haptic(12);
    } else if (damped < THRESHOLD && armedRef.current) {
      armedRef.current = false;
    }
  };

  const handleTouchEnd = async () => {
    if (startYRef.current === null) return;
    const shouldRefresh = armedRef.current && !refreshing;
    startYRef.current = null;
    armedRef.current = false;
    activeRef.current = false;

    if (!shouldRefresh) {
      setPullDist(0);
      return;
    }

    setRefreshing(true);
    setPullDist(56);

    const startTime = Date.now();
    try {
      await onRefresh();
      const elapsed = Date.now() - startTime;
      if (elapsed < 500) {
        await new Promise((r) => setTimeout(r, 500 - elapsed));
      }
      toast.success("Data sudah terbaru");
    } catch (err) {
      toast.error("Gagal menyegarkan data", {
        description:
          err instanceof Error ? err.message : "Periksa koneksi internet Anda.",
      });
    } finally {
      setRefreshing(false);
      setPullDist(0);
    }
  };

  const progress = Math.min(1, pullDist / THRESHOLD);
  const rotation = Math.round(progress * 180);
  const visible = pullDist > 2 || refreshing;

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      className="relative"
    >
      {/* Indikator Melingkar Pull-to-Refresh */}
      <div
        aria-hidden={!visible}
        className="pointer-events-none flex items-center justify-center overflow-hidden"
        style={{
          height: visible ? `${Math.max(pullDist, refreshing ? 56 : 0)}px` : "0px",
          transition: activeRef.current || reduce ? "none" : "height 220ms cubic-bezier(0.2, 0, 0, 1)",
        }}
      >
        <motion.div
          animate={{
            scale: refreshing ? 1 : 0.75 + progress * 0.25,
            opacity: visible ? 1 : 0,
          }}
          transition={{ duration: reduce ? 0 : 0.15 }}
          className="w-10 h-10 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-[0_6px_18px_rgba(0,0,0,0.18)] flex items-center justify-center"
        >
          {refreshing ? (
            <Loader2 className="w-5 h-5 text-[var(--accent-primary)] animate-spin" />
          ) : (
            <ArrowDown
              className={`w-5 h-5 transition-colors ${
                progress >= 1
                  ? "text-[var(--accent-primary)]"
                  : "text-[var(--text-secondary)]"
              }`}
              style={{
                transform: `rotate(${rotation}deg)`,
              }}
            />
          )}
        </motion.div>
      </div>

      {children}
    </div>
  );
}
