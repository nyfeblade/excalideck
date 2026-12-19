import {
  getBoundTextElement,
  isArrowElement,
  isFrameLikeElement,
  isFreeDrawElement,
  isLinearElement,
  isTextElement,
} from "@excalidraw/element";

import type {
  ElementsMap,
  ExcalidrawElement,
  NonDeletedExcalidrawElement,
} from "@excalidraw/element/types";

import { resolveSlides } from "./deckEngine";
import {
  getElementDeckData,
  getSlideCustomData,
  type DeckSettings,
  type ResolvedSlide,
} from "./types";

export type CheckSeverity = "error" | "warning" | "info";

export type CheckIssueCode =
  | "no-slides"
  | "empty-slide"
  | "duplicate-slide-order"
  | "overlapping-boxes"
  | "clipped-text"
  | "out-of-frame"
  | "text-too-small"
  | "step-gap"
  | "unmatched-magic-move";

export interface DeckCheckIssue {
  severity: CheckSeverity;
  code: CheckIssueCode;
  slideIndex: number;
  slideTitle: string;
  elementIds: string[];
  message: string;
  suggestion: string;
  metrics?: Record<string, number | string>;
}

export interface DeckCheckSlideSummary {
  index: number;
  id: string;
  title: string;
  elementCount: number;
  maxStep: number;
  transition: string;
  issueCount: number;
}

export interface DeckCheckReport {
  ok: boolean;
  summary: {
    slides: number;
    elements: number;
    errors: number;
    warnings: number;
    infos: number;
  };
  slides: DeckCheckSlideSummary[];
  issues: DeckCheckIssue[];
}

export interface DeckCheckOptions {
  /** Minimum overlap ratio (intersection / smaller box area) to flag (default 0.12) */
  minOverlapRatio?: number;
  /** Minimum overlap dimension in px along both axes (default 8) */
  minOverlapPx?: number;
  /** Tolerance outside slide frame bounds before flagging out-of-frame (default 6) */
  frameOverflowTolerancePx?: number;
  /** Minimum readable body font size in px (default 13) */
  minFontSizePx?: number;
  /** Treat warnings as failure in report.ok */
  strict?: boolean;
}

interface RectBox {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
  area: number;
}

const getElementRect = (el: NonDeletedExcalidrawElement): RectBox => {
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

  const w = Math.max(0, x2 - x1);
  const h = Math.max(0, y2 - y1);
  return {
    x1,
    y1,
    x2,
    y2,
    w,
    h,
    cx: (x1 + x2) / 2,
    cy: (y1 + y2) / 2,
    area: w * h,
  };
};

const isContainedWithin = (inner: RectBox, outer: RectBox): boolean => {
  if (inner.area <= 0 || outer.area <= 0) {
    return false;
  }
  if (inner.area >= outer.area * 0.85) {
    return false;
  }
  const pad = 12;
  return (
    inner.x1 >= outer.x1 - pad &&
    inner.x2 <= outer.x2 + pad &&
    inner.y1 >= outer.y1 - pad &&
    inner.y2 <= outer.y2 + pad
  );
};

const shortLabel = (
  el: ExcalidrawElement,
  elementsMap: ElementsMap,
): string => {
  if (isTextElement(el)) {
    const clean = el.text.replace(/\s+/g, " ").trim();
    return clean ? `"${clean.slice(0, 32)}${clean.length > 32 ? "…" : ""}"` : el.id;
  }
  const bound = getBoundTextElement(el, elementsMap);
  if (bound?.text.trim()) {
    const clean = bound.text.replace(/\s+/g, " ").trim();
    return `${el.type}("${clean.slice(0, 28)}${clean.length > 28 ? "…" : ""}")`;
  }
  return `${el.type}#${el.id.slice(0, 8)}`;
};

/**
 * Estimates rendered width/height of text inside a container (or standalone),
 * accounting for explicit line breaks, word wrapping, font family, and lineHeight.
 */
