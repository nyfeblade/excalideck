<p align="center">
  <img src="site/assets/excalideck-icon.png" alt="Excalideck App Icon" width="96" height="96" />
</p>

<h1 align="center">Excalideck</h1>

<p align="center">
  <strong>Spatial infinite-canvas slide deck studio built on a fork of open-source <a href="https://github.com/excalidraw/excalidraw">Excalidraw</a>.</strong><br/>
  Magic Move morphs · Hand-drawn draw-on strokes · ✨ Automatica auto-animator with 4 intensity levels · Direct <code>excalidraw.com</code> import · Dual-screen Presenter Console · Native PowerPoint (<code>.pptx</code>), PDF, HTML &amp; macOS App.
</p>

<p align="center">
  <a href="https://nyfeblade.github.io/excalideck/"><strong>Website &amp; Showcase</strong></a> ·
  <a href="https://nyfeblade.github.io/excalideck/app/"><strong>Launch Live Web App →</strong></a> ·
  <a href="#native-macos-app"><strong>macOS App</strong></a> ·
  <a href="ACKNOWLEDGMENTS.md"><strong>Credits &amp; License</strong></a>
</p>

<p align="center">
  <a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/license-MIT-6965db.svg" /></a>
  <a href="https://github.com/excalidraw/excalidraw"><img alt="Built on Excalidraw" src="https://img.shields.io/badge/built%20on-Excalidraw-1971c2.svg" /></a>
  <a href="https://nyfeblade.github.io/excalideck/app/"><img alt="Live Web App" src="https://img.shields.io/badge/web%20app-live%20on%20GitHub%20Pages-2f9e44.svg" /></a>
</p>

<p align="center">
  <img src="site/assets/studio-hero.png" alt="Excalideck Spatial Slide Deck Studio" width="100%" />
</p>

