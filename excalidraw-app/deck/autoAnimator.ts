import { CaptureUpdateAction } from "@excalidraw/excalidraw";
import {
  getBoundTextElement,
  isArrowElement,
  isFrameLikeElement,
  isFreeDrawElement,
  isLinearElement,
  isTextElement,
  syncInvalidIndices,
} from "@excalidraw/element";

import type {
  ElementsMap,
  ExcalidrawElement,
  ExcalidrawLinearElement,
  NonDeletedExcalidrawElement,
  OrderedExcalidrawElement,
} from "@excalidraw/element/types";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

import { resolveSlides } from "./deckEngine";
import {
  DEFAULT_SLIDE_DATA,
  getElementDeckData,
  getSlideCustomData,
  type DeckSettings,
  type ElementDeckCustomData,
  type ElementEntranceEffect,
  type ResolvedSlide,
  type SlideCustomData,
  type SlideTransitionType,
} from "./types";

export type AutoAnimateStyle =
  | "editorial-sketch"
  | "whiteboard"
  | "kinetic"
  | "calm";

export type AutoAnimateIntensity =
  | "minimal"
  | "light"
  | "balanced"
  | "cinematic";

export type AutoAnimatePacing = "click-beats" | "auto-cascade";

export interface AutoAnimateOptions {
  style: AutoAnimateStyle;
  pacing: AutoAnimatePacing;
  /** How heavy/detailed animations should be: whole-diagram pop, grouped light, balanced, or full sketch. */
  intensity?: AutoAnimateIntensity;
  /** Target max click beats per slide (auto-clusters dense diagrams cleanly). */
  maxBeats?: number;
  /** Whether to also auto-link Magic Move & optimize camera transitions when animating multiple slides. */
  choreographTransitions?: boolean;
}

export interface AutoAnimateReport {
  slidesAnimated: number;
  elementsAnimated: number;
  drawOnCount: number;
  magicMovePairs: number;
  transitionsUpdated: number;
  maxStepOnFirstSlide: number;
}

export const AUTO_ANIMATE_STYLES: {
  id: AutoAnimateStyle;
  name: string;
  badge: string;
  description: string;
}[] = [
  {
    id: "editorial-sketch",
    name: "Editorial Sketch",
    badge: "✦",
    description:
      "Smart graph-aware draw-on arrows, tactile pops & balanced slide pacing",
  },
  {
    id: "whiteboard",
    name: "Whiteboard Ink",
    badge: "✎",
    description:
      "Hand-drawn ink replay — strokes, boxes & text sketch themselves live",
  },
  {
    id: "kinetic",
    name: "Kinetic Keynote",
    badge: "⚡",
    description:
      "Punchy pops, zooms, spins, Magic Move morphs & dramatic camera swoops",
  },
  {
    id: "calm",
    name: "Calm Minimal",
    badge: "◌",
    description:
      "Executive boardroom elegance — soft fades, wipes & smooth glides",
  },
];

export const AUTO_ANIMATE_INTENSITIES: {
  id: AutoAnimateIntensity;
  name: string;
  shortLabel: string;
  badge: string;
  description: string;
}[] = [
  {
    id: "minimal",
    name: "Whole Pop",
    shortLabel: "Pop All",
    badge: "⚡",
    description:
      "Whole diagram pops in all at once on slide entry — zero redraws, zero extra clicks",
  },
  {
    id: "light",
    name: "Grouped Light",
    shortLabel: "Light",
    badge: "◐",
    description:
      "Title first, then each connected diagram pops in together as one unit (1–2 clicks max)",
  },
  {
    id: "balanced",
    name: "Balanced",
    shortLabel: "Balanced",
    badge: "✦",
    description:
      "Smart 2–3 beat flow — arrows draw cleanly while grouped cards & labels land briskly",
  },
  {
    id: "cinematic",
    name: "Full Sketch",
    shortLabel: "Full",
    badge: "🎬",
    description:
      "Maximum drama — step-by-step graph waves, live ink draw-on strokes & bold camera arcs",
  },
];

interface ElementBox {
  el: NonDeletedExcalidrawElement;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  cx: number;
  cy: number;
  w: number;
  h: number;
  area: number;
}

const getBox = (el: NonDeletedExcalidrawElement): ElementBox => {
  let x1 = el.x;
  let y1 = el.y;
  let x2 = el.x + el.width;
  let y2 = el.y + el.height;
  if ((isLinearElement(el) || isFreeDrawElement(el)) && el.points.length > 0) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const pt of el.points) {
      if (pt[0] < minX) {
        minX = pt[0];
      }
      if (pt[1] < minY) {
        minY = pt[1];
      }
      if (pt[0] > maxX) {
        maxX = pt[0];
      }
      if (pt[1] > maxY) {
        maxY = pt[1];
      }
    }
    x1 = el.x + minX;
    y1 = el.y + minY;
    x2 = el.x + maxX;
    y2 = el.y + maxY;
  }
  const w = Math.max(1, x2 - x1);
  const h = Math.max(1, y2 - y1);
  return {
    el,
    x1,
    y1,
    x2,
    y2,
    cx: (x1 + x2) / 2,
    cy: (y1 + y2) / 2,
    w,
    h,
    area: w * h,
  };
};

const isContainedInside = (inner: ElementBox, outer: ElementBox): boolean => {
  if (inner.el.id === outer.el.id) {
    return false;
  }
  if (inner.area >= outer.area * 0.85) {
    return false;
  }
  const pad = 16;
  return (
    inner.cx >= outer.x1 - pad &&
    inner.cx <= outer.x2 + pad &&
    inner.cy >= outer.y1 - pad &&
    inner.cy <= outer.y2 + pad &&
    inner.x1 >= outer.x1 - 28 &&
    inner.x2 <= outer.x2 + 28 &&
    inner.y1 >= outer.y1 - 28 &&
    inner.y2 <= outer.y2 + 28
  );
};

const distanceToBox = (px: number, py: number, box: ElementBox): number => {
  const dx = Math.max(box.x1 - px, 0, px - box.x2);
  const dy = Math.max(box.y1 - py, 0, py - box.y2);
  return Math.hypot(dx, dy);
};

