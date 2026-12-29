"use client";

import React from "react";

interface PulseDotProps {
  color?: "emerald" | "red" | "amber";
  size?: "xs" | "sm" | "md";
  className?: string;
  title?: string;
}

const COLOR_MAP = {
  emerald: { ping: "bg-[#10B981]", dot: "bg-[#10B981]" },
  red: { ping: "bg-[#EF4444]", dot: "bg-[#EF4444]" },
  amber: { ping: "bg-[#F59E0B]", dot: "bg-[#F59E0B]" },
};

const SIZE_MAP = {
  xs: "h-1.5 w-1.5",
  sm: "h-2 w-2",
  md: "h-2.5 w-2.5",
};

/** Titik status live berdenyut halus (otomatis tenang bila reduced motion aktif). */
export function PulseDot({
  color = "emerald",
  size = "sm",
  className = "",
  title,
}: PulseDotProps) {
  const c = COLOR_MAP[color];
  const s = SIZE_MAP[size];

  return (
    <span
      title={title}
      aria-hidden={!title}
      className={`relative inline-flex shrink-0 ${s} ${className}`}
    >
      <span
        className={`absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping motion-reduce:animate-none ${c.ping}`}
      />
      <span className={`relative inline-flex rounded-full ${s} ${c.dot}`} />
    </span>
  );
}
