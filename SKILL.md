---
name: excalideck
description: Author, animate, verify, embed, and export Excalideck spatial slide decks headlessly from Markdown, Mermaid, GitHub PR diffs, or raw `.excalideck.json` without a browser.
---

# Excalideck Authoring & Automation Skill

Use this guide whenever creating, modifying, validating, or embedding an **Excalideck** presentation (`.excalideck.json` or standalone `.html`) from an AI coding agent session (Claude Code, Grok Bot, Codex, Antigravity, etc.).

Full JSON Schema: [`schemas/excalideck.schema.json`](./schemas/excalideck.schema.json)

---

## 1. Fast Path: Headless Node CLI (Zero Browser Required)

The pre-bundled CLI lives at `cli/excalideck.mjs` (rebuild from `cli/excalideck.ts` via `pnpm build:cli`).

```bash
# Build .excalideck.json + standalone .html from Markdown + Mermaid & auto-verify layout
node cli/excalideck.mjs build deck.md \
  --json-out dist/deck.excalideck.json \
  --html-out dist/deck.html \
  --theme midnight-ink \
  --animate light \
  --check --strict

# Convert a PowerPoint (.pptx) deck (editable shapes, text, images, tables & speaker notes) into Excalideck
node cli/excalideck.mjs import slides.pptx \
  --json-out dist/slides.excalideck.json \
  --html-out dist/slides.html \
  --animate light \
  --check

# Check an existing .excalideck.json, .md, or .pptx for overlapping boxes, clipped text, or out-of-frame elements
node cli/excalideck.mjs check dist/deck.excalideck.json --strict --json

# Generate a "Fly Through Any PR" spatial keynote from a GitHub PR, local git range, or patch file
node cli/excalideck.mjs pr https://github.com/owner/repo/pull/123 -o pr-flight.excalideck.json --check
node cli/excalideck.mjs pr --git main..HEAD --json-out pr.excalideck.json --html-out pr.html --check
node cli/excalideck.mjs pr --demo -o demo-pr.excalideck.json --check

# Inspect slides, transitions, build steps, Zoom-Dive portals, and speaker notes
node cli/excalideck.mjs inspect dist/deck.excalideck.json --json
```

**Always run `--check --strict` (or `excalideck check --strict --json`) before handing a deck to the user.** Fix every `overlapping-boxes`, `clipped-text`, and `out-of-frame` error until `report.ok === true`.

---

## 2. Markdown + Mermaid Deck Conventions

Separate every slide with `---` on its own line. Excalideck automatically selects the right spatial layout per slide based on content:

| Slide Pattern | Syntax | Generated Layout |
| --- | --- | --- |
| **Cover Slide** | Slide 1 with `# Title` + optional `## Subtitle` (no bullets/code/mermaid) | Pill badge, 60px hero title, hand-drawn accent rule, subtitle |
| **Bullet Cards** | `# Title` + `- bullet` items | Stacked colored cards with progressive build steps |
| **Two-Column Compare** | Left bullets, then `|||` on its own line, then right bullets | Side-by-side accent/secondary cards |
| **Mermaid Flowchart** | ```` ```mermaid ```` block (`flowchart LR`, `A[Rect]`, `B{Diamond}`, `C((Ellipse))`, `-->|label|`) | Hand-drawn diagram with bound arrows & Magic Move IDs (`mmd-<nodeId>`) |
| **Code + Callouts** | ```` ```ts ```` (or any lang) + optional `- bullet` callouts | Left monospace code card + right stacked callout cards |
| **Quote Spotlight** | `> Quote line` + `> — Author` | Large editorial quote mark + live draw-on quote + fade-in author |
| **Transition Override** | `<!-- transition: magic-move -->` (anywhere inside slide) | `spatial-swoop`, `spatial-glide`, `magic-move`, `zoom-dive`, `dissolve`, `cut` |
| **Speaker Notes** | `<!-- notes: ... -->` or trailing `Note: ...` block | Stored on slide frame for Presenter Console, PPTX, HTML, and `excalideck:state` |

### First-Try Layout Guardrails (Avoid Clipping & Overlap)

Keep slides spacious on the default `1280×720` (`16:9`) canvas:

- **Bullet cards**: keep to **3–5 bullets** per slide, each **≤ 75 characters**.
- **Two-column slides (`|||`)**: **≤ 5 bullets** per column, **≤ 48 characters** each.
- **Code blocks**: **≤ 14 lines**, **≤ 58 chars/line** when paired with right-side callouts (≤ 3 callouts).
- **Mermaid flowcharts**: **3–8 nodes** with concise labels (**≤ 24 chars**). Chain edges cleanly: `A[Client] -->|ws| B{Edge} -->|sql| C((DB))`.
- **Slide titles**: **≤ 48 characters** so they stay on a single clean headline row.

### Complete Example (`deck.md`)