const boxGapDistance = (a: ElementBox, b: ElementBox): number => {
  const dx = Math.max(a.x1 - b.x2, b.x1 - a.x2, 0);
  const dy = Math.max(a.y1 - b.y2, b.y1 - a.y2, 0);
  return Math.hypot(dx, dy);
};

const getConnectorEndpoints = (el: ExcalidrawLinearElement) => {
  const pts = el.points;
  const start = pts[0] ?? [0, 0];
  const end = pts[pts.length - 1] ?? [el.width, el.height];
  return {
    sx: el.x + start[0],
    sy: el.y + start[1],
    ex: el.x + end[0],
    ey: el.y + end[1],
  };
};

const getElementLabelText = (
  el: NonDeletedExcalidrawElement,
  elementsMap: ElementsMap,
): string => {
  if (isTextElement(el)) {
    return el.text.trim();
  }
  const bound = getBoundTextElement(el, elementsMap);
  return bound?.text.trim() ?? "";
};

const normalizeMatchTokens = (text: string): string[] =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2);

const textSimilarity = (a: string, b: string): number => {
  if (!a || !b) {
    return 0;
  }
  if (a.toLowerCase() === b.toLowerCase()) {
    return 1;
  }
  const tokA = new Set(normalizeMatchTokens(a));
  const tokB = new Set(normalizeMatchTokens(b));
  if (!tokA.size || !tokB.size) {
    return 0;
  }
  let shared = 0;
  for (const t of tokA) {
    if (tokB.has(t)) {
      shared++;
    }
  }
  return shared / Math.min(tokA.size, tokB.size);
};

type SemanticRole =
  | "badge"
  | "hero-title"
  | "subtitle"
  | "title-rule"
  | "backdrop"
  | "connector"
  | "doodle"
  | "sticky"
  | "code-card"
  | "quote"
  | "node"
  | "text-body";

interface AnalyzedSlideResult {
  elementPatches: Map<string, ElementDeckCustomData>;
  drawOnCount: number;
  maxStep: number;
}

/**
 * Pure, graph-aware, layout-aware Automatica choreograph engine for a single slide.
 */
