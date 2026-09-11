import { create } from "zustand";

const FONT_KEY = "app-font-scale";
const CUSTOM_KEY = "app-show-custom-mode";
const THEME_KEY = "app-theme";

export const FONT_SCALES = [0.9, 1.0, 1.12, 1.25] as const;

export type Theme = "light" | "dark";

function getFont(): number {
  const v = parseFloat(localStorage.getItem(FONT_KEY) ?? "1");
  return (FONT_SCALES as readonly number[]).includes(v) ? v : 1;
}

function getCustom(): boolean {
  return localStorage.getItem(CUSTOM_KEY) === "1";
}

function getTheme(): Theme {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === "dark" || saved === "light") return saved; // explicit user choice wins
  // No explicit choice yet: dark by default on desktop, light on mobile.
  const isDesktop = typeof window !== "undefined" && window.matchMedia("(min-width: 900px)").matches;
  return isDesktop ? "dark" : "light";
}

export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  if (theme === "dark") root.classList.add("dark");
  else root.classList.remove("dark");
}

// Apply the saved (or default light) theme as early as possible.
applyTheme(getTheme());

interface PrefsState {
  fontScale: number;
  showCustomMode: boolean;
  theme: Theme;
  setFontScale: (s: number) => void;
  setShowCustomMode: (v: boolean) => void;
  setTheme: (t: Theme) => void;
}

export const usePrefsStore = create<PrefsState>((set) => ({
  fontScale: getFont(),
  showCustomMode: getCustom(),
  theme: getTheme(),
  setFontScale: (s) => {
    localStorage.setItem(FONT_KEY, String(s));
    set({ fontScale: s });
  },
  setShowCustomMode: (v) => {
    localStorage.setItem(CUSTOM_KEY, v ? "1" : "0");
    set({ showCustomMode: v });
  },
  setTheme: (t) => {
    localStorage.setItem(THEME_KEY, t);
    applyTheme(t);
    set({ theme: t });
  },
}));