```markdown
# Zero-Latency Sync Engine
## Cutting p99 replication from 420ms to 18ms
<!-- notes: Welcome! Today we'll walk through how we rebuilt live sync from first principles. -->

---

# New Edge Architecture
<!-- transition: spatial-swoop -->
```mermaid
flowchart LR
  Client[Browser Canvas] -->|delta| Edge{CRDT Edge}
  Edge -->|fanout| Peers((Live Peers))
  Edge -->|batch| DB[Postgres WAL]
```
Note: Click through to draw the data path live with the pen nib.

---

# Before vs. After
- Polling full JSON every 2s
- 420ms median sync delay
- Frequent merge overwrites
|||
- Binary WebSocket deltas
- 18ms global p99 sync
- Conflict-free CRDT merges
```

---

## 3. Automatica Animation Weight Levels

When running Automatica (`--animate <level>` in CLI, or the **✨ Auto** modal in the app), pick the animation weight intentionally — do **not** over-animate dense diagrams that should land as a single cohesive visual:

| CLI Value (`--animate`) | Aliases | UI Name | Behavior | Best For |
| --- | --- | --- | --- | --- |
| `minimal` | `pop`, `whole-pop` | **Whole Pop** | Entire slide & diagram pop in together on Step 0. **Zero redraws, zero extra clicks.** | Fast executive decks, dense reference diagrams |
| `light` | `grouped`, `grouped-light` | **Grouped Light** | Title enters on Step 0; each connected diagram/island pops in **as one unified group** (1–2 clicks max). | Technical talks where diagrams shouldn't redraw box-by-box |
| `balanced` *(default)* | — | **Balanced** | Smart 2–3 click beats: arrows use live pen-nib `draw-on` while grouped cards land briskly. | General keynotes & architecture walkthroughs |
| `cinematic` | `full`, `full-sketch` | **Full Sketch** | Step-by-step graph waves, live ink `draw-on` strokes on shapes + connectors, bold camera arcs. | High-drama storytelling & whiteboard explainers |
| `none` | `off` | *(Off)* | Preserves raw Markdown generator / hand-authored metadata untouched. | Hand-crafted `.excalideck.json` animations |

**Styles (`--style`)**: `editorial-sketch` *(default)* | `whiteboard` | `kinetic` | `calm`  
**Pacing (`--pacing`)**: `click-beats` *(default, advance with Space/→)* | `auto-cascade` *(all Step 0 with staggered delays)*  
**Themes (`--theme`)**: `sketch-light` | `midnight-ink` | `warm-paper` | `blueprint` | `chalkboard` | `swiss-mono`

---

## 4. `.excalideck.json` Format Reference

Every `.excalideck.json` file is a valid Excalidraw v2 JSON file extended with:

1. **Top-level `excalideck` block**:
   ```json
   {
     "type": "excalidraw",
     "version": 2,
     "elements": [ ... ],
     "appState": { "viewBackgroundColor": "#f5f5fa", "theme": "light" },
     "files": {},
     "excalideck": {
       "version": 1,
       "settings": {
         "title": "My Spatial Keynote",
         "author": "",
         "themeId": "sketch-light",
         "aspectRatio": "16:9",
         "showSlideNumbers": true,
         "footerText": "Excalideck",
         "defaultTransition": "spatial-swoop",
         "defaultDuration": 720
       }
     }
   }
   ```
2. **Slide frames** (`type: "frame"`, `width: 1280`, `height: 720` for `16:9`):
   ```json
   {
     "id": "slide-0",
     "type": "frame",
     "name": "System Architecture",
     "x": 0, "y": 0, "width": 1280, "height": 720,
     "customData": {
       "excalideck": {
         "isSlide": true,
         "order": 0,
         "transition": "spatial-swoop",
         "transitionDuration": 720,
         "flightArc": 0.36,
         "easing": "expo-out",
         "backgroundColor": "#ffffff",
         "pattern": "dots",
         "notes": "Speaker talking points here."
       }
     }
   }
   ```
   - **Critical**: Always assign unique sequential `order` values (`0, 1, 2, ...`) on every frame so slide playback order is 100% deterministic regardless of canvas `(x, y)` coordinates.
