"use client";

import { useEffect } from "react";

export function usePolling(callback: () => void, intervalMs: number) {
  useEffect(() => {
    const interval = window.setInterval(callback, intervalMs);
    return () => window.clearInterval(interval);
  }, [callback, intervalMs]);
}

