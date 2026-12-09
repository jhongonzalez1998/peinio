"use client";

import React, { createContext, useContext, useEffect, useSyncExternalStore } from "react";

export type ThemeMode = "light" | "dark";

const THEME_KEY = "peinio_theme_v1";
let currentTheme: ThemeMode | null = null;
const themeListeners = new Set<() => void>();

function applyThemeToDom(mode: ThemeMode) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (mode === "dark") {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
  }
  root.setAttribute("data-theme", mode);
  root.style.colorScheme = mode;
}

function subscribeTheme(listener: () => void) {
  themeListeners.add(listener);
  return () => {
    themeListeners.delete(listener);
  };
}

function getClientTheme(): ThemeMode {
  if (currentTheme !== null) return currentTheme;
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") {
      currentTheme = saved;
      return currentTheme;
    }
  } catch {
    // ignore storage errors
  }
  currentTheme = "dark";
  return currentTheme;
}

function getServerTheme(): ThemeMode {
  return "dark";
}

interface ThemeContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  setTheme: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const theme = useSyncExternalStore(
    subscribeTheme,
    getClientTheme,
    getServerTheme
  );

  useEffect(() => {
    applyThemeToDom(theme);
  }, [theme]);

  const setTheme = (mode: ThemeMode) => {
    currentTheme = mode;
    applyThemeToDom(mode);
    try {
      window.localStorage.setItem(THEME_KEY, mode);
    } catch {
      // ignore
    }
    themeListeners.forEach((fn) => fn());
  };

  const toggleTheme = () => {
    const isCurrentlyDark =
      typeof document !== "undefined"
        ? document.documentElement.classList.contains("dark")
        : getClientTheme() === "dark";
    setTheme(isCurrentlyDark ? "light" : "dark");
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used inside ThemeProvider");
  }
  return ctx;
}
