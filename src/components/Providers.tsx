"use client";

import React, { useEffect, useState } from "react";
import { MotionConfig } from "framer-motion";
import { Toaster } from "sonner";

export function Providers({ children }: { children: React.ReactNode }) {
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      {children}
      <Toaster
        position={isDesktop ? "bottom-right" : "top-center"}
        richColors
        closeButton
        offset={isDesktop ? 24 : 16}
        toastOptions={{
          style: {
            borderRadius: "14px",
            fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif",
            fontSize: "13px",
          },
        }}
      />
    </MotionConfig>
  );
}