export const estimateTextMetrics = (
  text: string,
  fontSize: number,
  fontFamily: number | string,
  lineHeight: number,
  maxWidthPx?: number,
): {
  estimatedWidth: number;
  estimatedHeight: number;
  lineCount: number;
  longestUnbreakableWordPx: number;
} => {
  // Average glyph width factor relative to fontSize:
  // Cascadia (3) & Comic Shanns (8) are slightly wider monospace/display fonts;
  // Excalifont (5) & Nunito (6) average ~0.54–0.57em.
  const avgCharFactor =
    fontFamily === 3 ? 0.62 : fontFamily === 5 ? 0.56 : 0.54;
  const charW = fontSize * avgCharFactor;
  const rawLines = (text || "").replace(/\r\n/g, "\n").split("\n");

  let totalLines = 0;
  let maxLineWidth = 0;
  let longestUnbreakableWordPx = 0;

  for (const line of rawLines) {
    if (!line.length) {
      totalLines += 1;
      continue;
    }
    const words = line.split(/(\s+)/);
    for (const w of words) {
      if (w.trim().length > 0) {
        const wPx = w.length * charW;
        if (wPx > longestUnbreakableWordPx) {
          longestUnbreakableWordPx = wPx;
        }
      }
    }

    const linePx = line.length * charW;
    if (!maxWidthPx || maxWidthPx <= 0 || linePx <= maxWidthPx) {
      totalLines += 1;
      if (linePx > maxLineWidth) {
        maxLineWidth = linePx;
      }
    } else {
      // Simulate greedy word wrap
      let currentW = 0;
      let wrappedLines = 1;
      for (const token of line.split(/\s+/)) {
        const tokenW = token.length * charW;
        const spaceW = currentW > 0 ? charW : 0;
        if (currentW > 0 && currentW + spaceW + tokenW > maxWidthPx) {
          maxLineWidth = Math.max(maxLineWidth, currentW);
          wrappedLines += 1;
          currentW = tokenW;
        } else {
          currentW += spaceW + tokenW;
        }
      }
      maxLineWidth = Math.max(maxLineWidth, currentW);
      totalLines += wrappedLines;
    }
  }

  const effectiveLineHeight = fontSize * (lineHeight || 1.25);
  return {
    estimatedWidth: Math.round(maxLineWidth),
    estimatedHeight: Math.round(Math.max(1, totalLines) * effectiveLineHeight),
    lineCount: Math.max(1, totalLines),
    longestUnbreakableWordPx: Math.round(longestUnbreakableWordPx),
  };
};

const getContainerInnerPadding = (
  containerType: string,
  w: number,
  h: number,
): { availW: number; availH: number } => {
  // Excalidraw insets bound text inside shapes (diamonds & ellipses have smaller usable interior!)
  if (containerType === "diamond") {
    return { availW: Math.max(16, w * 0.62 - 12), availH: Math.max(16, h * 0.62 - 12) };
  }
  if (containerType === "ellipse") {
    return { availW: Math.max(16, w * 0.72 - 12), availH: Math.max(16, h * 0.72 - 12) };
  }
  return { availW: Math.max(16, w - 16), availH: Math.max(16, h - 14) };
};

/**
 * Checks an Excalideck scene for layout, typography, framing, and animation issues.
 * Runs completely headless (no browser/DOM needed) — ideal for CLI & AI agent workflows.
 */
