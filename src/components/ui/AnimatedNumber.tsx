"use client";

import React, { useEffect, useRef } from "react";
import { animate, useReducedMotion } from "framer-motion";
import { formatRupiah } from "@/lib/formatters";

interface AnimatedNumberProps {
  value: number;
  format?: (v: number) => string;
  duration?: number;
  className?: string;
}

/** Angka berjalan (count-up) singkat dengan tabular-nums. */
export function AnimatedNumber({
  value,
  format = formatRupiah,
  duration = 0.5,
  className = "",
}: AnimatedNumberProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const current = useRef(0);
  const reduce = useReducedMotion();
  const formatRef = useRef(format);
  formatRef.current = format;

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (reduce) {
      node.textContent = formatRef.current(value);
      current.current = value;
      return;
    }
    const controls = animate(current.current, value, {
      duration,
      ease: [0.2, 0, 0, 1],
      onUpdate: (v) => {
        current.current = v;
        node.textContent = formatRef.current(v);
      },
    });
    return () => controls.stop();
  }, [value, duration, reduce]);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {format(0)}
    </span>
  );
}