> **Upstream Credit & Attribution:** Excalideck is built directly on a full source fork of [**Excalidraw**](https://github.com/excalidraw/excalidraw) (`Copyright (c) 2020 Excalidraw`, MIT License). All core drawing tools, hand-drawn Rough.js rendering, Excalifont typography, Mermaid-to-Excalidraw conversion, and local-first architecture come from the extraordinary Excalidraw project and its open-source contributors. Excalideck is an independent community fork and is not officially affiliated with Excalidraw or Excalidraw+. See [ACKNOWLEDGMENTS.md](ACKNOWLEDGMENTS.md) for full credits.

---

## Highlights

### 1. Spatial Infinite-Canvas Camera & Overview Map
- Arrange slides anywhere on Excalidraw's infinite canvas — strips, storyboard grids, spatial spirals, diagonal arcs, or nested zoom-dive frames.
- Live **Camera Flight Paths** show curved bezier trajectories and transition badges directly on the canvas.
- Hit **`G`** anytime to zoom out to the interactive **Overview Map** and fly to any slide.

### 2. ✨ Automatica — Intelligent Auto-Animator (with 4 Animation Weight Levels)
One click analyzes your slide's visual hierarchy, directed arrow graphs, containment groups, and doodles, then choreographs animations automatically — **with 4 intensity levels** so you control how heavy or light the motion is:

| Weight Level | Best For | What It Does |
| --- | --- | --- |
| **⚡ Whole Pop** (`minimal`) | Fast executive & technical talks | Pops the entire diagram & slide in all at once on entry — **zero redraws, zero extra clicks**. |
| **◐ Grouped Light** (`light`) | Clean architecture walkthroughs | Title enters first, then **each connected diagram pops in together as a single cohesive unit** (1–2 clicks max, no piece-by-piece redrawing). |
| **✦ Balanced** (`balanced`) | Everyday storytelling | Smart 2–3 beat flow — arrows draw on cleanly while grouped cards & labels land briskly. |
| **🎬 Full Sketch** (`cinematic`) | High-drama keynotes & explainers | Step-by-step directed graph waves, live ink draw-on strokes with moving pen nib, doodles & parabolic camera arcs. |

Mix and match across 4 **Director Styles** (`Editorial Sketch`, `Whiteboard Ink`, `Kinetic Keynote`, `Calm Minimal`) and 2 **Pacing Modes** (`Click-by-Click Beats` or `Auto-Cascade Flow`), with live on-canvas choreography replay and single-step `Cmd+Z` undo.

### 3. Magic Move Morphs & Hand-Drawn Draw-On Engine
Engine-level extensions inside Excalidraw's Canvas2D renderer (`packages/element/src/renderElement.ts` & `packages/excalidraw/viewport.ts`) power:
- **60fps Magic Move**: Clone any slide (`✦ Magic Clone`) or auto-link matching shapes across slides so positions, sizes, rotations, and opacity morph fluidly while the camera flies.
- **True Hand-Drawn Draw-On**: Progressive capsule-corridor ink tracing with a glowing live pen nib for arrows/lines/freedraw, perimeter-to-fill blooms for shapes, and line-by-line reveals for text.

### 4. Import PowerPoint (`.pptx`) & Drawings from `excalidraw.com`
Click **`⤴ Import`** (`⇧⌘I`) — or drag & drop a **`.pptx`** file straight onto the Excalideck canvas:
- **PowerPoint (`.pptx`) Import (100% Local Offline)**: Unpacks OOXML presentations from PowerPoint, Google Slides, Keynote, Canva, or Excalideck exports — preserving slide order, aspect ratio, theme colors, editable shapes, text boxes, bullets, tables, arrows/connectors, embedded images, and **speaker notes**, with optional one-click Automatica choreography.
- **Shareable `excalidraw.com` Links**: Paste any `https://excalidraw.com/#json=<id>,<key>` URL — Excalideck fetches, AES-GCM decrypts locally, pulls embedded images, and converts straight into editable slide(s).
- **Excalidraw Files & JSON**: Drag-and-drop `.excalidraw`, `.png`, or `.svg` files exported with "Embed scene", or paste raw JSON.

### 5. Dual-Screen Presenter Studio & Live Stage Tools
- Dedicated **Presenter Console** (`?presenter=1`) synced in real time via `BroadcastChannel` — shows current slide, next slide preview, Markdown speaker notes, elapsed timer, clickable filmstrip, and remote laser/spotlight control.
- On-stage **Laser Pointer (`L`)**, **Spotlight (`S`)**, **Live Ink Annotation (`D`)**, **Blackout (`B`)**, **Whiteout (`W`)**, **Live Slide Edit (`E`)**, and **Confetti (`C`)**.

### 6. Native Export Studio (100% Local Offline)
- **PowerPoint (`.pptx`)**: Standards-compliant OOXML widescreen presentation with crisp 1920px slides and **real embedded PowerPoint speaker notes** (`notesSlideN.xml`) — opens natively in PowerPoint, Keynote, and Google Slides.
- **Multi-Page PDF (`.pdf`)**: Exact aspect ratio high-DPI landscape slides.
- **Standalone Offline HTML Deck (`.html`)**: Single self-contained vector SVG interactive slide deck with overview grid, laser pointer, and speaker notes.
- **Batch Slide Packs (`.zip`)**: Numbered 2× PNG Pack `.zip` or Vector SVG Pack `.zip`.
- **Native `.excalideck.json`**, active slide 2× `.png`, and **Speaker Notes `.md`**.

### 7. Markdown & Mermaid Deck Generator + 6 Curated Themes
- Write Markdown slides separated by `---` with embedded ` ```mermaid ` diagrams and `Note:` speaker notes to generate an entire editable spatial deck in one click.
- 6 synced light & dark themes (`Sketch Studio`, `Warm Editorial`, `Blueprint Draft`, `Midnight Ink`, `Chalkboard`, `Swiss Mono`) plus 10 slide templates.

### 8. 🚀 Fly Through Any PR & Nested Zoom-Dive Decks
- **Codebase-to-Spatial-Keynote**: Click **`PR`** in the top bar (or run `node cli/excalideck.mjs pr <github-pr-url | --git main..HEAD | --demo>`) to turn any GitHub PR, repo, or local `git diff` into an animated spatial flight: start zoomed out on the system architecture map, camera-dive into each changed subsystem, draw the request flow live with the pen nib, and Magic-Move the **Before PR** baseline straight into the **After PR** architecture.
- **Nested Zoom-Dive Decks**: Link any box to a target slide via `zoomTargetSlideId` (or the Sidebar's **Nested Zoom-Dive Portal** picker). Click the box mid-talk to camera-dive inside it into a sub-slide, then press **`U`** (or click the breadcrumb pill) to swoop right back out to the overview map.

### 9. URL-Driven Embed Player (`?embed=1&deckUrl=...&present=1`)
Embed full 60fps Magic Move, Nested Zoom-Dive, and live pen-nib draw-on inside any iframe with all editor chrome stripped and local storage isolated:

```html
<iframe
  src="https://nyfeblade.github.io/excalideck/app/?embed=1&deckUrl=..%2Fassets%2Fsample-pr-flight.excalideck.json&present=1"
  style="width: 100%; aspect-ratio: 16 / 9; border: 0; border-radius: 12px;"
  allow="fullscreen"
></iframe>
```

Or push decks and drive playback over `postMessage` (`excalideck:ready`, `excalideck:load`, `excalideck:next`, `excalideck:prev`, `excalideck:goto`, `excalideck:overview`, `excalideck:state`). See [`SKILL.md`](SKILL.md) for the full protocol.

### 10. Headless Node CLI (`build`, `import`, `check`, `pr`, `inspect`) + AI Agent `SKILL.md`
Author, convert, and verify decks without a browser — ideal for Claude Code, Grok Bot, Codex, and CI pipelines:

```bash
# Build .excalideck.json + standalone .html from Markdown + Mermaid and verify layout
node cli/excalideck.mjs build deck.md --format both --animate light --check --strict

# Import a PowerPoint (.pptx) deck into an animated .excalideck.json or standalone .html
node cli/excalideck.mjs import deck.pptx --format both --animate light --check

# Flag overlapping boxes, clipped text, out-of-frame elements & duplicate slide orders
node cli/excalideck.mjs check deck.excalideck.json --strict --json

# Turn a GitHub PR or local git diff into a spatial flight deck
node cli/excalideck.mjs pr --git main..HEAD -o pr-flight.excalideck.json --check
```

See [`SKILL.md`](SKILL.md) and [`schemas/excalideck.schema.json`](schemas/excalideck.schema.json) for complete `.excalideck.json` schema docs, Automatica weight levels, and layout guardrails.

---

## Native macOS App

Excalideck includes a native Apple Silicon macOS desktop wrapper (`macos/`) written in Swift + AppKit + WebKit with a local embedded HTTP server, native macOS Menu Bar shortcuts, native Save/Open sheets, and automatic dual-monitor Presenter Console placement.

### Build & Install to `/Applications/Excalideck.app`

```bash
# 1. Install dependencies (Node 20+ & pnpm)
corepack pnpm install

# 2. Build the production web bundle + native Apple Silicon .app
corepack pnpm run build:macos

# 3. Install into /Applications and launch
rm -rf /Applications/Excalideck.app
cp -R macos/dist/Excalideck.app /Applications/Excalideck.app
open /Applications/Excalideck.app
```

---

## Local Web Development

```bash
corepack pnpm install
corepack pnpm start
```

### Run Tests & Type-Check

```bash
# TypeScript check
./node_modules/.bin/tsc --noEmit

# Excalideck + Core Engine Render Overrides & Viewport tests
./node_modules/.bin/vitest run \
  packages/excalidraw/tests/renderOverrides.test.tsx \
  packages/excalidraw/tests/viewport.test.ts \
  excalidraw-app/deck/__tests__/excalideck.test.ts
```

---

## Keyboard Shortcuts (Presentation Stage)

| Key | Action |
| --- | --- |
| `Space` / `→` / `↓` | Next build beat or slide |
| `←` / `↑` / `Backspace` | Previous build beat or slide |
| `G` | Toggle Spatial Overview Map |
| `L` | Toggle Live Laser Pointer |
| `S` | Toggle Audience Spotlight |
| `D` | Toggle Live Presentation Ink |
| `E` | Edit slide live without leaving presentation |
| `B` / `W` | Blackout / Whiteout screen |
| `P` | Open Dual-Screen Presenter Console |
| `C` | Celebration Confetti burst |
| `Esc` | Exit Presentation Mode |

---

## Architecture Overview

| Area | Location |
| --- | --- |
| Core Excalidraw renderer & camera extensions | `packages/element/src/renderElement.ts`, `packages/element/src/types.ts`, `packages/excalidraw/renderOverrides.ts`, `packages/excalidraw/viewport.ts`, `packages/excalidraw/renderer/staticScene.ts` |
| Spatial deck engine, themes & templates | `excalidraw-app/deck/deckEngine.ts`, `themes.ts`, `templates.ts`, `showcaseDeck.ts` |
| Automatica intelligent auto-animator | `excalidraw-app/deck/autoAnimator.ts`, `animationEngine.ts`, `components/AutoAnimateModal.tsx` |
| `excalidraw.com` importer | `excalidraw-app/deck/excalidrawImporter.ts`, `components/ImportExcalidrawModal.tsx` |
| Native `.pptx`, `.pdf`, `.html`, `.zip` export studio | `excalidraw-app/deck/exportEngine.ts`, `components/ExportDeckModal.tsx` |
| Dual-screen Presenter Console & Stage | `excalidraw-app/deck/components/PresentationStage.tsx`, `PresenterConsole.tsx`, `CameraPathOverlay.tsx` |
| Native macOS app (Swift + AppKit + WebKit) | `macos/Sources/main.swift`, `macos/build_app.sh`, `macos/generate_icon.swift` |
| GitHub Pages website | `site/index.html`, `.github/workflows/deploy-pages.yml` |

---

## License & Credits

Excalideck is released under the **MIT License** — see [LICENSE](LICENSE) and [ACKNOWLEDGMENTS.md](ACKNOWLEDGMENTS.md).

Huge gratitude to the [**Excalidraw**](https://github.com/excalidraw/excalidraw) team and community for building the world's finest open-source sketching canvas.
