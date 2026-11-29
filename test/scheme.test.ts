import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { fixedMeasurer, initialize, pageScheme, render, run, setColorScheme } from "../src/index.ts";

// A minimal page: <html> and <body> with classes and attributes, plus matchMedia.
interface FakeEl {
  classes: Set<string>;
  attrs: Record<string, string>;
  classList: { contains(c: string): boolean };
  getAttribute(a: string): string | null;
}
const el = (): FakeEl => {
  const e: FakeEl = {
    classes: new Set(),
    attrs: {},
    classList: { contains: (c) => e.classes.has(c) },
    getAttribute: (a) => e.attrs[a] ?? null,
  };
  return e;
};
let html: FakeEl;
let body: FakeEl;
let systemDark = false;

const page = (): void => {
  html = el();
  body = el();
  systemDark = false;
  const holders: Record<string, unknown>[] = [];
  Object.assign(globalThis, {
    document: {
      documentElement: html,
      body,
      createElement: () => {
        const h: Record<string, unknown> = { className: "", innerHTML: "", isConnected: true };
        h.replaceChildren = (c: unknown) => {
          h.innerHTML = String((c as { textContent: string }).textContent);
        };
        holders.push(h);
        return h;
      },
    },
    matchMedia: (q: string) => ({ matches: q.includes("dark") && systemDark }),
  });
};
afterEach(() => {
  delete (globalThis as Record<string, unknown>).document;
  delete (globalThis as Record<string, unknown>).matchMedia;
  initialize({ theme: undefined, darkTheme: undefined, colorScheme: "auto" });
});

const SRC = 'a "A"\nb "B"\na -> b';
const opts = { measurer: fixedMeasurer };
const bg = (svg: string): string | undefined => svg.match(/<rect x="0" y="0" [^>]*fill="([^"]+)"/)?.[1];
const LIGHT = bg(render(SRC, { ...opts, theme: "github-light" }));
const DARK = bg(render(SRC, { ...opts, theme: "dracula" }));

test("the page's mark wins over the system setting", () => {
  page();
  assert.equal(pageScheme(), "light");
  systemDark = true;
  assert.equal(pageScheme(), "dark");
  html.attrs["data-theme"] = "light";
  assert.equal(pageScheme(), "light");
  html.attrs["data-theme"] = "dark";
  systemDark = false;
  assert.equal(pageScheme(), "dark");
  delete html.attrs["data-theme"];
  body.attrs["data-md-color-scheme"] = "slate";
  assert.equal(pageScheme(), "dark");
  delete body.attrs["data-md-color-scheme"];
  html.classes.add("dark");
  assert.equal(pageScheme(), "dark");
});

test("render picks darkTheme in dark mode and theme otherwise", () => {
  page();
  assert.notEqual(LIGHT, DARK);
  const o = { ...opts, theme: "github-light", darkTheme: "dracula" };
  assert.equal(bg(render(SRC, o)), LIGHT);
  html.classes.add("dark");
  assert.equal(bg(render(SRC, o)), DARK);
  assert.equal(bg(render(SRC, { ...o, colorScheme: "light" })), LIGHT);
  html.classes.delete("dark");
  assert.equal(bg(render(SRC, { ...o, colorScheme: "dark" })), DARK);
});

test("without darkTheme the scheme changes nothing", () => {
  page();
  html.classes.add("dark");
  assert.equal(bg(render(SRC, { ...opts, theme: "github-light" })), LIGHT);
});

test("setColorScheme redraws diagrams drawn by run", () => {
  page();
  initialize({ ...opts, theme: "github-light", darkTheme: "dracula" });
  let holder: { innerHTML: string } | undefined;
  const pre = {
    textContent: SRC,
    tagName: "PRE",
    parentElement: null,
    dataset: {},
    replaceWith: (h: { innerHTML: string }) => {
      holder = h;
    },
  };
  run({ nodes: [pre as unknown as Element] });
  assert.equal(bg(holder?.innerHTML ?? ""), LIGHT);
  setColorScheme("dark");
  assert.equal(bg(holder?.innerHTML ?? ""), DARK);
  setColorScheme("light");
  assert.equal(bg(holder?.innerHTML ?? ""), LIGHT);
});

test("data-theme on the element pins that diagram's theme", () => {
  page();
  initialize({ ...opts, theme: "github-light", darkTheme: "dracula" });
  let holder: { innerHTML: string } | undefined;
  const pre = {
    textContent: SRC,
    tagName: "PRE",
    parentElement: null,
    dataset: { theme: "nord" },
    replaceWith: (h: { innerHTML: string }) => {
      holder = h;
    },
  };
  run({ nodes: [pre as unknown as Element] });
  const nord = bg(render(SRC, { ...opts, theme: "nord", darkTheme: "nord" }));
  assert.equal(bg(holder?.innerHTML ?? ""), nord);
  setColorScheme("dark");
  assert.equal(bg(holder?.innerHTML ?? ""), nord);
});
