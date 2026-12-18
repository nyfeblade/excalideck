import {
  CaptureUpdateAction,
  convertToExcalidrawElements,
} from "@excalidraw/excalidraw";
import { FONT_FAMILY, randomId } from "@excalidraw/common";
import { newFrameElement, syncInvalidIndices } from "@excalidraw/element";

import type {
  ExcalidrawElement,
  OrderedExcalidrawElement,
} from "@excalidraw/element/types";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

import { applyThemeAndMasterToDeck, resolveSlides } from "./deckEngine";
import { getDeckTheme } from "./themes";
import {
  DEFAULT_SLIDE_DATA,
  SLIDE_DIMENSIONS,
  type DeckSettings,
  type ElementDeckCustomData,
  type SlideCustomData,
  type SlideTransitionType,
} from "./types";

export interface ParsedMarkdownSlide {
  title: string;
  subtitle?: string;
  bullets: string[];
  rightBullets?: string[];
  quote?: string;
  quoteAuthor?: string;
  codeBlock?: { lang: string; code: string };
  mermaidGraph?: {
    nodes: { id: string; label: string; shape: "rect" | "diamond" | "ellipse" }[];
    edges: { from: string; to: string; label?: string }[];
  };
  notes: string;
  transition?: SlideTransitionType;
  isCover: boolean;
}