3. **Slide elements** (must set `frameId` to their parent frame's `id`):
   ```json
   "customData": {
     "excalideck": {
       "step": 1,
       "entrance": "draw-on",
       "duration": 560,
       "delay": 0,
       "magicId": "shared-card-key",
       "zoomTargetSlideId": "slide-deep-dive-1"
     }
   }
   ```
   - `step`: `0` renders on slide entry; `1, 2, 3...` reveal sequentially on click / Space / `→`.
   - `entrance`: `none` | `draw-on` | `fade` | `pop` | `slide-up` | `slide-down` | `slide-left` | `slide-right` | `zoom` | `wipe-right` | `spin-in`.
   - `magicId`: Give the **same** `magicId` to elements on Slide `N` and Slide `N+1` (with `transition: "magic-move"` on Slide `N+1`, and `step: 0` on the target element) for 60fps Magic Move morphing!
   - `zoomTargetSlideId`: Set to another slide frame's `id` to turn any box into a clickable **Nested Zoom-Dive Portal**! Clicking it mid-presentation dives straight inside that slide with a breadcrumb pill (`U` zooms right back out).
   - `fontFamily` IDs: `5` = Excalifont (hand-drawn), `6` = Nunito (clean sans), `3` = Cascadia (monospace), `8` = Comic Shanns (badge/caption).

---

## 5. URL-Driven Embed Player & `postMessage` API

Embed full 60fps Magic Move, spatial camera flights, Nested Zoom-Dive, and live pen-nib `draw-on` inside any web app or hub via an `<iframe>` — with all editor chrome stripped and local storage completely isolated:

### Option A: Load via URL (`?embed=1&deckUrl=...&present=1`)

```html
<iframe
  src="https://nyfeblade.github.io/excalideck/app/?embed=1&deckUrl=https%3A%2F%2Fexample.com%2Fdeck.excalideck.json&present=1"
  style="width: 100%; aspect-ratio: 16 / 9; border: 0; border-radius: 12px;"
  allow="fullscreen"
></iframe>
```

**Supported URL parameters:**

| Param | Values | Default | Effect |
| --- | --- | --- | --- |
| `embed` | `1` / `true` | `0` | Strips all editor chrome, isolates IndexedDB/localStorage, enables embed player mode |
| `deckUrl` *(or `deck`)* | URL-encoded path/URL | `null` | Fetches a `.excalideck.json` file via CORS `fetch()` and loads it automatically |
| `present` | `1` / `0` | `1` when `embed=1` | Auto-enters full 60fps presentation stage on load |
| `slide` | `1..N` (1-based) | `1` | Starting slide number (`slideIndex=0..N-1` also accepted) |
| `step` | `0..K` | `0` | Starting build step on initial slide |
| `controls` | `1` / `0` | `1` | Show or hide the auto-hiding floating HUD pill |
| `progress` | `1` / `0` | `1` | Show or hide the 3px bottom progress rail |
| `theme` | `light` / `dark` | deck theme | Override editor/stage theme |
| `demo` | `1` | `0` | Load the bundled 7-slide interactive showcase deck |

### Option B: Push Deck & Drive Playback via `postMessage` (Zero CORS Needed)

```js
const iframe = document.getElementById("excalideck-player");

window.addEventListener("message", (event) => {
  const msg = event.data;
  if (msg?.type === "excalideck:ready") {
    iframe.contentWindow.postMessage(
      { type: "excalideck:load", deck: myExcalideckJson, present: true, slideIndex: 0 },
      "*",
    );
  }
  if (msg?.type === "excalideck:state") {
    console.log("Slide", msg.currentSlideIndex + 1, "/", msg.totalSlides, "Step", msg.currentStep);
  }
});

// Drive playback programmatically:
iframe.contentWindow.postMessage({ type: "excalideck:next" }, "*");
iframe.contentWindow.postMessage({ type: "excalideck:prev" }, "*");
iframe.contentWindow.postMessage({ type: "excalideck:goto", slideIndex: 2, step: 0 }, "*");
iframe.contentWindow.postMessage({ type: "excalideck:overview" }, "*");
iframe.contentWindow.postMessage({ type: "excalideck:setTool", tool: "laser" }, "*");
```

**Host → Iframe commands**: `excalideck:load`, `excalideck:loadUrl`, `excalideck:next`, `excalideck:prev`, `excalideck:goto`, `excalideck:present`, `excalideck:overview`, `excalideck:setTool`, `excalideck:confetti`, `excalideck:getState`.  
**Iframe → Host events**: `excalideck:ready`, `excalideck:loaded`, `excalideck:state`, `excalideck:escape`, `excalideck:error`.

---

## 6. Checking & Repairing AI-Generated Decks

`excalideck check` detects:

- `overlapping-boxes` — sibling shapes/cards/text colliding (ignores intentional containment inside cards & arrows)
- `clipped-text` — bound text taller/wider than its container shape's inner bounds, or standalone text clipped by the slide frame
- `out-of-frame` — elements extending past the `1280×720` (or `1024×768`) frame border
- `text-too-small` — non-master text smaller than `13px`
- `duplicate-slide-order` — multiple slide frames sharing the same `order`
- `empty-slide` / `no-slides` — missing content or frames
- `step-gap` — skipped build step numbers (e.g. step 1 then step 3)
- `unmatched-magic-move` — `magic-move` slide with zero paired `magicId`s or matching labels on the preceding slide

Workflow for agents:
1. Author `deck.md` (or `.excalideck.json`) following Section 2 & 4.
2. Run `node cli/excalideck.mjs build deck.md -o deck.excalideck.json --animate light --check --strict --report-json`.
3. If `check.ok === false`, inspect `check.issues` (`slideIndex`, `code`, `message`, `suggestion`), tighten copy or split dense slides, and re-run until `check.ok === true`.
