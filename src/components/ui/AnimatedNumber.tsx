"use client";

import React, { useEffect, useRef, useState } from "react";
import { useInView } from "framer-motion";
import { formatRupiah } from "@/lib/formatters";

interface AnimatedNumberProps {
  value: number;
  format?: (v: number) => string;
  duration?: number;
  className?: string;
}

/**
 * Angka berjalan (count-up) dari 0 menggunakan requestAnimationFrame
 * ketika elemen masuk ke dalam viewport, dengan kurva easeOutCubic yang
 * halus dan konsisten (tidak tertimpa React re-render).
 */
export function AnimatedNumber({
  value,
  format = formatRupiah,
  duration = 1.0,
  className = "",
}: AnimatedNumberProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: "some" });
  const currentRef = useRef(0);
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    if (!inView) return;

    const from = currentRef.current;
    const to = value;

    if (from === to) {
      setDisplayValue(to);
      return;
    }

    const durationMs = Math.max(350, duration * 1000);
    let rafId = 0;
    let startTime: number | null = null;

    const tick = (now: number) => {
      if (startTime === null) startTime = now;
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      // easeOutCubic: terlihat jelas menghitung dari 0 lalu melambat halus di akhir
      const eased = 1 - Math.pow(1 - progress, 3);
      const nextVal = from + (to - from) * eased;

      currentRef.current = nextVal;
      setDisplayValue(nextVal);

      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        currentRef.current = to;
        setDisplayValue(to);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, duration, inView]);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {format(displayValue)}
    </span>
  );
}
