import { PdgSyntaxError } from "./parser.ts";
import { type BuildOptions, buildFromText, runWith } from "./pipeline.ts";
import { type ColorScheme, isDark, pageScheme, SCHEME_ATTRS, type SchemeOptions, themeFor } from "./scheme.ts";
import { writeSvg } from "./svg.ts";
import { defaultMeasurer, fixedMeasurer, type Measurer } from "./text.ts";
import { listThemes } from "./theme.ts";

export interface RenderOptions extends BuildOptions, SchemeOptions {
  t?: number;
}

export interface RunOptions {
  selector?: string;
  nodes?: Iterable<Element>;
}

export interface InitOptions extends RenderOptions {
  startOnLoad?: boolean;
}

const SELECTOR = "pre.pdg, code.language-pdg, div.pdg";
let defaults: InitOptions = {};
let measurer: Measurer | undefined;

export const initialize = (opts: InitOptions = {}): void => {
  defaults = { ...defaults, ...opts };
  if (watching) refresh();
};

export function render(source: string, opts: RenderOptions = {}): string {
  const o = { ...defaults, ...opts };
  measurer ??= defaultMeasurer();
  return runWith(o.measurer ?? measurer, () => writeSvg(buildFromText(source, { ...o, theme: themeFor(o) }), o.t));
}

const errorBox = (msg: string): HTMLElement => {
  const pre = document.createElement("pre");
  pre.className = "pdg-error";
  pre.style.cssText = "color:#b91c1c;white-space:pre-wrap";
  pre.textContent = msg;
  return pre;
};

// Diagrams drawn by run(), redrawn when the colour scheme changes.
const live = new Map<HTMLElement, { source: string; opts: RenderOptions }>();
let shownDark: boolean | undefined;
let watching = false;

const draw = (holder: HTMLElement, source: string, opts: RenderOptions): void => {
  try {
    holder.innerHTML = render(source, opts);
  } catch (e) {
    holder.replaceChildren(errorBox(e instanceof Error ? e.message : String(e)));
  }
};

/** Redraw the diagrams that have a `darkTheme` if the scheme changed since they were drawn. */
const refresh = (): void => {
  const dark = isDark(defaults);
  if (dark === shownDark) return;
  shownDark = dark;
  for (const [holder, { source, opts }] of live) {
    if (!holder.isConnected) live.delete(holder);
    else if ({ ...defaults, ...opts }.darkTheme) draw(holder, source, opts);
  }
};

const watch = (): void => {
  if (watching) return;
  watching = true;
  if (typeof matchMedia === "function") matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", refresh);
  if (typeof MutationObserver === "undefined") return;
  const mo = new MutationObserver(refresh);
  for (const el of [document.documentElement, document.body]) {
    if (el) mo.observe(el, { attributes: true, attributeFilter: ["class", ...SCHEME_ATTRS] });
  }
};

/** Switch the diagrams to `light`, `dark`, or back to following the page (`auto`). */
export function setColorScheme(scheme: ColorScheme): void {
  defaults = { ...defaults, colorScheme: scheme };
  refresh();
}

export function run(opts: RunOptions = {}): void {
  const nodes = opts.nodes ?? document.querySelectorAll(opts.selector ?? SELECTOR);
  for (const el of nodes) {
    const target = el.parentElement?.tagName === "PRE" && el.tagName === "CODE" ? el.parentElement : el;
    const source = el.textContent ?? "";
    // data-theme / data-dark-theme on the element override the defaults for that diagram
    const data = (el as HTMLElement).dataset ?? {};
    const own: RenderOptions = {};
    if (data.theme) own.theme = own.darkTheme = data.theme;
    if (data.darkTheme) own.darkTheme = data.darkTheme;
    const holder = document.createElement("div");
    holder.className = "pdg-rendered";
    draw(holder, source, own);
    target.replaceWith(holder);
    live.set(holder, { source, opts: own });
  }
  shownDark = isDark(defaults);
  watch();
}

export type { ColorScheme, Measurer };
export { fixedMeasurer, listThemes, PdgSyntaxError, pageScheme };

if (typeof document !== "undefined" && typeof window !== "undefined") {
  const start = (): void => {
    if (defaults.startOnLoad !== false) run();
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else setTimeout(start);
}
