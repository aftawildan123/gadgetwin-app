"use client";

/** Getar singkat (aman di browser yang tidak mendukung Vibration API). */
export function haptic(ms = 12) {
  try {
    if (typeof navigator !== "undefined") navigator.vibrate?.(ms);
  } catch {
    /* abaikan */
  }
}

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
}

/** Confetti singkat (~1,2 detik) warna GadgetWin saat unit SOLD dengan laba positif. */
export async function fireSaleConfetti() {
  if (typeof window === "undefined" || prefersReducedMotion()) return;
  const confetti = (await import("canvas-confetti")).default;
  const colors = ["#D92D20", "#F5C542", "#10B981"];
  const end = Date.now() + 1200;

  confetti({
    particleCount: 70,
    spread: 75,
    startVelocity: 38,
    origin: { y: 0.65 },
    colors,
    zIndex: 9999,
    disableForReducedMotion: true,
  });

  const frame = () => {
    confetti({
      particleCount: 3,
      angle: 60,
      spread: 55,
      origin: { x: 0, y: 0.7 },
      colors,
      zIndex: 9999,
      disableForReducedMotion: true,
    });
    confetti({
      particleCount: 3,
      angle: 120,
      spread: 55,
      origin: { x: 1, y: 0.7 },
      colors,
      zIndex: 9999,
      disableForReducedMotion: true,
    });
    if (Date.now() < end) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
