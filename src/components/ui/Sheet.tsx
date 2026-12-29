"use client";

import React, { useState } from "react";
import {
  AnimatePresence,
  motion,
  useDragControls,
  type PanInfo,
} from "framer-motion";

interface SheetProps {
  open: boolean;
  /** Diminta menutup (backdrop, swipe down, Esc) */
  onClose: () => void;
  /** Dipanggil setelah animasi keluar selesai */
  onExited?: () => void;
  children: React.ReactNode;
  maxWidthClassName?: string;
}

function isMobileViewport() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(max-width: 639px)").matches
  );
}

/**
 * Modal responsif: dialog di tengah (desktop/tablet) dan bottom sheet dengan
 * handle + swipe down untuk menutup (mobile).
 */
export function Sheet({
  open,
  onClose,
  onExited,
  children,
  maxWidthClassName = "sm:max-w-lg",
}: SheetProps) {
  const [isMobile] = useState(isMobileViewport);
  const dragControls = useDragControls();

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  const handleDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 110 || info.velocity.y > 500) onClose();
  };

  return (
    <AnimatePresence onExitComplete={onExited}>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4">
          <motion.div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            className={`relative w-full ${maxWidthClassName} bg-[var(--bg-card)] text-[var(--text-primary)] rounded-t-3xl sm:rounded-[var(--radius-card)] border border-[var(--border-subtle)] shadow-[0_14px_32px_-8px_rgba(0,0,0,0.35)] max-h-[92vh] overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)]`}
            initial={isMobile ? { y: "100%" } : { opacity: 0, scale: 0.96, y: 8 }}
            animate={isMobile ? { y: 0 } : { opacity: 1, scale: 1, y: 0 }}
            exit={isMobile ? { y: "100%" } : { opacity: 0, scale: 0.97, y: 6 }}
            transition={
              isMobile
                ? { type: "spring", damping: 34, stiffness: 380 }
                : { duration: 0.2, ease: [0.2, 0, 0, 1] }
            }
            drag={isMobile ? "y" : false}
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.7 }}
            onDragEnd={handleDragEnd}
          >
            {isMobile && (
              <div
                className="sticky top-0 z-10 bg-[var(--bg-card)] pt-2.5 pb-1.5 flex justify-center cursor-grab active:cursor-grabbing touch-none"
                onPointerDown={(e) => dragControls.start(e)}
              >
                <span className="w-10 h-1.5 rounded-full bg-[var(--border-strong)]" />
              </div>
            )}
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
