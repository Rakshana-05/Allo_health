"use client";

import { useEffect, useMemo, useState } from "react";

export function useCountdown(targetIso: string) {
  const targetMs = useMemo(() => new Date(targetIso).getTime(), [targetIso]);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const interval = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  const remainingMs = Math.max(0, targetMs - nowMs);
  const totalSeconds = Math.ceil(remainingMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return {
    remainingMs,
    isExpired: remainingMs <= 0,
    label: `${minutes}:${seconds.toString().padStart(2, "0")}`
  };
}

