"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import { getUiCopy } from "./i18n";
import type { Locale } from "./types";

const LOCALE_KEY = "wishbooth:locale";
const listeners = new Set<() => void>();

function readStoredLocale(): Locale | null {
  try {
    const saved = window.localStorage.getItem(LOCALE_KEY);
    if (saved === "en" || saved === "my") return saved;
  } catch {
    // Storage can be unavailable in private browsing; fall back to navigator.
  }
  return null;
}

function clientSnapshot(): Locale {
  return (
    readStoredLocale() ??
    (navigator.language.toLowerCase().startsWith("my") ? "my" : "en")
  );
}

function serverSnapshot(): Locale {
  return "en";
}

function subscribe(callback: () => void): () => void {
  listeners.add(callback);
  const onStorage = () => callback();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

/** Studio UI locale, persisted in localStorage and defaulting to browser language. */
export function useUiLocale() {
  const locale = useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot);

  // Keep <html lang> truthful for screen readers; the server render stays "en".
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    try {
      window.localStorage.setItem(LOCALE_KEY, next);
    } catch {
      // Ignore storage failures; the in-memory locale still updates.
    }
    for (const listener of listeners) listener();
  }, []);

  return { locale, setLocale, t: getUiCopy(locale) };
}