const parseMermaidFlowchart = (raw: string) => {
  const nodesMap = new Map<
    string,
    { id: string; label: string; shape: "rect" | "diamond" | "ellipse" }
  >();
  const edges: { from: string; to: string; label?: string }[] = [];

  const registerNode = (token: string): string => {
    const trimmed = token.trim();
    const diamondMatch = trimmed.match(/^([A-Za-z0-9_-]+)\s*\{(.+)\}$/);
    if (diamondMatch) {
      nodesMap.set(diamondMatch[1], {
        id: diamondMatch[1],
        label: diamondMatch[2].replace(/^["']|["']$/g, ""),
        shape: "diamond",
      });
      return diamondMatch[1];
    }
    const roundMatch = trimmed.match(/^([A-Za-z0-9_-]+)\s*\(\(?(.+?)\)?\)$/);
    if (roundMatch) {
      nodesMap.set(roundMatch[1], {
        id: roundMatch[1],
        label: roundMatch[2].replace(/^["']|["']$/g, ""),
        shape: "ellipse",
      });
      return roundMatch[1];
    }
    const rectMatch = trimmed.match(/^([A-Za-z0-9_-]+)\s*\[(.+)\]$/);
    if (rectMatch) {
      nodesMap.set(rectMatch[1], {
        id: rectMatch[1],
        label: rectMatch[2].replace(/^["']|["']$/g, ""),
        shape: "rect",
      });
      return rectMatch[1];
    }
    const idOnly = trimmed.replace(/[^A-Za-z0-9_-]/g, "") || `n${nodesMap.size}`;
    if (!nodesMap.has(idOnly)) {
      nodesMap.set(idOnly, { id: idOnly, label: trimmed, shape: "rect" });
    }
    return idOnly;
  };

  const lines = raw
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("%%") && !/^(graph|flowchart)\s+/i.test(l));

  for (const line of lines) {
    // Support chained arrows: A --> B -->|ok| C
    const edgeRegex = /-->\s*(?:\|([^|]+)\|)?\s*|---\s*(?:\|([^|]+)\|)?\s*/g;
    const parts: string[] = [];
    const labels: (string | undefined)[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = edgeRegex.exec(line)) !== null) {
      parts.push(line.slice(lastIndex, match.index).trim());
      labels.push((match[1] || match[2])?.trim());
      lastIndex = match.index + match[0].length;
    }
    parts.push(line.slice(lastIndex).trim());

    if (parts.length >= 2) {
      for (let i = 0; i < parts.length - 1; i++) {
        if (!parts[i] || !parts[i + 1]) {
          continue;
        }
        const fromId = registerNode(parts[i]);
        const toId = registerNode(parts[i + 1]);
        edges.push({ from: fromId, to: toId, label: labels[i] });
      }
    } else if (parts[0]) {
      registerNode(parts[0]);
    }
  }

  return {
    nodes: [...nodesMap.values()],
    edges,
  };
};

export const parseMarkdownToSlides = (
  markdown: string,
): ParsedMarkdownSlide[] => {
  const chunks = markdown
    .replace(/\r\n/g, "\n")
    .split(/\n---+\n/g)
    .map((c) => c.trim())
    .filter(Boolean);

  return chunks.map((chunk, idx) => {
    let working = chunk;
    let notes = "";
    let transition: SlideTransitionType | undefined;

    // Extract HTML comment directives: <!-- notes: ... --> or <!-- transition: magic-move -->
    working = working.replace(
      /<!--\s*transition:\s*([a-z-]+)\s*-->/gi,
      (_, tr) => {
        transition = tr.toLowerCase() as SlideTransitionType;
        return "";
      },
    );
    working = working.replace(
      /<!--\s*notes?:\s*([\s\S]*?)-->/gi,
      (_, noteBody) => {
        notes += (notes ? "\n" : "") + noteBody.trim();
        return "";
      },
    );

    // Extract "Note:" trailing speaker notes block
    const noteBlockIdx = working.search(/^Note:\s*/im);
    if (noteBlockIdx !== -1) {
      const noteText = working
        .slice(noteBlockIdx)
        .replace(/^Note:\s*/i, "")
        .trim();
      notes += (notes ? "\n" : "") + noteText;
      working = working.slice(0, noteBlockIdx).trim();
    }

    // Extract fenced code / mermaid block
    let codeBlock: { lang: string; code: string } | undefined;
    let mermaidGraph: ParsedMarkdownSlide["mermaidGraph"];
    working = working.replace(
      /```(\w*)\n([\s\S]*?)```/g,
      (_, lang: string, body: string) => {
        const cleanLang = (lang || "").trim().toLowerCase();
        if (cleanLang === "mermaid") {
          mermaidGraph = parseMermaidFlowchart(body.trim());
        } else {
          codeBlock = { lang: cleanLang || "code", code: body.trimEnd() };
        }
        return "";
      },
    );

    const lines = working
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);

    let title = `Slide ${idx + 1}`;
    let subtitle: string | undefined;
    let quote: string | undefined;
    let quoteAuthor: string | undefined;
    const bullets: string[] = [];
    let rightBullets: string[] | undefined;
    let inRightColumn = false;

    for (const line of lines) {
      if (line === "|||") {
        inRightColumn = true;
        rightBullets = [];
        continue;
      }
      if (line.startsWith("# ")) {
        title = line.slice(2).trim();
      } else if (line.startsWith("## ")) {
        if (title === `Slide ${idx + 1}`) {
          title = line.slice(3).trim();
        } else {
          subtitle = line.slice(3).trim();
        }
      } else if (line.startsWith("> ")) {
        const q = line.slice(2).trim();
        if (q.startsWith("—") || q.startsWith("--")) {
          quoteAuthor = q.replace(/^(--|—)\s*/, "");
        } else {
          quote = quote ? `${quote}\n${q}` : q;
        }
      } else if (/^[-*+]\s+/.test(line) || /^\d+\.\s+/.test(line)) {
        const item = line.replace(/^([-*+]|\d+\.)\s+/, "").trim();
        if (inRightColumn && rightBullets) {
          rightBullets.push(item);
        } else {
          bullets.push(item);
        }
      } else if (!subtitle && idx === 0 && !bullets.length && !quote) {
        subtitle = line;
      } else if (inRightColumn && rightBullets) {
        rightBullets.push(line);
      } else {
        bullets.push(line);
      }
    }

    const isCover =
      idx === 0 &&
      bullets.length === 0 &&
      !codeBlock &&
      !mermaidGraph &&
      !quote;

    return {
      title,
      subtitle,
      bullets,
      rightBullets,
      quote,
      quoteAuthor,
      codeBlock,
      mermaidGraph,
      notes,
      transition,
      isCover,
    };
  });
};

const deckMeta = (data: ElementDeckCustomData) => ({
  customData: { excalideck: data },
});

export const generateDeckFromMarkdown = (
  api: ExcalidrawImperativeAPI,
  markdown: string,
  settings: DeckSettings,
  mode: "replace" | "append" = "replace",
): number => {
  const parsed = parseMarkdownToSlides(markdown);
  if (!parsed.length) {
    return 0;
  }

  const theme = getDeckTheme(settings.themeId);
  const dims = SLIDE_DIMENSIONS[settings.aspectRatio];
  const existingElements = mode === "replace" ? [] : [...api.getSceneElements()];
  const existingSlides =
    mode === "replace" ? [] : resolveSlides(existingElements, settings);
  const startOrder = existingSlides.length;

  const baseOffsetX = existingSlides.length
    ? Math.max(...existingSlides.map((s) => s.frame.x + s.frame.width)) + 260
    : 0;

  const newElements: ExcalidrawElement[] = [];

  parsed.forEach((slide, idx) => {
    // Spatial storyboard grid: 3 columns wide with generous breathing room
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const ox = baseOffsetX + col * (dims.width + 260);
    const oy = row * (dims.height + 220);
    const w = dims.width;
    const h = dims.height;
    const frameId = randomId();

    const skeletons: any[] = [];

    if (slide.isCover) {
      skeletons.push(
        {
          type: "rectangle",
          x: ox + 110,
          y: oy + 165,
          width: 210,
          height: 40,
          strokeColor: theme.accent,
          backgroundColor: theme.accentSoft,
          fillStyle: "solid",
          roundness: { type: 3 },
          label: {
            text: "EXCALIDECK",
            fontSize: 15,
            fontFamily: FONT_FAMILY["Comic Shanns"],
            strokeColor: theme.accent,
          },
          ...deckMeta({ step: 0, entrance: "pop" }),
        },
        {
          type: "text",
          x: ox + 110,
          y: oy + 235,
          text: slide.title,
          fontSize: 60,
          fontFamily: FONT_FAMILY.Excalifont,
          strokeColor: theme.textPrimary,
          ...deckMeta({ step: 0, entrance: "slide-up", duration: 520 }),
        },
        {
          type: "line",
          x: ox + 110,
          y: oy + 340,
          points: [
            [0, 0],
            [360, -3],
          ],
          strokeColor: theme.accent,
          strokeWidth: 4,
          ...deckMeta({ step: 0, entrance: "draw-on", duration: 600, delay: 160 }),
        },
      );
      if (slide.subtitle) {
        skeletons.push({
          type: "text",
          x: ox + 110,
          y: oy + 375,
          text: slide.subtitle,
          fontSize: 25,
          fontFamily: FONT_FAMILY.Nunito,
          strokeColor: theme.textMuted,
          ...deckMeta({ step: 0, entrance: "fade", delay: 240 }),
        });
      }
    } else if (slide.quote) {
      skeletons.push(
        {
          type: "text",
          x: ox + 115,
          y: oy + 125,
          text: "“",
          fontSize: 120,
          fontFamily: FONT_FAMILY.Excalifont,
          strokeColor: theme.accent,
          opacity: 55,
        },
        {
          type: "text",
          x: ox + 185,
          y: oy + 235,
          text: slide.quote,
          fontSize: 40,
          fontFamily: FONT_FAMILY.Excalifont,
          strokeColor: theme.textPrimary,
          ...deckMeta({ step: 0, entrance: "draw-on", duration: 850 }),
        },
      );
      if (slide.quoteAuthor) {
        skeletons.push({
          type: "text",
          x: ox + 185,
          y: oy + 455,
          text: `— ${slide.quoteAuthor}`,
          fontSize: 22,
          fontFamily: FONT_FAMILY.Nunito,
          strokeColor: theme.textMuted,
          ...deckMeta({ step: 1, entrance: "fade" }),
        });
      }
    } else {
      // Standard header
      skeletons.push({
        type: "text",
        x: ox + 72,
        y: oy + 52,
        text: slide.title,
        fontSize: 40,
        fontFamily: FONT_FAMILY.Excalifont,
        strokeColor: theme.textPrimary,
      });
      if (slide.subtitle) {
        skeletons.push({
          type: "text",
          x: ox + 72,
          y: oy + 108,
          text: slide.subtitle,
          fontSize: 20,
          fontFamily: FONT_FAMILY.Nunito,
          strokeColor: theme.textMuted,
        });
      }

      if (slide.mermaidGraph && slide.mermaidGraph.nodes.length > 0) {
        const { nodes, edges } = slide.mermaidGraph;
        const count = nodes.length;
        const cols = Math.min(count, 4);
        const rows = Math.ceil(count / cols);
        const nodeW = Math.min(240, Math.floor((w - 180) / cols) - 55);
        const nodeH = Math.min(125, Math.floor((h - 240) / rows) - 45);
        const gapX = Math.floor((w - 160 - cols * nodeW) / Math.max(1, cols - 1));
        const gapY = rows > 1 ? 70 : 0;
        const startY = rows === 1 ? oy + 275 : oy + 185;

        const palette = [
          { stroke: theme.accent, bg: theme.accentSoft },
          { stroke: theme.secondary, bg: theme.secondarySoft },
          { stroke: theme.highlight, bg: theme.highlightSoft },
        ];

        const idLookup = new Map<string, string>();
        const posLookup = new Map<string, { x: number; y: number }>();

        nodes.forEach((node, nIdx) => {
          const r = Math.floor(nIdx / cols);
          const c = nIdx % cols;
          const nx =
            cols === 1
              ? ox + (w - nodeW) / 2
              : ox + 80 + c * (nodeW + Math.max(40, gapX));
          const ny = startY + r * (nodeH + gapY);
          const exId = `mmd-${frameId.slice(0, 6)}-${nIdx}`;
          idLookup.set(node.id, exId);
          posLookup.set(node.id, { x: nx, y: ny });
          const colTheme = palette[nIdx % palette.length];
          skeletons.push({
            id: exId,
            type:
              node.shape === "diamond"
                ? "diamond"
                : node.shape === "ellipse"
                ? "ellipse"
                : "rectangle",
            x: nx,
            y: ny,
            width: nodeW,
            height: nodeH,
            strokeColor: colTheme.stroke,
            backgroundColor: colTheme.bg,
            fillStyle: "hachure",
            roundness: node.shape === "rect" ? { type: 3 } : null,
            strokeWidth: 2.5,
            label: {
              text: node.label,
              fontSize: 20,
              fontFamily: FONT_FAMILY.Excalifont,
              strokeColor: theme.textPrimary,
            },
            ...deckMeta({
              step: Math.min(nIdx, 4),
              entrance: "draw-on",
              duration: 560,
              magicId: `mmd-${node.id}`,
            }),
          });
        });

        edges.forEach((edge, eIdx) => {
          const fromId = idLookup.get(edge.from);
          const toId = idLookup.get(edge.to);
          const pFrom = posLookup.get(edge.from);
          const pTo = posLookup.get(edge.to);
          if (!fromId || !toId || !pFrom || !pTo) {
            return;
          }
          skeletons.push({
            type: "arrow",
            x: pFrom.x + nodeW / 2,
            y: pFrom.y + nodeH / 2,
            points: [
              [0, 0],
              [pTo.x - pFrom.x, pTo.y - pFrom.y],
            ],
            strokeColor: theme.accent,
            strokeWidth: 2.5,
            start: { id: fromId },
            end: { id: toId },
            ...(edge.label
              ? {
                  label: {
                    text: edge.label,
                    fontSize: 15,
                    fontFamily: FONT_FAMILY["Comic Shanns"],
                    strokeColor: theme.accent,
                  },
                }
              : {}),
            ...deckMeta({
              step: Math.min(eIdx + 1, 4),
              entrance: "draw-on",
              duration: 600,
            }),
          });
        });
      } else if (slide.codeBlock) {
        const hasBullets = slide.bullets.length > 0;
        skeletons.push({
          type: "rectangle",
          x: ox + 72,
          y: oy + 155,
          width: hasBullets ? 650 : w - 144,
          height: 455,
          strokeColor: theme.cardStroke,
          backgroundColor: theme.cardBg,
          fillStyle: "solid",
          roundness: { type: 3 },
          strokeWidth: 2,
          label: {
            text: slide.codeBlock.code,
            fontSize: 18,
            fontFamily: FONT_FAMILY.Cascadia,
            textAlign: "left",
            strokeColor: theme.textPrimary,
          },
          ...deckMeta({ step: 0, entrance: "fade", duration: 480 }),
        });
        slide.bullets.forEach((b, bIdx) => {
          skeletons.push({
            type: "rectangle",
            x: ox + 760,
            y: oy + 165 + bIdx * 115,
            width: 445,
            height: 92,
            strokeColor: bIdx % 2 === 0 ? theme.accent : theme.secondary,
            backgroundColor:
              bIdx % 2 === 0 ? theme.accentSoft : theme.secondarySoft,
            fillStyle: "solid",
            roundness: { type: 3 },
            label: {
              text: b,
              fontSize: 18,
              fontFamily: FONT_FAMILY.Nunito,
              strokeColor: theme.textPrimary,
            },
            ...deckMeta({ step: bIdx + 1, entrance: "slide-left", duration: 460 }),
          });
        });
      } else if (slide.rightBullets && slide.rightBullets.length > 0) {
        const leftText = slide.bullets.map((b) => `•  ${b}`).join("\n\n");
        const rightText = slide.rightBullets.map((b) => `•  ${b}`).join("\n\n");
        skeletons.push(
          {
            type: "rectangle",
            x: ox + 72,
            y: oy + 160,
            width: 535,
            height: 450,
            strokeColor: theme.accent,
            backgroundColor: theme.accentSoft,
            fillStyle: "solid",
            roundness: { type: 3 },
            label: {
              text: leftText,
              fontSize: 22,
              fontFamily: FONT_FAMILY.Nunito,
              textAlign: "left",
              strokeColor: theme.textPrimary,
            },
            ...deckMeta({ step: 0, entrance: "slide-right", duration: 460 }),
          },
          {
            type: "rectangle",
            x: ox + 665,
            y: oy + 160,
            width: 535,
            height: 450,
            strokeColor: theme.secondary,
            backgroundColor: theme.secondarySoft,
            fillStyle: "solid",
            roundness: { type: 3 },
            label: {
              text: rightText,
              fontSize: 22,
              fontFamily: FONT_FAMILY.Nunito,
              textAlign: "left",
              strokeColor: theme.textPrimary,
            },
            ...deckMeta({ step: 1, entrance: "slide-left", duration: 460 }),
          },
        );
      } else {
        // Bullet cards with staggered progressive steps!
        const palette = [
          { stroke: theme.accent, bg: theme.accentSoft },
          { stroke: theme.secondary, bg: theme.secondarySoft },
          { stroke: theme.highlight, bg: theme.highlightSoft },
        ];
        const cardH = Math.min(110, Math.floor(460 / Math.max(1, slide.bullets.length)) - 16);
        slide.bullets.forEach((bullet, bIdx) => {
          const p = palette[bIdx % palette.length];
          skeletons.push({
            type: "rectangle",
            x: ox + 75,
            y: oy + 162 + bIdx * (cardH + 18),
            width: w - 150,
            height: cardH,
            strokeColor: p.stroke,
            backgroundColor: p.bg,
            fillStyle: "solid",
            roundness: { type: 3 },
            strokeWidth: 2,
            label: {
              text: `${String(bIdx + 1).padStart(2, "0")}   ${bullet}`,
              fontSize: 22,
              fontFamily: FONT_FAMILY.Nunito,
              textAlign: "left",
              strokeColor: theme.textPrimary,
            },
            ...deckMeta({
              step: bIdx + 1,
              entrance: "slide-up",
              duration: 460,
            }),
          });
        });
      }
    }

    const frame = newFrameElement({
      x: ox,
      y: oy,
      width: w,
      height: h,
      name: slide.title,
      customData: {
        excalideck: {
          ...DEFAULT_SLIDE_DATA,
          isSlide: true,
          order: startOrder + idx,
          transition: slide.transition ?? settings.defaultTransition,
          transitionDuration: settings.defaultDuration,
          backgroundColor: theme.slideBg,
          pattern: theme.pattern,
          notes: slide.notes,
        } satisfies SlideCustomData,
      },
    });
    (frame as any).id = frameId;

    const convertedChildren = skeletons.length
      ? convertToExcalidrawElements(skeletons, { regenerateIds: false }).map(
          (el) => ({ ...el, frameId }),
        )
      : [];

    newElements.push(...convertedChildren, frame);
  });

  const combined = [...existingElements, ...newElements];
  api.updateScene({
    elements: syncInvalidIndices(combined as OrderedExcalidrawElement[]),
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  });

  applyThemeAndMasterToDeck(api, settings, {
    updateSlideSurfaces: false,
    syncMasterOverlays: true,
  });

  return parsed.length;
};

export const MARKDOWN_STARTER_PRESETS: {
  name: string;
  description: string;
  markdown: string;
}[] = [
  {
    name: "Architecture Pitch (w/ Mermaid)",
    description: "5 slides with auto-generated Mermaid flowchart + code + notes",
    markdown: `# Zero-Latency Sync Engine
## How we cut p99 latency from 420ms to 18ms
<!-- notes: Welcome everyone! Today we walk through how we rebuilt our real-time sync pipeline from first principles. -->

---

# The Bottleneck
## Three constraints broke our v1 architecture
- Global lock contention on every document write
- Full JSON snapshots serialized on every keystroke
- Cold cache misses across 4 geographic regions
Note: Spend 45 seconds emphasizing why polling + full snapshots cannot scale past 50 concurrent editors.

---

# New Edge Architecture
<!-- transition: spatial-swoop -->
\`\`\`mermaid
flowchart LR
  Client[Browser Canvas] -->|delta| Edge[Edge CRDT Worker]
  Edge -->|broadcast| Peers((Live Peers))
  Edge -->|batch| DB[Postgres WAL]
\`\`\`
Note: Click through each step to watch the Mermaid flowchart draw itself onto the canvas!

---

# Before vs. After
- Polling every 2s over REST
- 420ms median sync delay
- Frequent merge overwrites
|||
- WebSocket binary deltas
- 18ms global p99 sync
- Conflict-free CRDT merges
Note: Contrast left and right — hit Space once to reveal the After column.

---

# Core Delta Pipeline
\`\`\`ts
export function applyDelta(doc: State, patch: Delta) {
  const next = mergeCRDT(doc, patch);
  broadcastBinary(next.diff);
  return next;
}
\`\`\`
- Deterministic merges across offline tabs
- Zero main-thread blocking on large scenes
- 94% reduction in payload bytes
Note: Highlight that deterministic CRDT merges let offline clients reconnect effortlessly.`,
  },
  {
    name: "Product Keynote",
    description: "Clean narrative arc with quote spotlight & roadmap",
    markdown: `# Designing Tools for Thought
## Spatial interfaces that move at the speed of ideas
Note: Open with a story about how whiteboards beat slide templates for creative teams.

---

# Why Linear Slides Limit Thinking
- Ideas are graphs, not bullet lists
- Context disappears the moment you click Next
- Visual diagrams shouldn't be dead screenshots

---

> Great presentation tools feel like sketching live on a magic whiteboard with your audience.
> — Design Manifesto

---

# What We're Shipping Next
- Spatial camera flights across infinite canvases
- Magic Move element morphing between frames
- Live dual-screen presenter console with laser & ink
- Instant PDF and standalone HTML export`,
  },
];