export const checkDeckScene = (
  elements: readonly ExcalidrawElement[],
  settings?: DeckSettings,
  options: DeckCheckOptions = {},
): DeckCheckReport => {
  const minOverlapRatio = options.minOverlapRatio ?? 0.12;
  const minOverlapPx = options.minOverlapPx ?? 8;
  const frameTolerance = options.frameOverflowTolerancePx ?? 6;
  const minFontSize = options.minFontSizePx ?? 13;

  const nonDeleted = elements.filter(
    (el): el is NonDeletedExcalidrawElement => !el.isDeleted,
  );
  const elementsMap = new Map(
    nonDeleted.map((el) => [el.id, el]),
  ) as ElementsMap;

  const issues: DeckCheckIssue[] = [];
  const slides = resolveSlides(nonDeleted, settings);

  if (!slides.length) {
    issues.push({
      severity: "error",
      code: "no-slides",
      slideIndex: -1,
      slideTitle: "(deck)",
      elementIds: [],
      message: "Deck contains zero slide frames.",
      suggestion:
        "Add at least one frame element with customData.excalideck.isSlide = true, or separate slides in Markdown with `---`.",
    });
    return {
      ok: false,
      summary: {
        slides: 0,
        elements: nonDeleted.length,
        errors: 1,
        warnings: 0,
        infos: 0,
      },
      slides: [],
      issues,
    };
  }

  // Check duplicate explicit slide orders across frames
  const seenOrders = new Map<number, string[]>();
  for (const el of nonDeleted) {
    if (!isFrameLikeElement(el)) {
      continue;
    }
    const order = getSlideCustomData(el)?.order;
    if (typeof order === "number") {
      const list = seenOrders.get(order) ?? [];
      list.push(el.id);
      seenOrders.set(order, list);
    }
  }
  for (const [order, ids] of seenOrders.entries()) {
    if (ids.length > 1) {
      issues.push({
        severity: "warning",
        code: "duplicate-slide-order",
        slideIndex: order,
        slideTitle: `Order ${order}`,
        elementIds: ids,
        message: `${ids.length} slide frames share duplicate explicit order=${order}.`,
        suggestion:
          "Assign unique sequential `customData.excalideck.order` values (0, 1, 2, ...) to guarantee deterministic slide ordering.",
        metrics: { order, count: ids.length },
      });
    }
  }

  const issueCountBySlide = new Map<number, number>();
  const addIssue = (issue: DeckCheckIssue) => {
    issues.push(issue);
    if (issue.slideIndex >= 0) {
      issueCountBySlide.set(
        issue.slideIndex,
        (issueCountBySlide.get(issue.slideIndex) ?? 0) + 1,
      );
    }
  };

  for (let sIdx = 0; sIdx < slides.length; sIdx++) {
    const slide: ResolvedSlide = slides[sIdx];
    const frame = slide.frame;
    const frameRect = getElementRect(frame);
    const frameArea = Math.max(1, frameRect.area);

    const userElements = slide.elements.filter(
      (el) => !getElementDeckData(el).isMasterElement,
    );

    if (userElements.length === 0) {
      addIssue({
        severity: "warning",
        code: "empty-slide",
        slideIndex: sIdx,
        slideTitle: slide.title,
        elementIds: [frame.id],
        message: `Slide ${sIdx + 1} ("${slide.title}") has no content elements.`,
        suggestion:
          "Add visual elements inside this frame or remove the empty slide.",
      });
      continue;
    }

    // 1. Out-of-frame & clipped-text & text-too-small checks
    for (const el of userElements) {
      const isBoundLabel = isTextElement(el) && Boolean(el.containerId);

      // 1a. Bound text clipping inside container shape
      if (isTextElement(el) && el.containerId) {
        const container = elementsMap.get(el.containerId);
        if (container && !isLinearElement(container) && !isArrowElement(container)) {
          const { availW, availH } = getContainerInnerPadding(
            container.type,
            container.width,
            container.height,
          );
          const rawText = el.originalText || el.text || "";
          const est = estimateTextMetrics(
            rawText,
            el.fontSize,
            el.fontFamily,
            el.lineHeight || 1.25,
            availW,
          );
          const actualHeight = Math.max(el.height || 0, est.estimatedHeight);
          const actualWidth = Math.max(el.width || 0, est.estimatedWidth);

          const verticalOverflowPx = Math.round(actualHeight - availH);
          const horizontalWordOverflowPx = Math.round(
            est.longestUnbreakableWordPx - availW,
          );
          const recordedWidthOverflowPx = Math.round(actualWidth - container.width);

          if (verticalOverflowPx > 8) {
            addIssue({
              severity: "error",
              code: "clipped-text",
              slideIndex: sIdx,
              slideTitle: slide.title,
              elementIds: [container.id, el.id],
              message: `Clipped text in ${shortLabel(container, elementsMap)}: estimated text height (${actualHeight}px) exceeds container inner height (${Math.round(availH)}px) by ${verticalOverflowPx}px.`,
              suggestion:
                "Increase the box height, reduce fontSize, shorten copy, or split content across two slides.",
              metrics: {
                estimatedHeight: actualHeight,
                availableHeight: Math.round(availH),
                overflowPx: verticalOverflowPx,
                lineCount: est.lineCount,
              },
            });
          } else if (horizontalWordOverflowPx > 10 || recordedWidthOverflowPx > 10) {
            const overflowPx = Math.max(
              horizontalWordOverflowPx,
              recordedWidthOverflowPx,
            );
            addIssue({
              severity: "warning",
              code: "clipped-text",
              slideIndex: sIdx,
              slideTitle: slide.title,
              elementIds: [container.id, el.id],
              message: `Text may clip horizontally in ${shortLabel(container, elementsMap)} (overflow ~${overflowPx}px beyond ${Math.round(availW)}px width).`,
              suggestion:
                "Widen the container shape, shorten long words/identifiers, or decrease fontSize.",
              metrics: {
                availableWidth: Math.round(availW),
                overflowPx,
              },
            });
          }
        }
      }

      // 1b. Standalone text readability & bounding check
      if (isTextElement(el)) {
        if (el.fontSize < minFontSize) {
          addIssue({
            severity: "warning",
            code: "text-too-small",
            slideIndex: sIdx,
            slideTitle: slide.title,
            elementIds: [el.id],
            message: `Text ${shortLabel(el, elementsMap)} has fontSize ${el.fontSize}px (< ${minFontSize}px minimum for legibility).`,
            suggestion: `Increase fontSize to at least ${Math.max(16, minFontSize)}px.`,
            metrics: { fontSize: el.fontSize, minFontSize },
          });
        }
      }

      // 1c. Out-of-frame check (skip bound text since container handles bounds)
      if (!isBoundLabel) {
        const rect = getElementRect(el);
        // For standalone text, also cross-check estimated width in case headless width wasn't measured
        let rightEdge = rect.x2;
        let bottomEdge = rect.y2;
        if (isTextElement(el)) {
          const est = estimateTextMetrics(
            el.text || el.originalText || "",
            el.fontSize,
            el.fontFamily,
            el.lineHeight || 1.25,
          );
          rightEdge = Math.max(rightEdge, rect.x1 + est.estimatedWidth);
          bottomEdge = Math.max(bottomEdge, rect.y1 + est.estimatedHeight);
        }

        const overflowLeft = Math.round(frameRect.x1 - rect.x1);
        const overflowTop = Math.round(frameRect.y1 - rect.y1);
        const overflowRight = Math.round(rightEdge - frameRect.x2);
        const overflowBottom = Math.round(bottomEdge - frameRect.y2);
        const maxOverflow = Math.max(
          overflowLeft,
          overflowTop,
          overflowRight,
          overflowBottom,
        );

        if (maxOverflow > frameTolerance) {
          const edges: string[] = [];
          if (overflowLeft > frameTolerance) {
            edges.push(`left +${overflowLeft}px`);
          }
          if (overflowTop > frameTolerance) {
            edges.push(`top +${overflowTop}px`);
          }
          if (overflowRight > frameTolerance) {
            edges.push(`right +${overflowRight}px`);
          }
          if (overflowBottom > frameTolerance) {
            edges.push(`bottom +${overflowBottom}px`);
          }
          addIssue({
            severity: isTextElement(el) ? "error" : "warning",
            code: isTextElement(el) ? "clipped-text" : "out-of-frame",
            slideIndex: sIdx,
            slideTitle: slide.title,
            elementIds: [el.id],
            message: `${shortLabel(el, elementsMap)} extends past slide frame bounds (${edges.join(", ")}) and will be clipped on stage.`,
            suggestion:
              "Reposition or shrink the element to fit inside the slide frame with at least 36px margin.",
            metrics: {
              overflowLeft,
              overflowTop,
              overflowRight,
              overflowBottom,
            },
          });
        }
      }
    }

    // 2. Pairwise overlapping-boxes check among non-connector top-level boxes
    const boxCandidates = userElements
      .filter(
        (el) =>
          !(isTextElement(el) && el.containerId) &&
          !isArrowElement(el) &&
          !isLinearElement(el) &&
          !isFreeDrawElement(el),
      )
      .map((el) => {
        const rect = getElementRect(el);
        // Expand standalone text rect with estimated text dimensions if needed
        if (isTextElement(el)) {
          const est = estimateTextMetrics(
            el.text || el.originalText || "",
            el.fontSize,
            el.fontFamily,
            el.lineHeight || 1.25,
          );
          const w = Math.max(rect.w, est.estimatedWidth);
          const h = Math.max(rect.h, est.estimatedHeight);
          return {
            el,
            rect: {
              ...rect,
              x2: rect.x1 + w,
              y2: rect.y1 + h,
              w,
              h,
              cx: rect.x1 + w / 2,
              cy: rect.y1 + h / 2,
              area: w * h,
            },
          };
        }
        return { el, rect };
      })
      // Exclude decorative oversized backdrop panels (> 45% of slide area with low opacity or no bound text)
      .filter(({ el, rect }) => {
        const areaFrac = rect.area / frameArea;
        if (areaFrac > 0.45 && !isTextElement(el) && !getBoundTextElement(el, elementsMap)) {
          return false;
        }
        return rect.area > 0;
      });

    for (let i = 0; i < boxCandidates.length; i++) {
      for (let j = i + 1; j < boxCandidates.length; j++) {
        const a = boxCandidates[i];
        const b = boxCandidates[j];

        // Allow intentional nested elements (e.g., pill badge / label inside a card)
        // when one is a shape container and the other is strictly contained inside it.
        if (
          (!isTextElement(b.el) && isContainedWithin(a.rect, b.rect)) ||
          (!isTextElement(a.el) && isContainedWithin(b.rect, a.rect))
        ) {
          continue;
        }

        // Allow decorative oversized quotation mark overlapping quote text slightly
        if (
          (isTextElement(a.el) && a.el.fontSize >= 80) ||
          (isTextElement(b.el) && b.el.fontSize >= 80)
        ) {
          continue;
        }

        const ox = Math.min(a.rect.x2, b.rect.x2) - Math.max(a.rect.x1, b.rect.x1);
        const oy = Math.min(a.rect.y2, b.rect.y2) - Math.max(a.rect.y1, b.rect.y1);
        if (ox < minOverlapPx || oy < minOverlapPx) {
          continue;
        }

        const interArea = ox * oy;
        const smallerArea = Math.max(1, Math.min(a.rect.area, b.rect.area));
        const ratio = interArea / smallerArea;

        if (ratio >= minOverlapRatio) {
          addIssue({
            severity: ratio >= 0.3 ? "error" : "warning",
            code: "overlapping-boxes",
            slideIndex: sIdx,
            slideTitle: slide.title,
            elementIds: [a.el.id, b.el.id],
            message: `Overlapping elements on Slide ${sIdx + 1}: ${shortLabel(a.el, elementsMap)} overlaps ${shortLabel(b.el, elementsMap)} by ${Math.round(ox)}×${Math.round(oy)}px (${Math.round(ratio * 100)}%).`,
            suggestion:
              "Adjust element x/y coordinates or reduce node/card count so elements have at least 16–24px breathing room.",
            metrics: {
              overlapWidthPx: Math.round(ox),
              overlapHeightPx: Math.round(oy),
              overlapPercent: Math.round(ratio * 100),
            },
          });
        }
      }
    }

    // 3. Build-step continuity check
    if (slide.maxStep > 1) {
      const missingSteps: number[] = [];
      for (let step = 1; step <= slide.maxStep; step++) {
        if (!slide.stepCounts.has(step)) {
          missingSteps.push(step);
        }
      }
      if (missingSteps.length > 0) {
        addIssue({
          severity: "info",
          code: "step-gap",
          slideIndex: sIdx,
          slideTitle: slide.title,
          elementIds: [frame.id],
          message: `Slide ${sIdx + 1} has empty build step numbers (${missingSteps.join(", ")}) between 1 and ${slide.maxStep}.`,
          suggestion:
            "Renumber build steps contiguously (1, 2, 3...) or re-run Automatica.",
          metrics: { maxStep: slide.maxStep },
        });
      }
    }

    // 4. Magic Move pair verification
    if (sIdx > 0 && slide.data.transition === "magic-move") {
      const prevSlide = slides[sIdx - 1];
      const prevMagicIds = new Set<string>();
      const prevTexts = new Set<string>();
      for (const el of prevSlide.elements) {
        if (getElementDeckData(el).isMasterElement) {
          continue;
        }
        const mId = getElementDeckData(el).magicId;
        if (mId) {
          prevMagicIds.add(mId);
        }
        if (isTextElement(el) && el.text.trim()) {
          prevTexts.add(el.text.trim().toLowerCase());
        }
      }
      let matched = 0;
      for (const el of userElements) {
        const mId = getElementDeckData(el).magicId;
        if (mId && prevMagicIds.has(mId)) {
          matched++;
        } else if (isTextElement(el) && prevTexts.has(el.text.trim().toLowerCase())) {
          matched++;
        }
      }
      if (matched === 0) {
        addIssue({
          severity: "info",
          code: "unmatched-magic-move",
          slideIndex: sIdx,
          slideTitle: slide.title,
          elementIds: [frame.id],
          message: `Slide ${sIdx + 1} uses transition "magic-move" but has no matching magicId or text labels with Slide ${sIdx}.`,
          suggestion:
            "Assign matching `customData.excalideck.magicId` keys to elements across adjacent slides or switch transition to `spatial-swoop`.",
        });
      }
    }
  }

  const errors = issues.filter((i) => i.severity === "error").length;
  const warnings = issues.filter((i) => i.severity === "warning").length;
  const infos = issues.filter((i) => i.severity === "info").length;

  return {
    ok: options.strict ? errors === 0 && warnings === 0 : errors === 0,
    summary: {
      slides: slides.length,
      elements: nonDeleted.length,
      errors,
      warnings,
      infos,
    },
    slides: slides.map((s) => ({
      index: s.index,
      id: s.id,
      title: s.title,
      elementCount: s.elements.filter((e) => !getElementDeckData(e).isMasterElement)
        .length,
      maxStep: s.maxStep,
      transition: s.data.transition,
      issueCount: issueCountBySlide.get(s.index) ?? 0,
    })),
    issues,
  };
};
