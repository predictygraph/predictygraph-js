# predictygraph-js

[![npm](https://img.shields.io/npm/v/predictygraph)](https://www.npmjs.com/package/predictygraph)
[![ci](https://github.com/predictygraph/predictygraph-js/actions/workflows/ci.yml/badge.svg)](https://github.com/predictygraph/predictygraph-js/actions/workflows/ci.yml)

![A developer adds one box and the diagram turns to spaghetti. A buff guy bursts through the wall with diagram.pdg, and the diagram comes out the same way every time.](https://predictygraph.github.io/assets/brand/comic-strip.webp)

Render [predictygraph](https://github.com/predictygraph/predictygraph) (`.pdg`) diagrams to SVG in the browser. A TypeScript port of the Python renderer with the same layout, routing and themes, and no runtime dependencies (27 kB gzipped).

Docs: [predictygraph.github.io](https://predictygraph.github.io/reference/javascript/). Diagram language: [spec](https://predictygraph.github.io/reference/spec/).

## Script tag

```html
<script src="https://cdn.jsdelivr.net/npm/predictygraph"></script>

<pre class="pdg">
graph dir=LR
pod "Pod"
sched "HAMi scheduler"
gpu "GPU"
pod -> sched -> gpu
</pre>
```

On page load every `pre.pdg`, `div.pdg` and `code.language-pdg` element is replaced with its SVG, so fenced ```` ```pdg ```` blocks from Markdown renderers work as-is. Diagrams with errors are replaced with the error message.

## ES module

```sh
npm install predictygraph
```

```js
import { render } from "predictygraph";

element.innerHTML = render(source, { theme: "hami" });
```

## Dark and light mode

Give a second theme for dark mode, and diagrams follow the site's mode switch:

```html
<script>pdg.initialize({ theme: "github-light", darkTheme: "dracula" });</script>
```

Dark mode is read from `<html>` or `<body>`: a `dark` or `light` class, or `data-theme`, `data-color-scheme`, `data-bs-theme`, `data-mode` or `data-md-color-scheme` (Material for MkDocs `slate`). Without one, the system setting (`prefers-color-scheme`) decides. Diagrams are redrawn when either changes. A switch that works differently can call `pdg.setColorScheme("dark" | "light" | "auto")`. `data-theme` on a diagram's own element pins that diagram to one theme.

API, options and themes: [predictygraph.github.io/reference/javascript](https://predictygraph.github.io/reference/javascript/).

## Development

```sh
npm install
make check    # biome + tsc
make test     # parity tests against layouts from the Python renderer
make build    # dist/index.mjs, dist/index.d.mts, dist/index.iife.js
```

`make themes` and `make fixtures` regenerate the themes and test fixtures from a predictygraph checkout (`PDG_SRC`, default `../predictygraph`).

## Releasing

```sh
make release            # patch: 0.1.0 -> 0.1.1
make release V=minor    # or major, or an exact version like V=1.2.0
```

This runs the checks, bumps `package.json`, tags `vX.Y.Z` and pushes. The release workflow then tests, publishes to npm with provenance, and creates a GitHub release with notes generated from the merged PRs and commits since the last tag.

## License

Apache-2.0