export const analyzeAndChoreographSlide = (
  slide: ResolvedSlide,
  elementsMap: ElementsMap,
  options: AutoAnimateOptions,
  magicLinkedIds: ReadonlySet<string> = new Set(),
): AnalyzedSlideResult => {
  const { style, pacing } = options;
  const intensity: AutoAnimateIntensity = options.intensity ?? "balanced";
  const maxBeats =
    options.maxBeats ??
    (intensity === "minimal"
      ? 0
      : intensity === "light"
      ? 2
      : intensity === "cinematic"
      ? 6
      : style === "calm"
      ? 2
      : 3);
  const frame = slide.frame;
  const frameArea = Math.max(1, frame.width * frame.height);

  // Filter to top-level user elements (skip bound text labels & master footers)
  const topLevel = slide.elements.filter(
    (el) =>
      !(el.type === "text" && el.containerId) &&
      !getElementDeckData(el).isMasterElement,
  );

  const patches = new Map<string, ElementDeckCustomData>();
  if (!topLevel.length) {
    return { elementPatches: patches, drawOnCount: 0, maxStep: 0 };
  }

  const boxes = new Map<string, ElementBox>();
  for (const el of topLevel) {
    boxes.set(el.id, getBox(el));
  }

  // --------------------------------------------------------------------------
  // Phase 1: Semantic Role Classification
  // --------------------------------------------------------------------------
  const roles = new Map<string, SemanticRole>();
  let heroTitleBox: ElementBox | null = null;
  let heroTitleFontSize = 0;

  // Identify primary headline (largest text in top 42% of slide)
  let bestTitleScore = -1;
  for (const el of topLevel) {
    if (!isTextElement(el)) {
      continue;
    }
    const b = boxes.get(el.id)!;
    const relY = (b.y1 - frame.y) / Math.max(1, frame.height);
    if (relY > 0.45) {
      continue;
    }
    const score = el.fontSize * (1.25 - relY);
    if (el.fontSize >= 28 && score > bestTitleScore) {
      bestTitleScore = score;
      heroTitleBox = b;
      heroTitleFontSize = el.fontSize;
    }
  }

  for (const el of topLevel) {
    const b = boxes.get(el.id)!;
    const relY = (b.y1 - frame.y) / Math.max(1, frame.height);
    const areaFrac = b.area / frameArea;

    if (heroTitleBox && el.id === heroTitleBox.el.id) {
      roles.set(el.id, "hero-title");
      continue;
    }

    if (isFreeDrawElement(el)) {
      roles.set(el.id, "doodle");
      continue;
    }

    if (isArrowElement(el) || isLinearElement(el)) {
      // Check if it's a decorative underline directly beneath the hero title
      const isHorizontal = b.w > b.h * 4;
      if (
        !isArrowElement(el) &&
        isHorizontal &&
        heroTitleBox &&
        Math.abs(b.y1 - heroTitleBox.y2) < 55
      ) {
        roles.set(el.id, "title-rule");
      } else {
        roles.set(el.id, "connector");
      }
      continue;
    }

    if (el.type === "stickynote") {
      roles.set(el.id, "sticky");
      continue;
    }

    if (isTextElement(el)) {
      if (el.text.trim() === "“" || el.text.trim() === "”" || el.fontSize >= 80) {
        roles.set(el.id, "quote");
      } else if (
        heroTitleBox &&
        b.y1 >= heroTitleBox.y1 &&
        b.y1 - heroTitleBox.y2 < 110 &&
        el.fontSize < heroTitleFontSize
      ) {
        roles.set(el.id, "subtitle");
      } else {
        roles.set(el.id, "text-body");
      }
      continue;
    }

    // Shapes / images / embeds
    if (
      relY < 0.22 &&
      b.h <= frame.height * 0.11 &&
      b.w <= frame.width * 0.36
    ) {
      roles.set(el.id, "badge");
    } else if (areaFrac > 0.36 && (el.type === "rectangle" || el.type === "ellipse")) {
      // Check if it's a code block (Cascadia/monospace bound text) vs pure backdrop
      const bound = getBoundTextElement(el, elementsMap);
      if (bound && (bound.fontFamily === 3 || bound.text.includes("{"))) {
        roles.set(el.id, "code-card");
      } else {
        roles.set(el.id, "backdrop");
      }
    } else {
      const bound = getBoundTextElement(el, elementsMap);
      if (bound && bound.fontFamily === 3 && bound.text.split("\n").length >= 3) {
        roles.set(el.id, "code-card");
      } else {
        roles.set(el.id, "node");
      }
    }
  }

  // --------------------------------------------------------------------------
  // Phase 2: Build Directed Graph + Containment + Excalidraw Groups
  // --------------------------------------------------------------------------
  const nodes = topLevel.filter((el) => {
    const r = roles.get(el.id);
    return (
      r !== "badge" &&
      r !== "hero-title" &&
      r !== "subtitle" &&
      r !== "title-rule" &&
      r !== "backdrop" &&
      r !== "connector" &&
      r !== "doodle"
    );
  });
  const nodeIds = new Set(nodes.map((n) => n.id));
  const connectors = topLevel.filter((el) => roles.get(el.id) === "connector");
  const doodles = topLevel.filter((el) => roles.get(el.id) === "doodle");

  // Detect spatial containment (e.g. icons/labels placed visually inside a card)
  const parentContainer = new Map<string, string>();
  const sortedByAreaDesc = [...nodes].sort(
    (a, b) => boxes.get(b.id)!.area - boxes.get(a.id)!.area,
  );
  for (const inner of nodes) {
    const innerBox = boxes.get(inner.id)!;
    // Smallest containing node wins
    let bestParent: ElementBox | null = null;
    for (const candidate of sortedByAreaDesc) {
      if (candidate.id === inner.id) {
        continue;
      }
      if (isTextElement(candidate)) {
        continue;
      }
      const outerBox = boxes.get(candidate.id)!;
      if (isContainedInside(innerBox, outerBox)) {
        if (!bestParent || outerBox.area < bestParent.area) {
          bestParent = outerBox;
        }
      }
    }
    if (bestParent) {
      parentContainer.set(inner.id, bestParent.el.id);
    }
  }

  const rootNodes = nodes.filter((n) => !parentContainer.has(n.id));
  const rootNodeIds = new Set(rootNodes.map((n) => n.id));

  // Resolve directed edges from connectors (formal bindings OR geometric endpoint proximity!)
  const outgoing = new Map<string, { to: string; connectorId: string }[]>();
  const inDegree = new Map<string, number>();
  const connectorEdges = new Map<string, { from: string | null; to: string | null }>();
  for (const n of rootNodes) {
    outgoing.set(n.id, []);
    inDegree.set(n.id, 0);
  }

  const resolveEndpointNode = (
    boundId: string | undefined,
    px: number,
    py: number,
  ): string | null => {
    if (boundId) {
      const lifted = parentContainer.get(boundId) ?? boundId;
      if (rootNodeIds.has(lifted)) {
        return lifted;
      }
    }
    // Geometric proximity fallback (within 75px of a node perimeter)
    let closestId: string | null = null;
    let closestDist = 75;
    for (const n of rootNodes) {
      const d = distanceToBox(px, py, boxes.get(n.id)!);
      if (d < closestDist) {
        closestDist = d;
        closestId = n.id;
      }
    }
    return closestId;
  };

  for (const conn of connectors) {
    if (!isLinearElement(conn)) {
      continue;
    }
    const { sx, sy, ex, ey } = getConnectorEndpoints(conn);
    const startBound = isArrowElement(conn)
      ? conn.startBinding?.elementId
      : undefined;
    const endBound = isArrowElement(conn)
      ? conn.endBinding?.elementId
      : undefined;
    const fromId = resolveEndpointNode(startBound, sx, sy);
    const toId = resolveEndpointNode(endBound, ex, ey);
    connectorEdges.set(conn.id, { from: fromId, to: toId });

    if (fromId && toId && fromId !== toId) {
      outgoing.get(fromId)?.push({ to: toId, connectorId: conn.id });
      inDegree.set(toId, (inDegree.get(toId) ?? 0) + 1);
    }
  }

  // --------------------------------------------------------------------------
  // Phase 3: Compute Logical Reveal Wave (Graph Depth OR Spatial Reading Order)
  // --------------------------------------------------------------------------
  const totalGraphEdges = [...outgoing.values()].reduce(
    (sum, list) => sum + list.length,
    0,
  );
  const waveOf = new Map<string, number>();

  // Header/hero elements always enter on Wave 0 (immediately as camera lands)
  for (const el of topLevel) {
    const r = roles.get(el.id);
    if (
      r === "badge" ||
      r === "hero-title" ||
      r === "subtitle" ||
      r === "title-rule" ||
      r === "backdrop" ||
      r === "quote"
    ) {
      waveOf.set(el.id, 0);
    }
  }

  // Magic-Move-linked elements on this slide MUST sit at Step 0 so they morph cleanly on entry!
  for (const id of magicLinkedIds) {
    if (boxes.has(id)) {
      waveOf.set(id, 0);
    }
  }

  const remainingRoots = rootNodes.filter((n) => !waveOf.has(n.id));

  // --------------------------------------------------------------------------
  // Fast Path A: MINIMAL ("Whole Pop") — whole slide/diagram pops in at once!
  // Zero per-element redrawing, zero extra click beats.
  // --------------------------------------------------------------------------
  if (intensity === "minimal") {
    const wholeEntrance: ElementEntranceEffect =
      style === "calm" ? "fade" : style === "kinetic" ? "zoom" : "pop";
    const wholeDuration = style === "calm" ? 380 : 360;

    for (const el of topLevel) {
      const role = roles.get(el.id) ?? "node";
      const isHeader =
        role === "badge" ||
        role === "hero-title" ||
        role === "subtitle" ||
        role === "title-rule" ||
        role === "backdrop" ||
        role === "quote";
      const entrance: ElementEntranceEffect = magicLinkedIds.has(el.id)
        ? "none"
        : isHeader
        ? style === "calm"
          ? "fade"
          : "slide-up"
        : wholeEntrance;
      const delay = entrance === "none" ? 0 : isHeader ? 0 : 75;
      const existing = getElementDeckData(el);
      patches.set(el.id, {
        ...existing,
        step: 0,
        entrance,
        duration: entrance === "none" ? 0 : wholeDuration,
        delay,
      });
      const bound = getBoundTextElement(el, elementsMap);
      if (bound) {
        patches.set(bound.id, {
          ...getElementDeckData(bound),
          step: 0,
          entrance,
          duration: entrance === "none" ? 0 : wholeDuration,
          delay,
        });
      }
    }

    return { elementPatches: patches, drawOnCount: 0, maxStep: 0 };
  }

  // --------------------------------------------------------------------------
  // Fast Path B: LIGHT ("Grouped Light") — cluster connected diagrams into
  // cohesive islands so each whole diagram pops in TOGETHER as one single unit!
  // --------------------------------------------------------------------------
  if (intensity === "light") {
    const adj = new Map<string, Set<string>>();
    for (const n of remainingRoots) {
      adj.set(n.id, new Set());
    }

    // 1. Connect via directed connectors (undirected for island grouping)
    for (const edge of connectorEdges.values()) {
      if (edge.from && edge.to && adj.has(edge.from) && adj.has(edge.to)) {
        adj.get(edge.from)!.add(edge.to);
        adj.get(edge.to)!.add(edge.from);
      }
    }

    // 2. Connect via shared Excalidraw groupIds OR close spatial proximity (<= 95px gap)
    for (let i = 0; i < remainingRoots.length; i++) {
      const a = remainingRoots[i];
      const boxA = boxes.get(a.id)!;
      for (let j = i + 1; j < remainingRoots.length; j++) {
        const b = remainingRoots[j];
        const sharedGroup = a.groupIds.some((g) => b.groupIds.includes(g));
        const nearby = boxGapDistance(boxA, boxes.get(b.id)!) <= 95;
        if (sharedGroup || nearby) {
          adj.get(a.id)!.add(b.id);
          adj.get(b.id)!.add(a.id);
        }
      }
    }

    // Extract connected diagram islands
    const seen = new Set<string>();
    const islands: NonDeletedExcalidrawElement[][] = [];
    for (const n of remainingRoots) {
      if (seen.has(n.id)) {
        continue;
      }
      const comp: NonDeletedExcalidrawElement[] = [];
      const stack = [n.id];
      seen.add(n.id);
      while (stack.length) {
        const cur = stack.pop()!;
        const found = remainingRoots.find((r) => r.id === cur);
        if (found) {
          comp.push(found);
        }
        for (const nxt of adj.get(cur) ?? []) {
          if (!seen.has(nxt)) {
            seen.add(nxt);
            stack.push(nxt);
          }
        }
      }
      islands.push(comp);
    }

    // Sort islands left-to-right / top-to-bottom by bounding center (strictly transitive)
    islands.sort((a, b) => {
      const avgXa = a.reduce((s, el) => s + boxes.get(el.id)!.cx, 0) / a.length;
      const avgXb = b.reduce((s, el) => s + boxes.get(el.id)!.cx, 0) / b.length;
      const avgYa = a.reduce((s, el) => s + boxes.get(el.id)!.cy, 0) / a.length;
      const avgYb = b.reduce((s, el) => s + boxes.get(el.id)!.cy, 0) / b.length;
      const rowA = Math.floor(avgYa / 180);
      const rowB = Math.floor(avgYb / 180);
      return rowA !== rowB ? rowA - rowB : avgXa - avgXb;
    });

    // Assign each diagram island ONE unified beat (max 2 beats total!)
    islands.forEach((island, idx) => {
      const beat = Math.min(maxBeats, idx + 1);
      for (const node of island) {
        waveOf.set(node.id, beat);
      }
    });

    // Contained children, connectors & doodles inherit their island's beat
    for (const [childId, parentId] of parentContainer.entries()) {
      waveOf.set(childId, waveOf.get(parentId) ?? 1);
    }
    for (const conn of connectors) {
      const edge = connectorEdges.get(conn.id);
      const w =
        (edge?.from && waveOf.get(edge.from)) ||
        (edge?.to && waveOf.get(edge.to)) ||
        1;
      waveOf.set(conn.id, w);
    }
    for (const doodle of doodles) {
      const db = boxes.get(doodle.id)!;
      let nearestWave = 1;
      let bestDist = Infinity;
      for (const n of rootNodes) {
        const d = distanceToBox(db.cx, db.cy, boxes.get(n.id)!);
        if (d < bestDist) {
          bestDist = d;
          nearestWave = waveOf.get(n.id) ?? 1;
        }
      }
      waveOf.set(doodle.id, nearestWave);
    }

    const unitEntrance: ElementEntranceEffect =
      style === "calm" ? "fade" : style === "kinetic" ? "zoom" : "pop";
    const unitDuration = style === "calm" ? 420 : 400;
    let lightMaxStep = 0;

    for (const el of topLevel) {
      const role = roles.get(el.id) ?? "node";
      const rawWave = waveOf.get(el.id) ?? 0;
      const step = pacing === "auto-cascade" ? 0 : rawWave;
      if (step > lightMaxStep) {
        lightMaxStep = step;
      }
      const isHeader = rawWave === 0;
      const entrance: ElementEntranceEffect = magicLinkedIds.has(el.id)
        ? "none"
        : isHeader
        ? role === "backdrop" || style === "calm" || role === "subtitle"
          ? "fade"
          : "slide-up"
        : unitEntrance;
      // Within each diagram island, EVERY shape & arrow pops in TOGETHER (0ms internal delay)!
      const delay =
        entrance === "none"
          ? 0
          : pacing === "auto-cascade"
          ? rawWave * 220
          : 0;
      const existing = getElementDeckData(el);
      patches.set(el.id, {
        ...existing,
        step,
        entrance,
        duration: entrance === "none" ? 0 : unitDuration,
        delay,
      });
      const bound = getBoundTextElement(el, elementsMap);
      if (bound) {
        patches.set(bound.id, {
          ...getElementDeckData(bound),
          step,
          entrance,
          duration: entrance === "none" ? 0 : unitDuration,
          delay,
        });
      }
    }

    return { elementPatches: patches, drawOnCount: 0, maxStep: lightMaxStep };
  }

  if (totalGraphEdges >= 1 && remainingRoots.length > 0) {
    // Topological BFS wave assignment from graph sources (or Magic Move roots)!
    const queue: string[] = [];
    const visited = new Set<string>();

    // Seed with Magic-Move-linked root nodes at wave 0 first
    for (const n of rootNodes) {
      if (waveOf.get(n.id) === 0) {
        queue.push(n.id);
        visited.add(n.id);
      }
    }

    // Seed graph roots (inDegree === 0) sorted left-to-right / top-to-bottom
    const zeroIn = remainingRoots
      .filter((n) => (inDegree.get(n.id) ?? 0) === 0)
      .sort((a, b) => {
        const ba = boxes.get(a.id)!;
        const bb = boxes.get(b.id)!;
        return ba.cx - bb.cx || ba.cy - bb.cy;
      });

    const hasMagicRoots = queue.length > 0;
    for (const n of zeroIn) {
      waveOf.set(n.id, hasMagicRoots ? 1 : 0);
      queue.push(n.id);
      visited.add(n.id);
    }

    // BFS propagation along directed arrows
    let head = 0;
    while (head < queue.length) {
      const curr = queue[head++];
      const currWave = waveOf.get(curr) ?? 0;
      for (const edge of outgoing.get(curr) ?? []) {
        const nextWave = currWave + 1;
        const prev = waveOf.get(edge.to);
        if (!visited.has(edge.to)) {
          visited.add(edge.to);
          waveOf.set(edge.to, nextWave);
          queue.push(edge.to);
        } else if (prev !== undefined && nextWave > prev && nextWave <= 6) {
          // Keep acyclic longest-path feel without runaway cycles
          waveOf.set(edge.to, nextWave);
        }
      }
    }

    // Assign any disconnected leftover nodes by strictly transitive spatial reading order
    const unvisited = remainingRoots
      .filter((n) => !waveOf.has(n.id))
      .sort((a, b) => {
        const ba = boxes.get(a.id)!;
        const bb = boxes.get(b.id)!;
        const rowA = Math.floor(ba.cy / 140);
        const rowB = Math.floor(bb.cy / 140);
        return rowA !== rowB ? rowA - rowB : ba.cx - bb.cx;
      });
    const maxAssigned = Math.max(0, ...waveOf.values());
    unvisited.forEach((n, idx) => {
      waveOf.set(n.id, maxAssigned + (idx === 0 && maxAssigned === 0 ? 1 : 1));
    });
  } else if (remainingRoots.length > 0) {
    // Spatial Cluster & Reading-Order Sequencing (Cards, Columns, Timelines, Bullets!)
    // Detect whether primary flow is horizontal (columns/cards) or vertical (stacked bullets)
    const xs = remainingRoots.map((n) => boxes.get(n.id)!.cx);
    const ys = remainingRoots.map((n) => boxes.get(n.id)!.cy);
    const spanX = Math.max(...xs) - Math.min(...xs);
    const spanY = Math.max(...ys) - Math.min(...ys);
    const isHorizontalFlow = spanX > spanY * 1.15;

    const ordered = [...remainingRoots].sort((a, b) => {
      const ba = boxes.get(a.id)!;
      const bb = boxes.get(b.id)!;
      if (isHorizontalFlow) {
        const colA = Math.floor(ba.cx / 110);
        const colB = Math.floor(bb.cx / 110);
        return colA !== colB ? colA - colB : ba.cy - bb.cy;
      }
      const rowA = Math.floor(ba.cy / 90);
      const rowB = Math.floor(bb.cy / 90);
      return rowA !== rowB ? rowA - rowB : ba.cx - bb.cx;
    });

    // Respect shared Excalidraw groupIds (grouped elements share a beat!)
    const groupWave = new Map<string, number>();
    let nextBeat = ordered.length === 1 ? 0 : 1;

    // Cover slides (<= 3 decorative elements total, no dense content) animate on entry (wave 0)!
    const isCoverLike =
      heroTitleBox !== null &&
      heroTitleFontSize >= 48 &&
      ordered.length <= 4 &&
      totalGraphEdges === 0;

    for (const n of ordered) {
      const primaryGroup = n.groupIds[0];
      if (primaryGroup && groupWave.has(primaryGroup)) {
        waveOf.set(n.id, groupWave.get(primaryGroup)!);
        continue;
      }
      const assigned = isCoverLike ? 0 : nextBeat;
      waveOf.set(n.id, assigned);
      if (primaryGroup) {
        groupWave.set(primaryGroup, assigned);
      }
      if (!isCoverLike) {
        nextBeat++;
      }
    }
  }

  // Inherit wave for spatially contained children (icons/sub-labels inside cards)
  for (const [childId, parentId] of parentContainer.entries()) {
    waveOf.set(childId, waveOf.get(parentId) ?? 0);
  }

  // Assign connectors to the wave of their DESTINATION node so the arrow draws right into it!
  for (const conn of connectors) {
    const edge = connectorEdges.get(conn.id);
    if (edge?.to && waveOf.has(edge.to)) {
      waveOf.set(conn.id, waveOf.get(edge.to)!);
    } else if (edge?.from && waveOf.has(edge.from)) {
      waveOf.set(conn.id, waveOf.get(edge.from)!);
    } else {
      waveOf.set(conn.id, 1);
    }
  }

  // Assign doodles/annotations to their nearest element's wave!
  for (const doodle of doodles) {
    const db = boxes.get(doodle.id)!;
    let nearestWave = 1;
    let bestDist = Infinity;
    for (const n of rootNodes) {
      const d = distanceToBox(db.cx, db.cy, boxes.get(n.id)!);
      if (d < bestDist) {
        bestDist = d;
        nearestWave = waveOf.get(n.id) ?? 1;
      }
    }
    waveOf.set(doodle.id, nearestWave);
  }

  // --------------------------------------------------------------------------
  // Phase 4: Compress Waves into Clean Presentation Beats (never > maxBeats!)
  // --------------------------------------------------------------------------
  const distinctNonZero = [...new Set([...waveOf.values()].filter((w) => w > 0))].sort(
    (a, b) => a - b,
  );
  const compressedWave = new Map<number, number>();
  compressedWave.set(0, 0);
  distinctNonZero.forEach((rawWave, idx) => {
    if (distinctNonZero.length <= maxBeats) {
      compressedWave.set(rawWave, idx + 1);
    } else {
      const bucket = Math.min(
        maxBeats,
        Math.floor((idx / distinctNonZero.length) * maxBeats) + 1,
      );
      compressedWave.set(rawWave, bucket);
    }
  });

  // Group elements by final step to compute buttery micro-stagger delays!
  const stepBuckets = new Map<number, NonDeletedExcalidrawElement[]>();
  for (const el of topLevel) {
    const rawW = waveOf.get(el.id) ?? 0;
    const finalStep =
      pacing === "auto-cascade" ? 0 : (compressedWave.get(rawW) ?? 0);
    const list = stepBuckets.get(finalStep) ?? [];
    list.push(el);
    stepBuckets.set(finalStep, list);
  }

  // --------------------------------------------------------------------------
  // Phase 5: Pick Signature Motion Effect, Duration & Stagger Delay per Element
  // --------------------------------------------------------------------------
  const pickEffect = (
    el: NonDeletedExcalidrawElement,
    role: SemanticRole,
    indexInStep: number,
  ): { entrance: ElementEntranceEffect; duration: number } => {
    const b = boxes.get(el.id)!;
    const relX = (b.cx - frame.x) / Math.max(1, frame.width);

    // Magic-move elements stay clean on entry (no competing entrance bounce!)
    if (magicLinkedIds.has(el.id)) {
      return { entrance: "none", duration: 0 };
    }

    if (role === "title-rule" || role === "doodle") {
      return {
        entrance: "draw-on",
        duration: style === "kinetic" ? 480 : 640,
      };
    }

    if (role === "connector") {
      return {
        entrance: style === "calm" ? "wipe-right" : "draw-on",
        duration: style === "kinetic" ? 460 : 620,
      };
    }

    if (role === "backdrop") {
      return { entrance: "fade", duration: 420 };
    }

    if (role === "badge") {
      return {
        entrance: style === "calm" ? "fade" : "pop",
        duration: 420,
      };
    }

    if (role === "hero-title") {
      if (style === "whiteboard") {
        return { entrance: "draw-on", duration: 760 };
      }
      if (style === "calm") {
        return { entrance: "fade", duration: 480 };
      }
      return { entrance: "slide-up", duration: 520 };
    }

    if (role === "subtitle") {
      return {
        entrance: style === "whiteboard" ? "wipe-right" : "fade",
        duration: 460,
      };
    }

    if (role === "quote") {
      return {
        entrance: style === "calm" ? "fade" : "draw-on",
        duration: 820,
      };
    }

    if (role === "sticky") {
      return {
        entrance: style === "calm" ? "fade" : style === "kinetic" ? "spin-in" : "pop",
        duration: 480,
      };
    }

    if (role === "code-card") {
      return {
        entrance: style === "kinetic" ? "zoom" : "fade",
        duration: 480,
      };
    }

    // Primary content nodes & text blocks — vary tastefully by style & geometry!
    switch (style) {
      case "whiteboard":
        return {
          entrance: el.type === "image" ? "fade" : "draw-on",
          duration: isTextElement(el) ? 620 : 680,
        };

      case "kinetic": {
        if (el.type === "ellipse" || el.type === "diamond") {
          return { entrance: indexInStep % 2 === 0 ? "pop" : "spin-in", duration: 460 };
        }
        if (relX < 0.34) {
          return { entrance: "slide-right", duration: 440 };
        }
        if (relX > 0.66) {
          return { entrance: "slide-left", duration: 440 };
        }
        return { entrance: "zoom", duration: 450 };
      }

      case "calm": {
        if (isTextElement(el)) {
          return { entrance: "fade", duration: 460 };
        }
        return {
          entrance: indexInStep % 2 === 0 ? "fade" : "slide-up",
          duration: 500,
        };
      }

      case "editorial-sketch":
      default: {
        if (el.type === "diamond" || el.type === "ellipse") {
          return { entrance: "pop", duration: 480 };
        }
        if (
          intensity === "cinematic" &&
          el.type === "rectangle" &&
          el.fillStyle === "hachure"
        ) {
          return { entrance: "draw-on", duration: 640 };
        }
        if (el.type === "rectangle") {
          if (relX < 0.36 && b.w < frame.width * 0.5) {
            return { entrance: "slide-right", duration: 460 };
          }
          if (relX > 0.64 && b.w < frame.width * 0.5) {
            return { entrance: "slide-left", duration: 460 };
          }
          return { entrance: "slide-up", duration: 480 };
        }
        if (isTextElement(el)) {
          return { entrance: "slide-up", duration: 460 };
        }
        return { entrance: "pop", duration: 480 };
      }
    }
  };

  let drawOnCount = 0;
  let maxStep = 0;

  for (const [step, bucket] of stepBuckets.entries()) {
    if (step > maxStep) {
      maxStep = step;
    }

    // Order elements within a beat so connectors draw BEFORE destination nodes land,
    // headers appear before subtitles, and cards appear before inner details!
    const rolePriority = (el: NonDeletedExcalidrawElement): number => {
      const r = roles.get(el.id) ?? "node";
      if (r === "backdrop") {
        return 0;
      }
      if (r === "badge") {
        return 1;
      }
      if (r === "hero-title" || r === "quote") {
        return 2;
      }
      if (r === "title-rule") {
        return 3;
      }
      if (r === "subtitle") {
        return 4;
      }
      if (r === "connector") {
        return 5;
      }
      if (parentContainer.has(el.id)) {
        return 8;
      }
      if (r === "doodle") {
        return 9;
      }
      return 6;
    };

    bucket.sort((a, b) => {
      // In auto-cascade mode, preserve original logical wave ordering!
      if (pacing === "auto-cascade") {
        const wa = waveOf.get(a.id) ?? 0;
        const wb = waveOf.get(b.id) ?? 0;
        if (wa !== wb) {
          return wa - wb;
        }
      }
      const pa = rolePriority(a);
      const pb = rolePriority(b);
      if (pa !== pb) {
        return pa - pb;
      }
      return boxes.get(a.id)!.cx - boxes.get(b.id)!.cx;
    });

    const staggerStep =
      pacing === "auto-cascade"
        ? intensity === "balanced"
          ? 125
          : style === "kinetic"
          ? 125
          : 170
        : intensity === "balanced"
        ? 70
        : style === "kinetic"
        ? 75
        : 105;

    bucket.forEach((el, idx) => {
      const role = roles.get(el.id) ?? "node";
      const { entrance, duration } = pickEffect(el, role, idx);
      if (entrance === "draw-on") {
        drawOnCount++;
      }

      // If a node has an incoming connector in this exact same beat, delay the node
      // slightly so the arrow draws right into it before it pops!
      const hasSameBeatIncomingArrow =
        role === "node" &&
        bucket.some(
          (other) =>
            roles.get(other.id) === "connector" &&
            connectorEdges.get(other.id)?.to === el.id,
        );

      const baseDelay = idx * staggerStep + (hasSameBeatIncomingArrow ? 180 : 0);
      const existing = getElementDeckData(el);

      const nextMeta: ElementDeckCustomData = {
        ...existing,
        step,
        entrance,
        duration,
        delay: entrance === "none" ? 0 : Math.min(baseDelay, 2400),
      };
      patches.set(el.id, nextMeta);

      // Keep bound text metadata synchronized cleanly
      const bound = getBoundTextElement(el, elementsMap);
      if (bound) {
        patches.set(bound.id, {
          ...getElementDeckData(bound),
          step,
          entrance,
          duration,
          delay: nextMeta.delay,
        });
      }
    });
  }

  return { elementPatches: patches, drawOnCount, maxStep };
};

