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

import { applyThemeAndMasterToDeck } from "./deckEngine";
import { getDeckTheme } from "./themes";
import {
  DEFAULT_SLIDE_DATA,
  type DeckSettings,
  type ElementDeckCustomData,
  type SlideCustomData,
} from "./types";

const dm = (data: ElementDeckCustomData) => ({
  customData: { excalideck: data },
});

/**
 * Generates an epic 7-slide spatial showcase presentation demonstrating:
 * - Spatial Camera Swoops across an infinite 2D constellation
 * - True Keynote-grade Magic Move morphing between Slide 3 and Slide 4
 * - Progressive Hand-Drawn Stroke Draw-On animations on arrows & shapes
 * - Zoom Dive cinematic transition into an architecture deep-dive
 * - Rich Markdown speaker notes for the Dual-Screen Presenter Console
 */
export const loadShowcaseDeck = (
  api: ExcalidrawImperativeAPI,
  settings: DeckSettings,
) => {
  const theme = getDeckTheme(settings.themeId);
  const W = 1280;
  const H = 720;

  const allElements: ExcalidrawElement[] = [];

  const pushSlide = (opts: {
    x: number;
    y: number;
    width?: number;
    height?: number;
    order: number;
    title: string;
    transition: SlideCustomData["transition"];
    duration?: number;
    flightArc?: number;
    easing?: SlideCustomData["easing"];
    pattern?: SlideCustomData["pattern"];
    bg?: string;
    notes: string;
    skeletons: any[];
  }) => {
    const frameId = randomId();
    const frame = newFrameElement({
      x: opts.x,
      y: opts.y,
      width: opts.width ?? W,
      height: opts.height ?? H,
      name: opts.title,
      customData: {
        excalideck: {
          ...DEFAULT_SLIDE_DATA,
          isSlide: true,
          order: opts.order,
          transition: opts.transition,
          transitionDuration: opts.duration ?? 780,
          flightArc: opts.flightArc ?? 0.38,
          easing: opts.easing ?? "expo-out",
          backgroundColor: opts.bg ?? theme.slideBg,
          pattern: opts.pattern ?? theme.pattern,
          notes: opts.notes,
        } satisfies SlideCustomData,
      },
    });
    (frame as any).id = frameId;

    const children = convertToExcalidrawElements(opts.skeletons, {
      regenerateIds: false,
    }).map((el) => ({ ...el, frameId }));

    allElements.push(...children, frame);
    return frame;
  };

  // ============================================================================
  // SLIDE 1 — HERO COVER (Origin: 0, 0)
  // ============================================================================
  const s1x = 0;
  const s1y = 0;
  pushSlide({
    x: s1x,
    y: s1y,
    order: 0,
    title: "01 · Welcome to Excalideck",
    transition: "spatial-swoop",
    duration: 720,
    flightArc: 0.35,
    pattern: "dots",
    notes: `# Welcome to Excalideck!
- Press **Space** or **→** to advance through build steps and spatial transitions.
- Press **G** anytime for the **Bird's-Eye Spatial Overview Map**.
- Press **L** for the live **Laser Pointer**, **S** for **Spotlight**, and **D** to sketch live ink on stage!
- Tip: Watch Slide 3 → Slide 4 for live **Magic Move** cross-frame morphing!`,
    skeletons: [
      {
        type: "rectangle",
        x: s1x + 95,
        y: s1y + 115,
        width: 285,
        height: 44,
        strokeColor: theme.accent,
        backgroundColor: theme.accentSoft,
        fillStyle: "solid",
        roundness: { type: 3 },
        strokeWidth: 2,
        label: {
          text: "✦  FORKED EXCALIDRAW ENGINE",
          fontSize: 15,
          fontFamily: FONT_FAMILY["Comic Shanns"],
          strokeColor: theme.accent,
        },
        ...dm({ step: 0, entrance: "pop", duration: 420 }),
      },
      {
        type: "text",
        x: s1x + 95,
        y: s1y + 190,
        text: "Excalideck",
        fontSize: 82,
        fontFamily: FONT_FAMILY.Excalifont,
        strokeColor: theme.textPrimary,
        ...dm({ step: 0, entrance: "slide-up", duration: 540, delay: 70 }),
      },
      {
        type: "line",
        x: s1x + 95,
        y: s1y + 292,
        points: [
          [0, 0],
          [420, -6],
        ],
        strokeColor: theme.accent,
        strokeWidth: 5,
        ...dm({ step: 0, entrance: "draw-on", duration: 640, delay: 180 }),
      },
      {
        type: "text",
        x: s1x + 95,
        y: s1y + 328,
        text: "Spatial infinite-canvas slide decks with\nMagic Move, draw-on strokes & live presenter studio.",
        fontSize: 25,
        fontFamily: FONT_FAMILY.Nunito,
        strokeColor: theme.textMuted,
        ...dm({ step: 0, entrance: "fade", duration: 500, delay: 260 }),
      },
      {
        type: "rectangle",
        x: s1x + 95,
        y: s1y + 475,
        width: 260,
        height: 58,
        strokeColor: theme.accent,
        backgroundColor: theme.accent,
        fillStyle: "solid",
        roundness: { type: 3 },
        strokeWidth: 2,
        label: {
          text: "Press Space / → to fly",
          fontSize: 19,
          fontFamily: FONT_FAMILY.Nunito,
          strokeColor: "#ffffff",
        },
        ...dm({ step: 0, entrance: "pop", duration: 450, delay: 380 }),
      },
      // Right-hand decorative spatial constellation illustration
      {
        id: "hero-node-1",
        type: "rectangle",
        x: s1x + 760,
        y: s1y + 135,
        width: 190,
        height: 115,
        strokeColor: theme.accent,
        backgroundColor: theme.accentSoft,
        fillStyle: "hachure",
        roundness: { type: 3 },
        strokeWidth: 2.5,
        label: {
          text: "Spatial\nCamera",
          fontSize: 22,
          fontFamily: FONT_FAMILY.Excalifont,
          strokeColor: theme.textPrimary,
        },
        ...dm({ step: 0, entrance: "draw-on", duration: 620, delay: 160 }),
      },
      {
        id: "hero-node-2",
        type: "ellipse",
        x: s1x + 1005,
        y: s1y + 245,
        width: 195,
        height: 135,
        strokeColor: theme.secondary,
        backgroundColor: theme.secondarySoft,
        fillStyle: "hachure",
        strokeWidth: 2.5,
        label: {
          text: "Magic\nMove ✦",
          fontSize: 23,
          fontFamily: FONT_FAMILY.Excalifont,
          strokeColor: theme.textPrimary,
        },
        ...dm({ step: 0, entrance: "pop", duration: 540, delay: 280 }),
      },
      {
        id: "hero-node-3",
        type: "rectangle",
        x: s1x + 785,
        y: s1y + 425,
        width: 220,
        height: 115,
        strokeColor: theme.highlight,
        backgroundColor: theme.highlightSoft,
        fillStyle: "hachure",
        roundness: { type: 3 },
        strokeWidth: 2.5,
        label: {
          text: "Live Stage\n+ Notes",
          fontSize: 22,
          fontFamily: FONT_FAMILY.Excalifont,
          strokeColor: theme.textPrimary,
        },
        ...dm({ step: 0, entrance: "draw-on", duration: 600, delay: 360 }),
      },
      {
        type: "arrow",
        x: s1x + 952,
        y: s1y + 205,
        points: [
          [0, 0],
          [75, 52],
        ],
        strokeColor: theme.accent,
        strokeWidth: 3,
        start: { id: "hero-node-1" },
        end: { id: "hero-node-2" },
        ...dm({ step: 0, entrance: "draw-on", duration: 540, delay: 380 }),
      },
      {
        type: "arrow",
        x: s1x + 1075,
        y: s1y + 382,
        points: [
          [0, 0],
          [-80, 62],
        ],
        strokeColor: theme.highlight,
        strokeWidth: 3,
        start: { id: "hero-node-2" },
        end: { id: "hero-node-3" },
        ...dm({ step: 0, entrance: "draw-on", duration: 540, delay: 480 }),
      },
    ],
  });

  // ============================================================================
  // SLIDE 2 — SPATIAL CANVAS + PROGRESSIVE BUILD STEPS (1580, -180)
  // ============================================================================
  const s2x = 1580;
  const s2y = -180;
  pushSlide({
    x: s2x,
    y: s2y,
    order: 1,
    title: "02 · Why Spatial Decks?",
    transition: "spatial-swoop",
    duration: 820,
    flightArc: 0.44,
    easing: "expo-out",
    pattern: "dots",
    notes: `# Slide 2: Why Spatial Decks?
- Notice the parabolic camera swoop that just flew us up-and-right across the infinite canvas!
- **Click 1**: Reveal Pillar 1 (Spatial Memory)
- **Click 2**: Reveal Pillar 2 (Progressive Hand-Drawn Builds)
- **Click 3**: Reveal Pillar 3 (Editable Diagrams, Never Static PNGs)`,
    skeletons: [
      {
        type: "text",
        x: s2x + 78,
        y: s2y + 56,
        text: "Slides shouldn't live in flat boxes.",
        fontSize: 42,
        fontFamily: FONT_FAMILY.Excalifont,
        strokeColor: theme.textPrimary,
      },
      {
        type: "text",
        x: s2x + 78,
        y: s2y + 114,
        text: "Click Space 3 times to step through each hand-drawn build reveal →",
        fontSize: 19,
        fontFamily: FONT_FAMILY.Nunito,
        strokeColor: theme.textMuted,
      },
      {
        id: "s2-c1",
        type: "rectangle",
        x: s2x + 78,
        y: s2y + 195,
        width: 350,
        height: 365,
        strokeColor: theme.accent,
        backgroundColor: theme.accentSoft,
        fillStyle: "solid",
        roundness: { type: 3 },
        strokeWidth: 2.5,
        label: {
          text: "01 · Spatial Map\n\nArrange slides in strips,\ngrids, or story arcs.\n\nPress G to zoom out\nand see the whole story.",
          fontSize: 22,
          fontFamily: FONT_FAMILY.Nunito,
          strokeColor: theme.textPrimary,
        },
        ...dm({ step: 1, entrance: "slide-up", duration: 480 }),
      },
      {
        id: "s2-c2",
        type: "rectangle",
        x: s2x + 465,
        y: s2y + 195,
        width: 350,
        height: 365,
        strokeColor: theme.secondary,
        backgroundColor: theme.secondarySoft,
        fillStyle: "solid",
        roundness: { type: 3 },
        strokeWidth: 2.5,
        label: {
          text: "02 · Draw-On Ink\n\nArrows sketch from tail\nto tip. Shapes trace their\nown borders in real time\nat 60fps.",
          fontSize: 22,
          fontFamily: FONT_FAMILY.Nunito,
          strokeColor: theme.textPrimary,
        },
        ...dm({ step: 2, entrance: "draw-on", duration: 680 }),
      },
      {
        id: "s2-c3",
        type: "rectangle",
        x: s2x + 852,
        y: s2y + 195,
        width: 350,
        height: 365,
        strokeColor: theme.highlight,
        backgroundColor: theme.highlightSoft,
        fillStyle: "solid",
        roundness: { type: 3 },
        strokeWidth: 2.5,
        label: {
          text: "03 · Live Diagrams\n\nEvery box and arrow is\nstill a real Excalidraw\nelement. Edit mid-rehearsal\nin 1 second.",
          fontSize: 22,
          fontFamily: FONT_FAMILY.Nunito,
          strokeColor: theme.textPrimary,
        },
        ...dm({ step: 3, entrance: "pop", duration: 520 }),
      },
      {
        type: "arrow",
        x: s2x + 432,
        y: s2y + 375,
        points: [
          [0, 0],
          [30, 0],
        ],
        strokeColor: theme.accent,
        strokeWidth: 3,
        start: { id: "s2-c1" },
        end: { id: "s2-c2" },
        ...dm({ step: 2, entrance: "draw-on", duration: 450 }),
      },
      {
        type: "arrow",
        x: s2x + 818,
        y: s2y + 375,
        points: [
          [0, 0],
          [30, 0],
        ],
        strokeColor: theme.secondary,
        strokeWidth: 3,
        start: { id: "s2-c2" },
        end: { id: "s2-c3" },
        ...dm({ step: 3, entrance: "draw-on", duration: 450 }),
      },
    ],
  });

  // ============================================================================
  // SLIDE 3 — MAGIC MOVE SOURCE: LEGACY MONOLITH (3160, -180)
  // ============================================================================
  const s3x = 3160;
  const s3y = -180;
  pushSlide({
    x: s3x,
    y: s3y,
    order: 2,
    title: "03 · Magic Move (Before)",
    transition: "spatial-glide",
    duration: 680,
    flightArc: 0.14,
    easing: "ease-in-out",
    pattern: "grid",
    notes: `# Slide 3: Magic Move — Watch Closely!
- Right now we have a tightly-coupled **Monolith** diagram with 3 core blocks: **Client**, **API Core**, and **Primary DB**.
- Every block carries a shared **Magic Move ID** (\`mm-client\`, \`mm-api\`, \`mm-db\`).
- Hit **Next** to watch these exact 3 blocks detach from this slide, fly across the canvas, resize, and morph into our distributed architecture!`,
    skeletons: [
      {
        type: "rectangle",
        x: s3x + 75,
        y: s3y + 46,
        width: 240,
        height: 36,
        strokeColor: theme.highlight,
        backgroundColor: theme.highlightSoft,
        fillStyle: "solid",
        roundness: { type: 3 },
        label: {
          text: "✦ MAGIC MOVE · PART 1",
          fontSize: 14,
          fontFamily: FONT_FAMILY["Comic Shanns"],
          strokeColor: theme.highlight,
        },
        ...dm({ step: 0, entrance: "none", magicId: "mm-badge" }),
      },
      {
        type: "text",
        x: s3x + 75,
        y: s3y + 96,
        text: "v1 Monolith — Everything Coupled",
        fontSize: 40,
        fontFamily: FONT_FAMILY.Excalifont,
        strokeColor: theme.textPrimary,
        ...dm({ step: 0, entrance: "none", magicId: "mm-title" }),
      },
      {
        id: "s3-client",
        type: "rectangle",
        x: s3x + 150,
        y: s3y + 265,
        width: 250,
        height: 220,
        strokeColor: theme.accent,
        backgroundColor: theme.accentSoft,
        fillStyle: "hachure",
        roundness: { type: 3 },
        strokeWidth: 2.5,
        label: {
          text: "Web Client\n(Polling)",
          fontSize: 25,
          fontFamily: FONT_FAMILY.Excalifont,
          strokeColor: theme.textPrimary,
        },
        ...dm({ step: 0, entrance: "none", magicId: "mm-client" }),
      },
      {
        id: "s3-api",
        type: "rectangle",
        x: s3x + 515,
        y: s3y + 225,
        width: 280,
        height: 300,
        strokeColor: theme.highlight,
        backgroundColor: theme.highlightSoft,
        fillStyle: "hachure",
        roundness: { type: 3 },
        strokeWidth: 3,
        label: {
          text: "Giant API\nMonolith\n(Bottleneck)",
          fontSize: 26,
          fontFamily: FONT_FAMILY.Excalifont,
          strokeColor: theme.textPrimary,
        },
        ...dm({ step: 0, entrance: "none", magicId: "mm-api" }),
      },
      {
        id: "s3-db",
        type: "ellipse",
        x: s3x + 905,
        y: s3y + 265,
        width: 245,
        height: 220,
        strokeColor: theme.secondary,
        backgroundColor: theme.secondarySoft,
        fillStyle: "hachure",
        strokeWidth: 2.5,
        label: {
          text: "Single DB\n(Hot Locks)",
          fontSize: 24,
          fontFamily: FONT_FAMILY.Excalifont,
          strokeColor: theme.textPrimary,
        },
        ...dm({ step: 0, entrance: "none", magicId: "mm-db" }),
      },
      {
        type: "arrow",
        x: s3x + 405,
        y: s3y + 375,
        points: [
          [0, 0],
          [105, 0],
        ],
        strokeColor: theme.highlight,
        strokeWidth: 3,
        start: { id: "s3-client" },
        end: { id: "s3-api" },
      },
      {
        type: "arrow",
        x: s3x + 800,
        y: s3y + 375,
        points: [
          [0, 0],
          [100, 0],
        ],
        strokeColor: theme.highlight,
        strokeWidth: 3,
        start: { id: "s3-api" },
        end: { id: "s3-db" },
      },
    ],
  });

  // ============================================================================
  // SLIDE 4 — MAGIC MOVE DESTINATION: DISTRIBUTED PIPELINE (3160, 780)
  // ============================================================================
  const s4x = 3160;
  const s4y = 960;
  pushSlide({
    x: s4x,
    y: s4y,
    order: 3,
    title: "04 · Magic Move (After)",
    transition: "magic-move",
    duration: 1050,
    flightArc: 0.16,
    easing: "ease-in-out",
    pattern: "grid",
    notes: `# Slide 4: Magic Move Morph Complete!
- BOOM! Those exact 3 blocks detached from Slide 3, flew across the canvas, resized, and snapped into our distributed topology!
- **Click 1**: Draw-on the Edge Cache layer & live arrows!
- **Click 2**: Draw-on the Async Event Queue worker!
- Try duplicating ANY slide with **✦ Magic Move** in the sidebar to create your own morph transitions in seconds.`,
    skeletons: [
      {
        type: "rectangle",
        x: s4x + 75,
        y: s4y + 46,
        width: 240,
        height: 36,
        strokeColor: theme.accent,
        backgroundColor: theme.accentSoft,
        fillStyle: "solid",
        roundness: { type: 3 },
        label: {
          text: "✦ MAGIC MOVE · MORPHED",
          fontSize: 14,
          fontFamily: FONT_FAMILY["Comic Shanns"],
          strokeColor: theme.accent,
        },
        ...dm({ step: 0, entrance: "none", magicId: "mm-badge" }),
      },
      {
        type: "text",
        x: s4x + 75,
        y: s4y + 96,
        text: "v2 Distributed — Edge Cache + Async Queue",
        fontSize: 40,
        fontFamily: FONT_FAMILY.Excalifont,
        strokeColor: theme.textPrimary,
        ...dm({ step: 0, entrance: "none", magicId: "mm-title" }),
      },
      // Morphed Client (repositioned & slimmed!)
      {
        id: "s4-client",
        type: "rectangle",
        x: s4x + 80,
        y: s4y + 295,
        width: 215,
        height: 155,
        strokeColor: theme.accent,
        backgroundColor: theme.accentSoft,
        fillStyle: "hachure",
        roundness: { type: 3 },
        strokeWidth: 2.5,
        label: {
          text: "Web Client\n(WebSocket)",
          fontSize: 22,
          fontFamily: FONT_FAMILY.Excalifont,
          strokeColor: theme.textPrimary,
        },
        ...dm({ step: 0, entrance: "none", magicId: "mm-client" }),
      },
      // Morphed API (shrunk & lifted to top middle!)
      {
        id: "s4-api",
        type: "rectangle",
        x: s4x + 520,
        y: s4y + 185,
        width: 245,
        height: 135,
        strokeColor: theme.accent,
        backgroundColor: theme.accentSoft,
        fillStyle: "hachure",
        roundness: { type: 3 },
        strokeWidth: 2.5,
        label: {
          text: "Stateless\nAPI Pods",
          fontSize: 23,
          fontFamily: FONT_FAMILY.Excalifont,
          strokeColor: theme.textPrimary,
        },
        ...dm({ step: 0, entrance: "none", magicId: "mm-api" }),
      },
      // Morphed DB (repositioned bottom right!)
      {
        id: "s4-db",
        type: "ellipse",
        x: s4x + 955,
        y: s4y + 395,
        width: 235,
        height: 165,
        strokeColor: theme.secondary,
        backgroundColor: theme.secondarySoft,
        fillStyle: "hachure",
        strokeWidth: 2.5,
        label: {
          text: "Sharded DB\n(WAL Sync)",
          fontSize: 22,
          fontFamily: FONT_FAMILY.Excalifont,
          strokeColor: theme.textPrimary,
        },
        ...dm({ step: 0, entrance: "none", magicId: "mm-db" }),
      },
      // Step 1: New Edge Cache + arrows that DRAW ON!
      {
        id: "s4-cache",
        type: "diamond",
        x: s4x + 340,
        y: s4y + 290,
        width: 150,
        height: 160,
        strokeColor: theme.secondary,
        backgroundColor: theme.secondarySoft,
        fillStyle: "solid",
        strokeWidth: 2.5,
        label: {
          text: "Edge\nCache",
          fontSize: 20,
          fontFamily: FONT_FAMILY.Excalifont,
          strokeColor: theme.textPrimary,
        },
        ...dm({ step: 1, entrance: "pop", duration: 480 }),
      },
      {
        type: "arrow",
        x: s4x + 298,
        y: s4y + 370,
        points: [
          [0, 0],
          [40, 0],
        ],
        strokeColor: theme.accent,
        strokeWidth: 3,
        start: { id: "s4-client" },
        end: { id: "s4-cache" },
        ...dm({ step: 1, entrance: "draw-on", duration: 500 }),
      },
      {
        type: "arrow",
        x: s4x + 460,
        y: s4y + 325,
        points: [
          [0, 0],
          [60, -55],
        ],
        strokeColor: theme.secondary,
        strokeWidth: 3,
        start: { id: "s4-cache" },
        end: { id: "s4-api" },
        ...dm({ step: 1, entrance: "draw-on", duration: 560, delay: 120 }),
      },
      // Step 2: Async Queue + arrows!
      {
        id: "s4-queue",
        type: "rectangle",
        x: s4x + 545,
        y: s4y + 420,
        width: 260,
        height: 120,
        strokeColor: theme.highlight,
        backgroundColor: theme.highlightSoft,
        fillStyle: "hachure",
        roundness: { type: 3 },
        strokeWidth: 2.5,
        label: {
          text: "Event Queue\n18ms p99",
          fontSize: 22,
          fontFamily: FONT_FAMILY.Excalifont,
          strokeColor: theme.textPrimary,
        },
        ...dm({ step: 2, entrance: "draw-on", duration: 640 }),
      },
      {
        type: "arrow",
        x: s4x + 645,
        y: s4y + 325,
        points: [
          [0, 0],
          [20, 92],
        ],
        strokeColor: theme.highlight,
        strokeWidth: 3,
        start: { id: "s4-api" },
        end: { id: "s4-queue" },
        ...dm({ step: 2, entrance: "draw-on", duration: 520, delay: 120 }),
      },
      {
        type: "arrow",
        x: s4x + 810,
        y: s4y + 478,
        points: [
          [0, 0],
          [140, 0],
        ],
        strokeColor: theme.secondary,
        strokeWidth: 3,
        start: { id: "s4-queue" },
        end: { id: "s4-db" },
        ...dm({ step: 2, entrance: "draw-on", duration: 560, delay: 220 }),
      },
    ],
  });

  // ============================================================================
  // SLIDE 5 — ZOOM DIVE DEEP-DIVE (1580, 780)
  // ============================================================================
  const s5x = 1580;
  const s5y = 960;
  pushSlide({
    x: s5x,
    y: s5y,
    order: 4,
    title: "05 · Inside the Forked Engine",
    transition: "zoom-dive",
    duration: 920,
    flightArc: 0.62,
    easing: "expo-out",
    pattern: "paper",
    notes: `# Slide 5: Forked Core Capabilities
- Because Excalideck is built directly on a **full source fork of Excalidraw**, we extended the canvas rendering & viewport engine natively:
  1. \`ElementRenderOverride\` supports \`scale\`, \`rotation\`, \`drawProgress\`, \`clipReveal\`, and \`ignoreFrameClip\`.
  2. \`AppViewport\` supports parabolic \`flightArc\` zoom curves & custom camera easings.
  3. \`customData.excalideck\` keeps every deck 100% compatible with Excalidraw's undo/redo and JSON format!`,
    skeletons: [
      {
        type: "text",
        x: s5x + 75,
        y: s5y + 52,
        text: "Under the Hood: Forked Excalidraw Core",
        fontSize: 38,
        fontFamily: FONT_FAMILY.Excalifont,
        strokeColor: theme.textPrimary,
      },
      {
        id: "s5-code",
        type: "rectangle",
        x: s5x + 75,
        y: s5y + 145,
        width: 635,
        height: 455,
        strokeColor: theme.cardStroke,
        backgroundColor: theme.cardBg,
        fillStyle: "solid",
        roundness: { type: 3 },
        strokeWidth: 2,
        label: {
          text: `// packages/element/src/renderElement.ts\ntype ElementRenderOverride = {\n  opacity?: number;\n  offset?: { x: number; y: number };\n  scale?: { x: number; y: number };\n  rotation?: number;\n  drawProgress?: number;   // 0..1 ink reveal\n  clipReveal?: ClipReveal; // directional wipe\n  ignoreFrameClip?: boolean; // Magic Move!\n};`,
          fontSize: 18,
          fontFamily: FONT_FAMILY.Cascadia,
          textAlign: "left",
          strokeColor: theme.textPrimary,
        },
        ...dm({ step: 0, entrance: "fade", duration: 480 }),
      },
      {
        id: "s5-note1",
        type: "rectangle",
        x: s5x + 785,
        y: s5y + 160,
        width: 415,
        height: 125,
        strokeColor: theme.accent,
        backgroundColor: theme.accentSoft,
        fillStyle: "solid",
        roundness: { type: 3 },
        strokeWidth: 2,
        label: {
          text: "Zero History Pollution\nAnimations never mutate elements\nor break Ctrl+Z undo stacks.",
          fontSize: 19,
          fontFamily: FONT_FAMILY.Nunito,
          strokeColor: theme.textPrimary,
        },
        ...dm({ step: 1, entrance: "slide-left", duration: 460 }),
      },
      {
        id: "s5-note2",
        type: "rectangle",
        x: s5x + 785,
        y: s5y + 315,
        width: 415,
        height: 125,
        strokeColor: theme.secondary,
        backgroundColor: theme.secondarySoft,
        fillStyle: "solid",
        roundness: { type: 3 },
        strokeWidth: 2,
        label: {
          text: "Parabolic Camera Flights\nGeometric zoom + Bezier arc\nframe-synced with Magic Move.",
          fontSize: 19,
          fontFamily: FONT_FAMILY.Nunito,
          strokeColor: theme.textPrimary,
        },
        ...dm({ step: 2, entrance: "slide-left", duration: 460 }),
      },
      {
        id: "s5-note3",
        type: "rectangle",
        x: s5x + 785,
        y: s5y + 470,
        width: 415,
        height: 125,
        strokeColor: theme.highlight,
        backgroundColor: theme.highlightSoft,
        fillStyle: "solid",
        roundness: { type: 3 },
        strokeWidth: 2,
        label: {
          text: "True Export Portability\nMulti-page PDF, standalone HTML,\nand native .excalideck JSON.",
          fontSize: 19,
          fontFamily: FONT_FAMILY.Nunito,
          strokeColor: theme.textPrimary,
        },
        ...dm({ step: 3, entrance: "slide-left", duration: 460 }),
      },
      {
        type: "arrow",
        x: s5x + 780,
        y: s5y + 225,
        points: [
          [0, 0],
          [-65, 35],
        ],
        strokeColor: theme.accent,
        strokeWidth: 2.5,
        start: { id: "s5-note1" },
        end: { id: "s5-code" },
        ...dm({ step: 1, entrance: "draw-on", duration: 460 }),
      },
    ],
  });

  // ============================================================================
  // SLIDE 6 — PRESENTER STUDIO SUPERPOWERS (0, 780)
  // ============================================================================
  const s6x = 0;
  const s6y = 960;
  pushSlide({
    x: s6x,
    y: s6y,
    order: 5,
    title: "06 · Live Presenter Studio",
    transition: "spatial-swoop",
    duration: 800,
    flightArc: 0.42,
    easing: "expo-out",
    pattern: "dots",
    notes: `# Slide 6: Try the Live Stage Tools Right Now!
- Hit **L** -> move your mouse to paint a glowing **Laser Comet Trail**.
- Hit **S** -> dim the room with an interactive **Spotlight** (scroll wheel resizes it!).
- Hit **D** -> draw **Live Audience Ink** directly onto the slide (hit **C** to clear).
- Hit **P** -> open the **Dual-Screen Presenter Console** with synced timer, next-slide preview, speaker notes, and remote laser!`,
    skeletons: [
      {
        type: "text",
        x: s6x + 75,
        y: s6y + 52,
        text: "Built for Live Stage Delivery",
        fontSize: 42,
        fontFamily: FONT_FAMILY.Excalifont,
        strokeColor: theme.textPrimary,
      },
      {
        type: "text",
        x: s6x + 75,
        y: s6y + 112,
        text: "Try pressing L (Laser), S (Spotlight), D (Ink), or P (Presenter Console) right now!",
        fontSize: 20,
        fontFamily: FONT_FAMILY.Nunito,
        strokeColor: theme.textMuted,
      },
      ...[
        {
          key: "L",
          title: "Laser Comet",
          desc: "Glowing trail synced\nfrom Presenter Console",
          x: 75,
          stroke: theme.highlight,
          bg: theme.highlightSoft,
          step: 1,
        },
        {
          key: "S",
          title: "Spotlight",
          desc: "Dim the stage & focus\nattention anywhere",
          x: 375,
          stroke: theme.accent,
          bg: theme.accentSoft,
          step: 2,
        },
        {
          key: "D",
          title: "Live Ink",
          desc: "Annotate live on stage\nwithout mutating slides",
          x: 675,
          stroke: theme.secondary,
          bg: theme.secondarySoft,
          step: 3,
        },
        {
          key: "P",
          title: "2nd Screen",
          desc: "Speaker notes, timer &\nnext-step preview",
          x: 975,
          stroke: theme.accent,
          bg: theme.cardBg,
          step: 4,
        },
      ].map((tool) => ({
        type: "rectangle",
        x: s6x + tool.x,
        y: s6y + 205,
        width: 265,
        height: 350,
        strokeColor: tool.stroke,
        backgroundColor: tool.bg,
        fillStyle: "solid",
        roundness: { type: 3 },
        strokeWidth: 2.5,
        label: {
          text: `[ ${tool.key} ]\n\n${tool.title}\n\n${tool.desc}`,
          fontSize: 22,
          fontFamily: FONT_FAMILY.Excalifont,
          strokeColor: theme.textPrimary,
        },
        ...dm({ step: tool.step, entrance: "pop", duration: 440 }),
      })),
    ],
  });

  // ============================================================================
  // SLIDE 7 — FINALE (790, 1680)
  // ============================================================================
  const s7x = 790;
  const s7y = 1920;
  pushSlide({
    x: s7x,
    y: s7y,
    order: 6,
    title: "07 · Start Sketching",
    transition: "spatial-swoop",
    duration: 860,
    flightArc: 0.5,
    easing: "expo-out",
    pattern: "dots",
    notes: `# Grand Finale!
- Press **G** to pull back into the **Bird's-Eye Spatial Overview Map** and see the entire constellation!
- Press **Esc** to jump back into the full Excalidraw editor — open the **Slides** sidebar or click **Magic Gen** to turn Markdown + Mermaid into a full deck in 1 second!`,
    skeletons: [
      {
        type: "text",
        x: s7x + 210,
        y: s7y + 185,
        text: "Now make it yours.",
        fontSize: 66,
        fontFamily: FONT_FAMILY.Excalifont,
        strokeColor: theme.textPrimary,
        ...dm({ step: 0, entrance: "slide-up", duration: 540 }),
      },
      {
        type: "line",
        x: s7x + 340,
        y: s7y + 280,
        points: [
          [0, 0],
          [600, -4],
        ],
        strokeColor: theme.accent,
        strokeWidth: 4,
        ...dm({ step: 0, entrance: "draw-on", duration: 640, delay: 160 }),
      },
      {
        type: "text",
        x: s7x + 640,
        y: s7y + 325,
        text: "Press G for Spatial Overview Map  ·  Press Esc to Edit Canvas\nOpen Markdown/Mermaid Generator or Export PDF & Standalone HTML",
        fontSize: 23,
        fontFamily: FONT_FAMILY.Nunito,
        textAlign: "center",
        strokeColor: theme.textMuted,
        ...dm({ step: 0, entrance: "fade", duration: 500, delay: 260 }),
      },
      {
        type: "rectangle",
        x: s7x + 455,
        y: s7y + 445,
        width: 370,
        height: 68,
        strokeColor: theme.accent,
        backgroundColor: theme.accentSoft,
        fillStyle: "solid",
        roundness: { type: 3 },
        strokeWidth: 2.5,
        label: {
          text: "✦ Built on Forked Excalidraw",
          fontSize: 22,
          fontFamily: FONT_FAMILY.Excalifont,
          strokeColor: theme.accent,
        },
        ...dm({ step: 0, entrance: "pop", duration: 480, delay: 340 }),
      },
    ],
  });

  api.updateScene({
    elements: syncInvalidIndices(allElements as OrderedExcalidrawElement[]),
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  });

  applyThemeAndMasterToDeck(api, settings, {
    updateSlideSurfaces: false,
    syncMasterOverlays: true,
  });

  // Focus Slide 1 smoothly
  const firstFrame = allElements.find((e) => e.type === "frame");
  if (firstFrame) {
    setTimeout(() => {
      api.setViewport({
        target: firstFrame,
        fit: "contain",
        offsets: { top: 76, right: 320, bottom: 72, left: 32 },
        animation: { duration: 480, easing: "expo-out" },
      });
    }, 60);
  }
};
