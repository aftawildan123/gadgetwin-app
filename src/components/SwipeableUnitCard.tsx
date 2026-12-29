"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  motion,
  animate,
  useMotionValue,
  useReducedMotion,
  type PanInfo,
} from "framer-motion";
import { Camera, CheckCircle2, Copy } from "lucide-react";
import { PhoneUnit } from "@/types";
import { haptic } from "@/lib/feedback";

const SWIPE_HINT_KEY = "gw_swipe_hint_seen";
const ACTION_OFFSET = 96;
const TRIGGER_THRESHOLD = 110;

interface SwipeableUnitCardProps {
  unit: PhoneUnit;
  /** True hanya pada kartu READY pertama untuk animasi peek sekali saja */
  showPeekHint?: boolean;
  isOpen: boolean;
  onOpenChange: (openCode: string | null) => void;
  onUploadIG?: (unit: PhoneUnit) => void;
  onMarkSold?: (unit: PhoneUnit) => void;
  onCopySoldOut?: (unit: PhoneUnit) => void;
  children: React.ReactNode;
}

export function SwipeableUnitCard({
  unit,
  showPeekHint = false,
  isOpen,
  onOpenChange,
  onUploadIG,
  onMarkSold,
  onCopySoldOut,
  children,
}: SwipeableUnitCardProps) {
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const [canSwipe, setCanSwipe] = useState(false);
  const crossedRef = useRef(false);

  const isReady = unit.status === "READY";
  const isSold = unit.status === "SOLD";
  const isLost = unit.status === "LOST";

  // Aktif hanya pada mobile / perangkat sentuh (< md atau pointer: coarse)
  useEffect(() => {
    const check = () => {
      const coarse = window.matchMedia("(pointer: coarse)").matches;
      const small = window.innerWidth < 768;
      setCanSwipe(coarse || small);
    };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  // Jika kartu lain dibuka atau daftar di-scroll, tutup kartu ini
  useEffect(() => {
    if (!isOpen && x.get() !== 0) {
      animate(x, 0, { duration: reduce ? 0 : 0.2, ease: [0.2, 0, 0, 1] });
    }
  }, [isOpen, x, reduce]);

  // Animasi peek sekali saja pada kunjungan mobile pertama di kartu READY pertama
  useEffect(() => {
    if (!canSwipe || !isReady || !showPeekHint || reduce) return;
    try {
      if (localStorage.getItem(SWIPE_HINT_KEY) === "1") return;
      localStorage.setItem(SWIPE_HINT_KEY, "1");
    } catch {
      return;
    }

    const timer = setTimeout(() => {
      animate(x, [0, 28, -28, 0], {
        duration: 0.9,
        times: [0, 0.3, 0.65, 1],
        ease: "easeInOut",
      });
    }, 600);

    return () => clearTimeout(timer);
  }, [canSwipe, isReady, showPeekHint, reduce, x]);

  // Desktop atau unit LOST: render biasa tanpa wrapper drag
  if (!canSwipe || isLost) {
    return <>{children}</>;
  }

  const allowRight = isReady || isSold; // Geser kanan: Upload IG (READY) atau Salin SOLD OUT (SOLD)
  const allowLeft = isReady; // Geser kiri: Tandai Terjual (READY)

  const handleDragStart = () => {
    crossedRef.current = false;
  };

  const handleDrag = (_: unknown, info: PanInfo) => {
    const dx = info.offset.x;
    const pastRight = allowRight && dx >= TRIGGER_THRESHOLD;
    const pastLeft = allowLeft && dx <= -TRIGGER_THRESHOLD;

    if ((pastRight || pastLeft) && !crossedRef.current) {
      crossedRef.current = true;
      haptic(15);
    } else if (!pastRight && !pastLeft && crossedRef.current) {
      crossedRef.current = false;
    }
  };

  const snapTo = (target: number) => {
    animate(x, target, {
      duration: reduce ? 0 : 0.22,
      ease: [0.2, 0, 0, 1],
    });
  };

  const handleDragEnd = (_: unknown, info: PanInfo) => {
    const dx = info.offset.x;

    // Trigger penuh jika melewati threshold
    if (allowRight && dx >= TRIGGER_THRESHOLD) {
      snapTo(0);
      onOpenChange(null);
      if (isReady) onUploadIG?.(unit);
      else if (isSold) onCopySoldOut?.(unit);
      return;
    }

    if (allowLeft && dx <= -TRIGGER_THRESHOLD) {
      snapTo(0);
      onOpenChange(null);
      onMarkSold?.(unit);
      return;
    }

    // Snap terbuka di panel aksi jika digeser cukup jauh (> 48px)
    if (allowRight && dx > 48) {
      onOpenChange(unit.unit_code);
      snapTo(ACTION_OFFSET);
      return;
    }

    if (allowLeft && dx < -48) {
      onOpenChange(unit.unit_code);
      snapTo(-ACTION_OFFSET);
      return;
    }

    onOpenChange(null);
    snapTo(0);
  };

  const closeAndRun = (fn?: () => void) => {
    snapTo(0);
    onOpenChange(null);
    fn?.();
  };

  return (
    <div className="relative overflow-hidden rounded-2xl">
      {/* Background Action Kiri (tampil saat geser ke kanan: dx > 0) */}
      {allowRight && (
        <button
          type="button"
          onClick={() =>
            closeAndRun(() => {
              if (isReady) onUploadIG?.(unit);
              else if (isSold) onCopySoldOut?.(unit);
            })
          }
          className={`absolute inset-y-0 left-0 w-[124px] flex flex-col items-center justify-center gap-1 text-white text-[11px] font-bold px-2 ${
            isReady
              ? "bg-gradient-to-br from-[#D92D20] via-[#E1306C] to-[#C13584]"
              : "bg-[#0F172A]"
          }`}
        >
          {isReady ? (
            <>
              <Camera className="w-5 h-5" />
              <span>Upload IG</span>
            </>
          ) : (
            <>
              <Copy className="w-5 h-5" />
              <span>Sold Out</span>
            </>
          )}
        </button>
      )}

      {/* Background Action Kanan (tampil saat geser ke kiri: dx < 0) */}
      {allowLeft && (
        <button
          type="button"
          onClick={() => closeAndRun(() => onMarkSold?.(unit))}
          className="absolute inset-y-0 right-0 w-[124px] bg-[#059669] flex flex-col items-center justify-center gap-1 text-white text-[11px] font-bold px-2"
        >
          <CheckCircle2 className="w-5 h-5" />
          <span>Terjual</span>
        </button>
      )}

      {/* Kartu Foreground yang bisa di-swipe */}
      <motion.div
        style={{ x }}
        drag="x"
        dragDirectionLock
        dragConstraints={{
          left: allowLeft ? -145 : 0,
          right: allowRight ? 145 : 0,
        }}
        dragElastic={0.18}
        dragMomentum={false}
        onDragStart={handleDragStart}
        onDrag={handleDrag}
        onDragEnd={handleDragEnd}
        className="relative z-10 touch-pan-y bg-[var(--bg-card)] rounded-[var(--radius-card)]"
      >
        {children}
      </motion.div>
    </div>
  );
}
