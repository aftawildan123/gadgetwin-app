"use client";

import React from "react";
import { motion } from "framer-motion";

export interface SegOption<T extends string> {
  id: T;
  label: React.ReactNode;
}

interface SegmentedProps<T extends string> {
  options: ReadonlyArray<SegOption<T>>;
  value: T;
  onChange: (v: T) => void;
  /** layoutId unik per instance agar pill bisa meluncur */
  layoutId: string;
  className?: string;
  buttonClassName?: string;
  pillClassName?: string;
  activeTextClassName?: string;
  inactiveTextClassName?: string;
  fullWidth?: boolean;
}

const spring = { type: "spring", stiffness: 520, damping: 40, mass: 0.8 } as const;

/** Toggle/tab dengan sliding pill indicator (framer-motion layoutId). */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  layoutId,
  className = "bg-[var(--bg-subtle)] p-1 rounded-xl border border-[var(--border-subtle)]",
  buttonClassName = "px-3 py-1.5 rounded-lg text-xs font-semibold",
  pillClassName = "bg-[var(--bg-card)] shadow-sm rounded-lg",
  activeTextClassName = "text-[var(--text-primary)]",
  inactiveTextClassName = "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
  fullWidth = false,
}: SegmentedProps<T>) {
  return (
    <div role="tablist" className={`relative flex items-center ${className}`}>
      {options.map((opt) => {
        const active = opt.id === value;
        return (
          <motion.button
            key={opt.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.id)}
            whileTap={{ scale: 0.96 }}
            className={`relative whitespace-nowrap cursor-pointer transition-colors duration-150 ${
              fullWidth ? "flex-1" : ""
            } ${buttonClassName} ${active ? activeTextClassName : inactiveTextClassName}`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                className={`absolute inset-0 ${pillClassName}`}
                transition={spring}
              />
            )}
            <span className="relative z-10 flex items-center justify-center gap-1.5">
              {opt.label}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}
