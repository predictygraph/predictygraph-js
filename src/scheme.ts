/** `auto` follows the page (its dark/light class or attribute, else the system setting). */
export type ColorScheme = "auto" | "light" | "dark";

export interface SchemeOptions {
  theme?: string;
  darkTheme?: string;
  colorScheme?: ColorScheme;
}

/** Attributes that sites and site generators put on `<html>` or `<body>` for their mode switch. */
export const SCHEME_ATTRS: readonly string[] = ["data-theme", "data-color-scheme", "data-bs-theme", "data-mode", "data-md-color-scheme"];
const DARK = new Set(["dark", "slate"]);
const LIGHT = new Set(["light", "default"]);

const marked = (el: Element | null | undefined): "light" | "dark" | undefined => {
  if (!el) return undefined;
  if (el.classList?.contains("dark")) return "dark";
  if (el.classList?.contains("light")) return "light";
  for (const a of SCHEME_ATTRS) {
    const v = el.getAttribute(a)?.toLowerCase();
    if (v && DARK.has(v)) return "dark";
    if (v && LIGHT.has(v)) return "light";
  }
  return undefined;
};

/** The page's scheme: a mark on `<html>` or `<body>` wins over `prefers-color-scheme`. */
export function pageScheme(): "light" | "dark" {
  if (typeof document === "undefined") return "light";
  const mark = marked(document.documentElement) ?? marked(document.body);
  if (mark) return mark;
  return typeof matchMedia === "function" && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export const isDark = (o: SchemeOptions): boolean => o.colorScheme === "dark" || (o.colorScheme !== "light" && pageScheme() === "dark");

/** The theme to draw with: `darkTheme` in dark mode when one is set, else `theme`. */
export const themeFor = (o: SchemeOptions): string | undefined => (o.darkTheme && isDark(o) ? o.darkTheme : o.theme);