/**
 * Runs the Automatica Animator on either a single slide or the entire deck!
 * - Auto-discovers cross-slide Magic Move pairs (when animating the whole deck)
 * - Auto-choreographs spatial camera arcs & transitions
 * - Intelligently sequences build steps, draw-on graph arrows, and micro-staggers
 * - Commits as a single atomic Excalidraw undoable transaction (Cmd+Z reverts cleanly!)
 */
export const runAutomaticaAnimator = (
  api: ExcalidrawImperativeAPI,
  settings: DeckSettings,
  options: AutoAnimateOptions,
  targetSlideId?: string,
): AutoAnimateReport => {
  const elements = api.getSceneElements();
  const elementsMap = new Map(
    elements.map((el) => [el.id, el]),
  ) as ElementsMap;
  const allSlides = resolveSlides(elements, settings);

  if (!allSlides.length) {
    return {
      slidesAnimated: 0,
      elementsAnimated: 0,
      drawOnCount: 0,
      magicMovePairs: 0,
      transitionsUpdated: 0,
      maxStepOnFirstSlide: 0,
    };
  }

  const targetSlides = targetSlideId
    ? allSlides.filter((s) => s.id === targetSlideId)
    : allSlides;

  const elementPatches = new Map<string, ElementDeckCustomData>();
  const slidePatches = new Map<string, Partial<SlideCustomData>>();
  const magicLinkedBySlide = new Map<string, Set<string>>();
  let magicMovePairs = 0;
  let transitionsUpdated = 0;

  // --------------------------------------------------------------------------
  // Cross-Slide Intelligence: Auto-Link Magic Move & Camera Transitions!
  // --------------------------------------------------------------------------
  if (!targetSlideId && options.choreographTransitions !== false && allSlides.length > 1) {
    for (let i = 0; i < allSlides.length - 1; i++) {
      const slideA = allSlides[i];
      const slideB = allSlides[i + 1];

      const candA = slideA.elements.filter(
        (el) =>
          !(el.type === "text" && el.containerId) &&
          !getElementDeckData(el).isMasterElement &&
          !isLinearElement(el),
      );
      const candB = slideB.elements.filter(
        (el) =>
          !(el.type === "text" && el.containerId) &&
          !getElementDeckData(el).isMasterElement &&
          !isLinearElement(el),
      );

      const usedB = new Set<string>();
      let pairCountForEdge = 0;

      for (const elA of candA) {
        const existingMagicA = getElementDeckData(elA).magicId;
        const labelA = getElementLabelText(elA, elementsMap);

        let matchB: NonDeletedExcalidrawElement | undefined;
        if (existingMagicA) {
          matchB = candB.find(
            (b) => !usedB.has(b.id) && getElementDeckData(b).magicId === existingMagicA,
          );
        }
        if (!matchB && labelA) {
          let bestScore = 0.55;
          for (const b of candB) {
            if (usedB.has(b.id) || b.type !== elA.type) {
              continue;
            }
            const sim = textSimilarity(labelA, getElementLabelText(b, elementsMap));
            if (sim > bestScore) {
              bestScore = sim;
              matchB = b;
            }
          }
        }

        if (matchB) {
          usedB.add(matchB.id);
          const sharedId =
            existingMagicA ||
            getElementDeckData(matchB).magicId ||
            `auto-mm-${elA.id.slice(0, 6)}`;

          const prevA = elementPatches.get(elA.id) ?? getElementDeckData(elA);
          const prevB = elementPatches.get(matchB.id) ?? getElementDeckData(matchB);
          elementPatches.set(elA.id, { ...prevA, magicId: sharedId });
          elementPatches.set(matchB.id, { ...prevB, magicId: sharedId });

          const setB = magicLinkedBySlide.get(slideB.id) ?? new Set<string>();
          setB.add(matchB.id);
          magicLinkedBySlide.set(slideB.id, setB);

          pairCountForEdge++;
          magicMovePairs++;
        }
      }

      // Compute smart spatial camera transition for Slide B based on geometry + pairs!
      const dx = slideB.frame.x - slideA.frame.x;
      const dy = slideB.frame.y - slideA.frame.y;
      const dist = Math.hypot(dx, dy);
      const sizeRatio =
        (slideB.frame.width * slideB.frame.height) /
        Math.max(1, slideA.frame.width * slideA.frame.height);

      let transition: SlideTransitionType;
      let flightArc = 0.36;
      let duration = 760;
      let easing: SlideCustomData["easing"] = "expo-out";

      const intensity = options.intensity ?? "balanced";
      if (pairCountForEdge >= 2) {
        transition = "magic-move";
        flightArc = 0.16;
        duration = options.style === "kinetic" ? 860 : 980;
        easing = "ease-in-out";
      } else if (intensity === "minimal") {
        transition = "spatial-glide";
        flightArc = 0.06;
        duration = 560;
        easing = "expo-out";
      } else if (intensity === "light") {
        transition = "spatial-glide";
        flightArc = 0.14;
        duration = 640;
        easing = "expo-out";
      } else if (sizeRatio < 0.7 || sizeRatio > 1.4) {
        transition = "zoom-dive";
        flightArc = 0.58;
        duration = 880;
        easing = "expo-out";
      } else if (options.style === "calm") {
        transition = "spatial-glide";
        flightArc = 0.08;
        duration = 680;
        easing = "ease-in-out";
      } else if (Math.abs(dy) < 120 && dist < slideA.frame.width * 1.45) {
        transition = options.style === "kinetic" ? "spatial-swoop" : "spatial-glide";
        flightArc = options.style === "kinetic" ? 0.34 : 0.12;
        duration = 680;
        easing = "expo-out";
      } else {
        transition = "spatial-swoop";
        flightArc = Math.min(0.56, 0.28 + (dist / 4000) * 0.25);
        duration = options.style === "kinetic" ? 740 : 840;
        easing = "expo-out";
      }

      slidePatches.set(slideB.id, {
        transition,
        flightArc,
        transitionDuration: duration,
        easing,
      });
      transitionsUpdated++;
    }
  }

  // --------------------------------------------------------------------------
  // Per-Slide Intelligent Choreography
  // --------------------------------------------------------------------------
  let totalDrawOn = 0;
  let firstMaxStep = 0;

  targetSlides.forEach((slide, idx) => {
    // Also respect any existing magicIds on this slide so they stay at Step 0
    const linked = new Set(magicLinkedBySlide.get(slide.id) ?? []);
    if (slide.data.transition === "magic-move") {
      for (const el of slide.elements) {
        if (getElementDeckData(el).magicId) {
          linked.add(el.id);
        }
      }
    }

    const result = analyzeAndChoreographSlide(
      slide,
      elementsMap,
      options,
      linked,
    );
    totalDrawOn += result.drawOnCount;
    if (idx === 0) {
      firstMaxStep = result.maxStep;
    }

    for (const [elId, patch] of result.elementPatches.entries()) {
      const mergedMagic = elementPatches.get(elId)?.magicId;
      elementPatches.set(elId, {
        ...patch,
        ...(mergedMagic ? { magicId: mergedMagic } : {}),
      });
    }
  });

  // Apply all updates atomically in one undoable Excalidraw scene commit!
  // Always lock canonical slide `order: slide.index` onto EVERY frame so
  // patching transitions can NEVER reset order to 0 or reshuffle slides!
  const slideOrderMap = new Map(allSlides.map((s) => [s.id, s.index]));
  const nextElements: ExcalidrawElement[] = elements.map((el) => {
    if (isFrameLikeElement(el)) {
      const sPatch = slidePatches.get(el.id);
      const canonicalOrder = slideOrderMap.get(el.id);
      const existing = getSlideCustomData(el) ?? {};
      const needsOrderLock =
        canonicalOrder !== undefined && existing.order !== canonicalOrder;
      if (!sPatch && !needsOrderLock) {
        return el;
      }
      return {
        ...el,
        customData: {
          ...el.customData,
          excalideck: {
            ...DEFAULT_SLIDE_DATA,
            ...existing,
            ...(canonicalOrder !== undefined ? { order: canonicalOrder } : {}),
            ...(sPatch ?? {}),
            isSlide: true,
          },
        },
        version: el.version + 1,
        versionNonce: Math.floor(Math.random() * 2 ** 31),
      };
    }

    const ePatch = elementPatches.get(el.id);
    if (!ePatch) {
      return el;
    }
    return {
      ...el,
      customData: {
        ...el.customData,
        excalideck: ePatch,
      },
      version: el.version + 1,
      versionNonce: Math.floor(Math.random() * 2 ** 31),
    };
  });

  api.updateScene({
    elements: syncInvalidIndices(nextElements as OrderedExcalidrawElement[]),
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  });

  return {
    slidesAnimated: targetSlides.length,
    elementsAnimated: elementPatches.size,
    drawOnCount: totalDrawOn,
    magicMovePairs,
    transitionsUpdated,
    maxStepOnFirstSlide: firstMaxStep,
  };
};

/**
 * Clears build steps & entrance animations on a single slide or the whole deck
 * (preserving Magic Move IDs if requested, or clearing everything cleanly).
 */
export const clearSlideAnimations = (
  api: ExcalidrawImperativeAPI,
  targetSlideId?: string,
) => {
  const elements = api.getSceneElements();
  const nextElements = elements.map((el) => {
    if (isFrameLikeElement(el)) {
      return el;
    }
    if (targetSlideId && el.frameId !== targetSlideId) {
      return el;
    }
    const existing = getElementDeckData(el);
    if (!existing.step && (!existing.entrance || existing.entrance === "none")) {
      return el;
    }
    return {
      ...el,
      customData: {
        ...el.customData,
        excalideck: {
          ...existing,
          step: 0,
          entrance: "none",
          delay: 0,
        } satisfies ElementDeckCustomData,
      },
      version: el.version + 1,
      versionNonce: Math.floor(Math.random() * 2 ** 31),
    };
  });

  api.updateScene({
    elements: syncInvalidIndices(nextElements as OrderedExcalidrawElement[]),
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  });
};
