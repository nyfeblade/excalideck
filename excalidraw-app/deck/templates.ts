import {
  CaptureUpdateAction,
  convertToExcalidrawElements,
} from "@excalidraw/excalidraw";
import { FONT_FAMILY, randomId } from "@excalidraw/common";
import { newFrameElement, syncInvalidIndices } from "@excalidraw/element";

import type {
  ExcalidrawElement,
  ExcalidrawFrameLikeElement,
  OrderedExcalidrawElement,
} from "@excalidraw/element/types";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

import { computeNextSlidePosition, resolveSlides } from "./deckEngine";
import { getDeckTheme } from "./themes";
import {
  DEFAULT_SLIDE_DATA,
  SLIDE_DIMENSIONS,
  type DeckSettings,
  type DeckTheme,
  type ElementDeckCustomData,
  type SlideCustomData,
  type SlideTemplateId,
} from "./types";

export interface SlideTemplateMeta {
  id: SlideTemplateId;
  name: string;
  tagline: string;
  accentIcon: string;
}

export const SLIDE_TEMPLATES: SlideTemplateMeta[] = [
  {
    id: "hero-title",
    name: "Hero Cover",
    tagline: "Big expressive title, subtitle & badge",
    accentIcon: "✦",
  },
  {
    id: "architecture-flow",
    name: "Architecture Flow",
    tagline: "3-tier system diagram with draw-on arrows",
    accentIcon: "⇄",
  },
  {
    id: "two-column",
    name: "Two-Column Split",
    tagline: "Key narrative points + sketch canvas zone",
    accentIcon: "▥",
  },
  {
    id: "kpi-trio",
    name: "Big Metric Trio",
    tagline: "3 stat cards with staggered pop builds",
    accentIcon: "▲",
  },
  {
    id: "comparison",
    name: "Before vs After",
    tagline: "Contrasting problem & solution cards",
    accentIcon: "◐",
  },
  {
    id: "timeline",
    name: "Roadmap Timeline",
    tagline: "4 milestone nodes along a sketched spine",
    accentIcon: "⇢",
  },
  {
    id: "code-diagram",
    name: "Code + Diagram",
    tagline: "Monospace code card linked to sketch notes",
    accentIcon: "</>",
  },
  {
    id: "quote",
    name: "Editorial Quote",
    tagline: "Oversized sketchy quote & attribution",
    accentIcon: "“”",
  },
  {
    id: "section-divider",
    name: "Chapter Divider",
    tagline: "Bold numbered chapter transition",
    accentIcon: "01",
  },
  {
    id: "blank",
    name: "Blank Canvas",
    tagline: "Clean framed 16:9 slide ready to sketch",
    accentIcon: "□",
  },
];

const deckMeta = (data: ElementDeckCustomData) => ({
  customData: { excalideck: data },
});

