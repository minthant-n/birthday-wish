"use client";

import { useCallback, useEffect, useRef } from "react";

/** Timeouts owned by the booth; cleared on reset and unmount. */
export function useTimers() {
  const ids = useRef<number[]>([]);

  const clear = useCallback(() => {
    ids.current.forEach((id) => window.clearTimeout(id));
    ids.current = [];
  }, []);

  const set = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      ids.current = ids.current.filter((item) => item !== id);
      fn();
    }, ms);
    ids.current.push(id);
  }, []);

  useEffect(() => clear, [clear]);

  return { set, clear };
}