const buildTemplateSkeletons = (
  templateId: SlideTemplateId,
  ox: number,
  oy: number,
  w: number,
  h: number,
  theme: DeckTheme,
  slideNum: number,
): { title: string; notes: string; skeletons: any[] } => {
  const s = (x: number) => ox + Math.round((x / 1280) * w);
  const sy = (y: number) => oy + Math.round((y / 720) * h);
  const sw = (width: number) => Math.round((width / 1280) * w);
  const sh = (height: number) => Math.round((height / 720) * h);

  switch (templateId) {
    case "hero-title":
      return {
        title: "Cover Slide",
        notes:
          "# Opening Hook\n- Welcome the audience and frame the big story.\n- Keep this slide up while people settle in.",
        skeletons: [
          {
            type: "rectangle",
            x: s(110),
            y: sy(150),
            width: sw(235),
            height: sh(44),
            strokeColor: theme.accent,
            backgroundColor: theme.accentSoft,
            fillStyle: "solid",
            roundness: { type: 3 },
            strokeWidth: 2,
            label: {
              text: "KEYNOTE PRESENTATION",
              fontSize: 15,
              fontFamily: FONT_FAMILY["Comic Shanns"],
              strokeColor: theme.accent,
            },
            ...deckMeta({ step: 0, entrance: "pop", duration: 420 }),
          },
          {
            type: "text",
            x: s(110),
            y: sy(230),
            text: "Build ideas that\nfly off the canvas.",
            fontSize: 64,
            fontFamily: FONT_FAMILY.Excalifont,
            strokeColor: theme.textPrimary,
            ...deckMeta({ step: 0, entrance: "slide-up", duration: 540, delay: 90 }),
          },
          {
            type: "line",
            x: s(110),
            y: sy(405),
            points: [
              [0, 0],
              [sw(360), -4],
            ],
            strokeColor: theme.accent,
            strokeWidth: 4,
            ...deckMeta({ step: 0, entrance: "draw-on", duration: 600, delay: 220 }),
          },
          {
            type: "text",
            x: s(110),
            y: sy(435),
            text: "A spatial hand-drawn deck powered by Excalideck",
            fontSize: 24,
            fontFamily: FONT_FAMILY.Nunito,
            strokeColor: theme.textMuted,
            ...deckMeta({ step: 0, entrance: "fade", duration: 500, delay: 320 }),
          },
          {
            type: "ellipse",
            x: s(890),
            y: sy(170),
            width: sw(260),
            height: sh(260),
            strokeColor: theme.accent,
            backgroundColor: theme.accentSoft,
            fillStyle: "hachure",
            strokeWidth: 2,
            label: {
              text: "Infinite\nCanvas",
              fontSize: 28,
              fontFamily: FONT_FAMILY.Excalifont,
              strokeColor: theme.accent,
            },
            ...deckMeta({ step: 0, entrance: "spin-in", duration: 620, delay: 250 }),
          },
          {
            type: "arrow",
            x: s(750),
            y: sy(455),
            points: [
              [0, 40],
              [sw(125), -20],
            ],
            strokeColor: theme.highlight,
            strokeWidth: 2.5,
            endArrowhead: "arrow",
            ...deckMeta({ step: 0, entrance: "draw-on", duration: 550, delay: 420 }),
          },
        ],
      };

    case "section-divider":
      return {
        title: `Chapter ${String(slideNum).padStart(2, "0")}`,
        notes: "## Chapter Transition\nPause for a beat before introducing the next act.",
        skeletons: [
          {
            type: "text",
            x: s(120),
            y: sy(175),
            text: String(slideNum).padStart(2, "0"),
            fontSize: 96,
            fontFamily: FONT_FAMILY.Excalifont,
            strokeColor: theme.accent,
            opacity: 85,
            ...deckMeta({ step: 0, entrance: "pop", duration: 480 }),
          },
          {
            type: "line",
            x: s(120),
            y: sy(305),
            points: [
              [0, 0],
              [sw(980), 0],
            ],
            strokeColor: theme.cardStroke,
            strokeWidth: 2,
            strokeStyle: "dashed",
            ...deckMeta({ step: 0, entrance: "draw-on", duration: 600, delay: 120 }),
          },
          {
            type: "text",
            x: s(120),
            y: sy(340),
            text: "Chapter Title Goes Here",
            fontSize: 54,
            fontFamily: FONT_FAMILY.Excalifont,
            strokeColor: theme.textPrimary,
            ...deckMeta({ step: 0, entrance: "slide-up", duration: 520, delay: 180 }),
          },
          {
            type: "text",
            x: s(120),
            y: sy(425),
            text: "One crisp sentence setting up the next section of the story.",
            fontSize: 22,
            fontFamily: FONT_FAMILY.Nunito,
            strokeColor: theme.textMuted,
            ...deckMeta({ step: 0, entrance: "fade", duration: 460, delay: 280 }),
          },
        ],
      };

    case "two-column":
      return {
        title: "Key Takeaways",
        notes:
          "## Two-Column Walkthrough\n- Click through the 3 left-hand takeaways.\n- Sketch live or drop a diagram on the right canvas zone.",
        skeletons: [
          {
            type: "text",
            x: s(75),
            y: sy(58),
            text: "Core Strategy & Narrative",
            fontSize: 38,
            fontFamily: FONT_FAMILY.Excalifont,
            strokeColor: theme.textPrimary,
            ...deckMeta({ step: 0, entrance: "none" }),
          },
          {
            type: "rectangle",
            x: s(75),
            y: sy(150),
            width: sw(510),
            height: sh(130),
            strokeColor: theme.accent,
            backgroundColor: theme.accentSoft,
            fillStyle: "solid",
            roundness: { type: 3 },
            label: {
              text: "01. Start with the clearest user pain\nMake the problem undeniable in 10 seconds.",
              fontSize: 20,
              fontFamily: FONT_FAMILY.Nunito,
              strokeColor: theme.textPrimary,
            },
            ...deckMeta({ step: 1, entrance: "slide-right", duration: 460 }),
          },
          {
            type: "rectangle",
            x: s(75),
            y: sy(310),
            width: sw(510),
            height: sh(130),
            strokeColor: theme.secondary,
            backgroundColor: theme.secondarySoft,
            fillStyle: "solid",
            roundness: { type: 3 },
            label: {
              text: "02. Show the architecture visually\nDiagrams stick 6x better than bullet walls.",
              fontSize: 20,
              fontFamily: FONT_FAMILY.Nunito,
              strokeColor: theme.textPrimary,
            },
            ...deckMeta({ step: 2, entrance: "slide-right", duration: 460 }),
          },
          {
            type: "rectangle",
            x: s(75),
            y: sy(470),
            width: sw(510),
            height: sh(130),
            strokeColor: theme.highlight,
            backgroundColor: theme.highlightSoft,
            fillStyle: "solid",
            roundness: { type: 3 },
            label: {
              text: "03. Land on a concrete outcome\nConnect every decision to measurable impact.",
              fontSize: 20,
              fontFamily: FONT_FAMILY.Nunito,
              strokeColor: theme.textPrimary,
            },
            ...deckMeta({ step: 3, entrance: "slide-right", duration: 460 }),
          },
          {
            type: "rectangle",
            x: s(640),
            y: sy(150),
            width: sw(565),
            height: sh(450),
            strokeColor: theme.cardStroke,
            backgroundColor: theme.cardBg,
            fillStyle: "hachure",
            strokeStyle: "dashed",
            roundness: { type: 3 },
            label: {
              text: "Sketch Zone\nDrop diagrams, screenshots,\nor hand-drawn flows here",
              fontSize: 24,
              fontFamily: FONT_FAMILY.Excalifont,
              strokeColor: theme.textMuted,
            },
            ...deckMeta({ step: 0, entrance: "fade", duration: 450 }),
          },
        ],
      };

    case "architecture-flow": {
      const clientId = `arch-client-${randomId().slice(0, 6)}`;
      const engineId = `arch-engine-${randomId().slice(0, 6)}`;
      const storeId = `arch-store-${randomId().slice(0, 6)}`;
      return {
        title: "System Architecture",
        notes:
          "## Architecture Walkthrough\n- Step 1: Edge client sends commands\n- Step 2: Core engine processes & routes\n- Step 3: Persistent storage & real-time cache",
        skeletons: [
          {
            type: "text",
            x: s(75),
            y: sy(55),
            text: "System Architecture Flow",
            fontSize: 38,
            fontFamily: FONT_FAMILY.Excalifont,
            strokeColor: theme.textPrimary,
          },
          {
            type: "text",
            x: s(75),
            y: sy(108),
            text: "Click through each step to watch arrows sketch themselves live",
            fontSize: 18,
            fontFamily: FONT_FAMILY.Nunito,
            strokeColor: theme.textMuted,
          },
          {
            id: clientId,
            type: "rectangle",
            x: s(90),
            y: sy(260),
            width: sw(260),
            height: sh(175),
            strokeColor: theme.accent,
            backgroundColor: theme.accentSoft,
            fillStyle: "hachure",
            roundness: { type: 3 },
            strokeWidth: 2.5,
            label: {
              text: "Web Client\nCanvas + HUD",
              fontSize: 24,
              fontFamily: FONT_FAMILY.Excalifont,
              strokeColor: theme.textPrimary,
            },
            ...deckMeta({ step: 0, entrance: "draw-on", magicId: "arch-client" }),
          },
          {
            id: engineId,
            type: "rectangle",
            x: s(510),
            y: sy(260),
            width: sw(260),
            height: sh(175),
            strokeColor: theme.secondary,
            backgroundColor: theme.secondarySoft,
            fillStyle: "hachure",
            roundness: { type: 3 },
            strokeWidth: 2.5,
            label: {
              text: "Sync Engine\n60fps Pipeline",
              fontSize: 24,
              fontFamily: FONT_FAMILY.Excalifont,
              strokeColor: theme.textPrimary,
            },
            ...deckMeta({ step: 1, entrance: "draw-on", magicId: "arch-engine" }),
          },
          {
            id: storeId,
            type: "ellipse",
            x: s(930),
            y: sy(260),
            width: sw(250),
            height: sh(175),
            strokeColor: theme.highlight,
            backgroundColor: theme.highlightSoft,
            fillStyle: "hachure",
            strokeWidth: 2.5,
            label: {
              text: "State Store\nCRDT + Local",
              fontSize: 22,
              fontFamily: FONT_FAMILY.Excalifont,
              strokeColor: theme.textPrimary,
            },
            ...deckMeta({ step: 2, entrance: "draw-on", magicId: "arch-store" }),
          },
          {
            type: "arrow",
            x: s(355),
            y: sy(348),
            points: [
              [0, 0],
              [sw(150), 0],
            ],
            strokeColor: theme.accent,
            strokeWidth: 3,
            start: { id: clientId },
            end: { id: engineId },
            label: {
              text: "events",
              fontSize: 16,
              fontFamily: FONT_FAMILY["Comic Shanns"],
              strokeColor: theme.accent,
            },
            ...deckMeta({ step: 1, entrance: "draw-on", duration: 640 }),
          },
          {
            type: "arrow",
            x: s(775),
            y: sy(348),
            points: [
              [0, 0],
              [sw(150), 0],
            ],
            strokeColor: theme.secondary,
            strokeWidth: 3,
            start: { id: engineId },
            end: { id: storeId },
            label: {
              text: "persist",
              fontSize: 16,
              fontFamily: FONT_FAMILY["Comic Shanns"],
              strokeColor: theme.secondary,
            },
            ...deckMeta({ step: 2, entrance: "draw-on", duration: 640 }),
          },
        ],
      };
    }

    case "kpi-trio":
      return {
        title: "Impact Metrics",
        notes:
          "## Key Metrics\nReveal each metric card one by one with Space / Right Arrow.",
        skeletons: [
          {
            type: "text",
            x: s(75),
            y: sy(60),
            text: "Measured Impact at Scale",
            fontSize: 40,
            fontFamily: FONT_FAMILY.Excalifont,
            strokeColor: theme.textPrimary,
          },
          ...[
            {
              x: 80,
              value: "60 fps",
              label: "Native Canvas Motion\nZero DOM reflow lag",
              stroke: theme.accent,
              bg: theme.accentSoft,
              step: 1,
            },
            {
              x: 465,
              value: "10x",
              label: "Faster Diagramming\nSketch + present in one tool",
              stroke: theme.secondary,
              bg: theme.secondarySoft,
              step: 2,
            },
            {
              x: 850,
              value: "100%",
              label: "Portable Files\nPDF, HTML & Excalidraw JSON",
              stroke: theme.highlight,
              bg: theme.highlightSoft,
              step: 3,
            },
          ].map((card) => ({
            type: "rectangle",
            x: s(card.x),
            y: sy(195),
            width: sw(350),
            height: sh(360),
            strokeColor: card.stroke,
            backgroundColor: card.bg,
            fillStyle: "solid",
            roundness: { type: 3 },
            strokeWidth: 2.5,
            label: {
              text: `${card.value}\n\n${card.label}`,
              fontSize: 28,
              fontFamily: FONT_FAMILY.Excalifont,
              strokeColor: theme.textPrimary,
            },
            ...deckMeta({ step: card.step, entrance: "pop", duration: 500 }),
          })),
        ],
      };

    case "comparison":
      return {
        title: "Before vs After",
        notes:
          "## Contrast Slide\nShow the painful status quo first, then reveal the new paradigm on click.",
        skeletons: [
          {
            type: "text",
            x: s(75),
            y: sy(55),
            text: "Before vs. After",
            fontSize: 40,
            fontFamily: FONT_FAMILY.Excalifont,
            strokeColor: theme.textPrimary,
          },
          {
            type: "rectangle",
            x: s(75),
            y: sy(155),
            width: sw(530),
            height: sh(450),
            strokeColor: theme.highlight,
            backgroundColor: theme.highlightSoft,
            fillStyle: "solid",
            roundness: { type: 3 },
            strokeWidth: 2,
            label: {
              text: "✕  BEFORE\n\n• Static slide templates\n• Export PNGs from diagram tools\n• Disconnected linear silos\n• Zero live visual storytelling",
              fontSize: 24,
              fontFamily: FONT_FAMILY.Nunito,
              strokeColor: theme.textPrimary,
            },
            ...deckMeta({ step: 0, entrance: "slide-right", duration: 480 }),
          },
          {
            type: "rectangle",
            x: s(675),
            y: sy(155),
            width: sw(530),
            height: sh(450),
            strokeColor: theme.secondary,
            backgroundColor: theme.secondarySoft,
            fillStyle: "solid",
            roundness: { type: 3 },
            strokeWidth: 2.5,
            label: {
              text: "✓  WITH EXCALIDECK\n\n• Infinite spatial canvas slides\n• Live editable rough.js diagrams\n• Magic Move & draw-on reveals\n• Dual-screen presenter studio",
              fontSize: 24,
              fontFamily: FONT_FAMILY.Nunito,
              strokeColor: theme.textPrimary,
            },
            ...deckMeta({ step: 1, entrance: "pop", duration: 520 }),
          },
        ],
      };

    case "timeline":
      return {
        title: "Roadmap Timeline",
        notes: "## Roadmap\nWalk through the four milestones from left to right.",
        skeletons: [
          {
            type: "text",
            x: s(75),
            y: sy(58),
            text: "Execution Roadmap",
            fontSize: 40,
            fontFamily: FONT_FAMILY.Excalifont,
            strokeColor: theme.textPrimary,
          },
          {
            type: "arrow",
            x: s(95),
            y: sy(375),
            points: [
              [0, 0],
              [sw(1090), 0],
            ],
            strokeColor: theme.accent,
            strokeWidth: 4,
            ...deckMeta({ step: 0, entrance: "draw-on", duration: 760 }),
          },
          ...[
            { q: "Q1", title: "Foundation\nCore Engine", x: 110, step: 1, up: true },
            { q: "Q2", title: "Magic Move\nAnimations", x: 395, step: 2, up: false },
            { q: "Q3", title: "Presenter\nLive Studio", x: 680, step: 3, up: true },
            { q: "Q4", title: "Ecosystem\n& Sharing", x: 965, step: 4, up: false },
          ].flatMap((m) => [
            {
              type: "ellipse",
              x: s(m.x + 70),
              y: sy(347),
              width: sw(56),
              height: sh(56),
              strokeColor: theme.accent,
              backgroundColor: theme.accentSoft,
              fillStyle: "solid",
              strokeWidth: 2.5,
              label: {
                text: m.q,
                fontSize: 18,
                fontFamily: FONT_FAMILY["Comic Shanns"],
                strokeColor: theme.accent,
              },
              ...deckMeta({ step: m.step, entrance: "pop", duration: 380 }),
            },
            {
              type: "rectangle",
              x: s(m.x),
              y: sy(m.up ? 185 : 445),
              width: sw(205),
              height: sh(115),
              strokeColor: theme.cardStroke,
              backgroundColor: theme.cardBg,
              fillStyle: "solid",
              roundness: { type: 3 },
              label: {
                text: m.title,
                fontSize: 20,
                fontFamily: FONT_FAMILY.Excalifont,
                strokeColor: theme.textPrimary,
              },
              ...deckMeta({
                step: m.step,
                entrance: m.up ? "slide-down" : "slide-up",
                duration: 460,
                delay: 80,
              }),
            },
          ]),
        ],
      };

    case "quote":
      return {
        title: "Spotlight Quote",
        notes: "## Pause & Reflect\nLet this quote breathe before moving on.",
        skeletons: [
          {
            type: "text",
            x: s(130),
            y: sy(125),
            text: "“",
            fontSize: 130,
            fontFamily: FONT_FAMILY.Excalifont,
            strokeColor: theme.accent,
            opacity: 55,
            ...deckMeta({ step: 0, entrance: "fade", duration: 400 }),
          },
          {
            type: "text",
            x: s(195),
            y: sy(235),
            text: "The best presentations feel like\nthinking out loud on a whiteboard\nwith the whole room.",
            fontSize: 44,
            fontFamily: FONT_FAMILY.Excalifont,
            strokeColor: theme.textPrimary,
            ...deckMeta({ step: 0, entrance: "draw-on", duration: 900 }),
          },
          {
            type: "line",
            x: s(195),
            y: sy(465),
            points: [
              [0, 0],
              [sw(220), 0],
            ],
            strokeColor: theme.accent,
            strokeWidth: 3,
            ...deckMeta({ step: 1, entrance: "draw-on", duration: 480 }),
          },
          {
            type: "text",
            x: s(195),
            y: sy(492),
            text: "— Product Design Principle",
            fontSize: 22,
            fontFamily: FONT_FAMILY.Nunito,
            strokeColor: theme.textMuted,
            ...deckMeta({ step: 1, entrance: "fade", duration: 420, delay: 140 }),
          },
        ],
      };

    case "code-diagram": {
      const codeBoxId = `code-box-${randomId().slice(0, 6)}`;
      const calloutId = `code-callout-${randomId().slice(0, 6)}`;
      return {
        title: "Code + Architecture",
        notes:
          "## Code Walkthrough\nExplain the code snippet on the left, then click to draw the callout annotation.",
        skeletons: [
          {
            type: "text",
            x: s(75),
            y: sy(52),
            text: "Engine-Level Rendering Hook",
            fontSize: 38,
            fontFamily: FONT_FAMILY.Excalifont,
            strokeColor: theme.textPrimary,
          },
          {
            id: codeBoxId,
            type: "rectangle",
            x: s(75),
            y: sy(140),
            width: sw(650),
            height: sh(470),
            strokeColor: theme.cardStroke,
            backgroundColor: theme.cardBg,
            fillStyle: "solid",
            roundness: { type: 3 },
            strokeWidth: 2,
            label: {
              text: `api.setElementRenderOverrides(\n  new Map([\n    [arrow.id, {\n      drawProgress: easeOut(t),\n      ignoreFrameClip: true,\n    }],\n    [node.id, {\n      offset: { x: dx * t, y: dy * t },\n      scale: { x: sx, y: sy },\n    }],\n  ])\n);`,
              fontSize: 19,
              fontFamily: FONT_FAMILY.Cascadia,
              textAlign: "left",
              strokeColor: theme.textPrimary,
            },
            ...deckMeta({ step: 0, entrance: "fade", duration: 450 }),
          },
          {
            id: calloutId,
            type: "rectangle",
            x: s(820),
            y: sy(220),
            width: sw(375),
            height: sh(150),
            strokeColor: theme.accent,
            backgroundColor: theme.accentSoft,
            fillStyle: "hachure",
            roundness: { type: 3 },
            strokeWidth: 2.5,
            label: {
              text: "Zero Scene Mutation!\n60fps visual overrides\nkeep undo history clean",
              fontSize: 22,
              fontFamily: FONT_FAMILY.Excalifont,
              strokeColor: theme.textPrimary,
            },
            ...deckMeta({ step: 1, entrance: "pop", duration: 480 }),
          },
          {
            type: "arrow",
            x: s(815),
            y: sy(295),
            points: [
              [0, 0],
              [-sw(90), -25],
            ],
            strokeColor: theme.accent,
            strokeWidth: 3,
            start: { id: calloutId },
            end: { id: codeBoxId },
            ...deckMeta({ step: 1, entrance: "draw-on", duration: 540, delay: 120 }),
          },
          {
            type: "rectangle",
            x: s(820),
            y: sy(420),
            width: sw(375),
            height: sh(130),
            strokeColor: theme.highlight,
            backgroundColor: theme.highlightSoft,
            fillStyle: "solid",
            roundness: { type: 3 },
            label: {
              text: "Cross-Frame Flight\nignoreFrameClip lets elements\nsoar across slides!",
              fontSize: 20,
              fontFamily: FONT_FAMILY.Nunito,
              strokeColor: theme.textPrimary,
            },
            ...deckMeta({ step: 2, entrance: "slide-up", duration: 480 }),
          },
        ],
      };
    }

    case "blank":
    default:
      return {
        title: `Slide ${slideNum}`,
        notes: "",
        skeletons: [],
      };
  }
};

/**
 * Creates a new slide from a template, appends it cleanly to the scene,
 * and returns the newly created slide frame ID.
 */
export const createSlideFromTemplate = (
  api: ExcalidrawImperativeAPI,
  templateId: SlideTemplateId,
  settings: DeckSettings,
  insertAfterIndex?: number,
): string => {
  const existingElements = api.getSceneElements();
  const slides = resolveSlides(existingElements, settings);
  const theme = getDeckTheme(settings.themeId);
  const dims = SLIDE_DIMENSIONS[settings.aspectRatio];
  const pos = computeNextSlidePosition(slides, settings, insertAfterIndex);

  const insertOrder =
    insertAfterIndex !== undefined
      ? Math.min(slides.length, insertAfterIndex + 1)
      : slides.length;

  const built = buildTemplateSkeletons(
    templateId,
    pos.x,
    pos.y,
    dims.width,
    dims.height,
    theme,
    insertOrder + 1,
  );

  const frameId = randomId();
  const frame: ExcalidrawFrameLikeElement = newFrameElement({
    x: pos.x,
    y: pos.y,
    width: dims.width,
    height: dims.height,
    name: built.title,
    customData: {
      excalideck: {
        ...DEFAULT_SLIDE_DATA,
        isSlide: true,
        order: insertOrder,
        transition: settings.defaultTransition,
        transitionDuration: settings.defaultDuration,
        backgroundColor: theme.slideBg,
        pattern: theme.pattern,
        notes: built.notes,
      } satisfies SlideCustomData,
    },
  });
  (frame as any).id = frameId;

  const convertedChildren: ExcalidrawElement[] = built.skeletons.length
    ? convertToExcalidrawElements(built.skeletons, {
        regenerateIds: false,
      }).map((el) => ({
        ...el,
        frameId,
      }))
    : [];

  // Preserve canonical order on ALL existing slides (bumping slides at/after insertOrder)
  const updatedExisting = existingElements.map((el) => {
    const s = slides.find((sl) => sl.id === el.id);
    if (s) {
      const nextOrder = s.index >= insertOrder ? s.index + 1 : s.index;
      return {
        ...el,
        customData: {
          ...el.customData,
          excalideck: {
            ...s.data,
            order: nextOrder,
            isSlide: true,
          },
        },
        version: el.version + 1,
        versionNonce: Math.floor(Math.random() * 2 ** 31),
      };
    }
    return el;
  });

  const combined = [...updatedExisting, ...convertedChildren, frame];
  api.updateScene({
    elements: syncInvalidIndices(combined as OrderedExcalidrawElement[]),
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  });

  return frameId;
};
