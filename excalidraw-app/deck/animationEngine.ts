import { clamp } from "@excalidraw/math";
import { getBoundTextElement, getElementAbsoluteCoords } from "@excalidraw/element";

import type {
  ElementRenderOverride,
  ExcalidrawImperativeAPI,
} from "@excalidraw/excalidraw/types";
import type {
  ElementsMap,
  NonDeletedExcalidrawElement,
} from "@excalidraw/element/types";

import {
  getElementDeckData,
  type ElementEntranceEffect,
  type ResolvedSlide,
} from "./types";

const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const easeInOutCubic = (t: number) => {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
const easeOutBack = (t: number) => {
  const x = clamp(t, 0, 1);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

interface MagicMovePair {
  from: NonDeletedExcalidrawElement;
  to: NonDeletedExcalidrawElement;
  fromBoundText: NonDeletedExcalidrawElement | null;
  toBoundText: NonDeletedExcalidrawElement | null;
  dx: number;
  dy: number;
  scaleX: number;
  scaleY: number;
  angleDelta: number;
}

const getElementCenterAndSize = (
  el: NonDeletedExcalidrawElement,
  elementsMap: ElementsMap,
) => {
  const [x1, y1, x2, y2] = getElementAbsoluteCoords(el, elementsMap);
  return {
    cx: (x1 + x2) / 2,
    cy: (y1 + y2) / 2,
    w: Math.max(1, x2 - x1),
    h: Math.max(1, y2 - y1),
  };
};

const findMagicMovePairs = (
  fromSlide: ResolvedSlide,
  toSlide: ResolvedSlide,
  elementsMap: ElementsMap,
): MagicMovePair[] => {
  const fromCandidates = fromSlide.elements.filter(
    (el) => !(el.type === "text" && el.containerId) && !getElementDeckData(el).isMasterElement,
  );
  const toCandidates = toSlide.elements.filter(
    (el) => !(el.type === "text" && el.containerId) && !getElementDeckData(el).isMasterElement,
  );

  const pairs: MagicMovePair[] = [];
  const usedFrom = new Set<string>();
  const usedTo = new Set<string>();

  const registerPair = (
    fromEl: NonDeletedExcalidrawElement,
    toEl: NonDeletedExcalidrawElement,
  ) => {
    usedFrom.add(fromEl.id);
    usedTo.add(toEl.id);
    const a = getElementCenterAndSize(fromEl, elementsMap);
    const b = getElementCenterAndSize(toEl, elementsMap);
    pairs.push({
      from: fromEl,
      to: toEl,
      fromBoundText: getBoundTextElement(fromEl, elementsMap),
      toBoundText: getBoundTextElement(toEl, elementsMap),
      dx: b.cx - a.cx,
      dy: b.cy - a.cy,
      scaleX: clamp(b.w / a.w, 0.12, 8),
      scaleY: clamp(b.h / a.h, 0.12, 8),
      angleDelta: toEl.angle - fromEl.angle,
    });
  };

  // Pass 1: explicit magicId matching
  const toByMagicId = new Map<string, NonDeletedExcalidrawElement>();
  for (const el of toCandidates) {
    const mId = getElementDeckData(el).magicId;
    if (mId && !toByMagicId.has(mId)) {
      toByMagicId.set(mId, el);
    }
  }
  for (const el of fromCandidates) {
    const mId = getElementDeckData(el).magicId;
    if (mId) {
      const target = toByMagicId.get(mId);
      if (target && !usedTo.has(target.id)) {
        registerPair(el, target);
      }
    }
  }

  // Pass 2: fallback identical label / text match for effortless Magic Move
  const getSignature = (el: NonDeletedExcalidrawElement) => {
    if (el.type === "text") {
      return `text:${el.text.trim().toLowerCase()}`;
    }
    const bound = getBoundTextElement(el, elementsMap);
    if (bound) {
      return `${el.type}:${bound.text.trim().toLowerCase()}`;
    }
    return "";
  };

  for (const fromEl of fromCandidates) {
    if (usedFrom.has(fromEl.id)) {
      continue;
    }
    const sig = getSignature(fromEl);
    if (!sig) {
      continue;
    }
    const toEl = toCandidates.find(
      (candidate) => !usedTo.has(candidate.id) && getSignature(candidate) === sig,
    );
    if (toEl) {
      registerPair(fromEl, toEl);
    }
  }

  return pairs;
};

/**
 * Computes the ElementRenderOverride for an element undergoing a build entrance effect
 * at local normalized time `t` (0 = hidden start, 1 = resting end).
 */
export const computeEntranceOverride = (
  effect: ElementEntranceEffect,
  t: number,
  baseOpacity: number,
): ElementRenderOverride => {
  const p = clamp(t, 0, 1);
  if (p >= 1) {
    return {};
  }
  if (p <= 0) {
    return { opacity: 0 };
  }

  switch (effect) {
    case "draw-on": {
      const eased = easeOutCubic(p);
      return {
        opacity: baseOpacity,
        drawProgress: eased,
      };
    }
    case "fade": {
      return {
        opacity: baseOpacity * easeOutCubic(p),
      };
    }
    case "pop": {
      const s = Math.max(0.05, easeOutBack(p));
      return {
        opacity: baseOpacity * smoothstep(0, 0.35, p),
        scale: { x: s, y: s },
      };
    }
    case "zoom": {
      const e = easeOutCubic(p);
      const s = lerp(0.45, 1, e);
      return {
        opacity: baseOpacity * e,
        scale: { x: s, y: s },
      };
    }
    case "slide-up": {
      const e = easeOutCubic(p);
      return {
        opacity: baseOpacity * smoothstep(0, 0.45, p),
        offset: { x: 0, y: (1 - e) * 64 },
      };
    }
    case "slide-down": {
      const e = easeOutCubic(p);
      return {
        opacity: baseOpacity * smoothstep(0, 0.45, p),
        offset: { x: 0, y: -(1 - e) * 64 },
      };
    }
    case "slide-left": {
      const e = easeOutCubic(p);
      return {
        opacity: baseOpacity * smoothstep(0, 0.45, p),
        offset: { x: (1 - e) * 80, y: 0 },
      };
    }
    case "slide-right": {
      const e = easeOutCubic(p);
      return {
        opacity: baseOpacity * smoothstep(0, 0.45, p),
        offset: { x: -(1 - e) * 80, y: 0 },
      };
    }
    case "wipe-right": {
      const e = easeOutCubic(p);
      return {
        opacity: baseOpacity,
        clipReveal: { direction: "left", progress: e },
      };
    }
    case "spin-in": {
      const e = easeOutBack(p);
      return {
        opacity: baseOpacity * smoothstep(0, 0.4, p),
        scale: { x: Math.max(0.1, e), y: Math.max(0.1, e) },
        rotation: (1 - easeOutCubic(p)) * -0.45,
      };
    }
    case "none":
    default:
      return {};
  }
};

export class ExcalideckAnimator {
  private activeRafId: number | null = null;
  private activeToken = 0;

  public cancel() {
    this.activeToken++;
    if (this.activeRafId !== null) {
      window.cancelAnimationFrame(this.activeRafId);
      this.activeRafId = null;
    }
  }

  public clearOverrides(api: ExcalidrawImperativeAPI | null) {
    this.cancel();
    api?.setElementRenderOverrides(null);
  }

  /**
   * Builds the steady-state render overrides for a slide at `visibleStep`:
   * hides elements whose build step > `visibleStep`.
   */
  public buildSteadyOverrides(
    slide: ResolvedSlide,
    visibleStep: number,
    elementsMap: ElementsMap,
  ): Map<string, ElementRenderOverride> {
    const map = new Map<string, ElementRenderOverride>();
    for (const el of slide.elements) {
      if (el.type === "text" && el.containerId) {
        continue;
      }
      const step = Math.max(0, Math.floor(getElementDeckData(el).step ?? 0));
      if (step > visibleStep) {
        map.set(el.id, { opacity: 0 });
        const bound = getBoundTextElement(el, elementsMap);
        if (bound) {
          map.set(bound.id, { opacity: 0 });
        }
      }
    }
    return map;
  }

  /**
   * Builds pre-entry render overrides before a slide transition starts:
   * hides future steps (`step > targetStep`) AND (when entering forward on step 0)
   * hides animated step-0 elements (`entrance !== "none"`) so they never flash
   * visible during camera flight before their entrance animations play!
   */
  public buildPreEntryOverrides(
    slide: ResolvedSlide,
    targetStep: number,
    elementsMap: ElementsMap,
    playEntryAnimations: boolean,
    skipIds?: ReadonlySet<string>,
  ): Map<string, ElementRenderOverride> {
    const map = this.buildSteadyOverrides(slide, targetStep, elementsMap);
    if (!playEntryAnimations || targetStep !== 0) {
      return map;
    }
    for (const el of slide.elements) {
      if (el.type === "text" && el.containerId) {
        continue;
      }
      if (skipIds?.has(el.id)) {
        continue;
      }
      const d = getElementDeckData(el);
      const step = Math.max(0, Math.floor(d.step ?? 0));
      if (step === 0 && d.entrance && d.entrance !== "none") {
        map.set(el.id, { opacity: 0 });
        const bound = getBoundTextElement(el, elementsMap);
        if (bound) {
          map.set(bound.id, { opacity: 0 });
        }
      }
    }
    return map;
  }

  /**
   * Applies steady-state build step visibility immediately (no animation).
   */
  public applySteadyState(
    api: ExcalidrawImperativeAPI,
    slide: ResolvedSlide,
    visibleStep: number,
  ) {
    this.cancel();
    const elementsMap = new Map(
      api.getSceneElements().map((el) => [el.id, el]),
    ) as ElementsMap;
    const overrides = this.buildSteadyOverrides(slide, visibleStep, elementsMap);
    api.setElementRenderOverrides(overrides.size ? overrides : null);
  }

  /**
   * Flies the Excalidraw camera to `toSlide` with full Spatial Camera Swoop,
   * Zoom Dive, Dissolve, or Keynote-style Magic Move morphing across frames!
   */
  public transitionToSlide(opts: {
    api: ExcalidrawImperativeAPI;
    fromSlide: ResolvedSlide | null;
    toSlide: ResolvedSlide;
    targetStep: number;
    immediate?: boolean;
    playEntryAnimations?: boolean;
    onComplete?: () => void;
  }) {
    const {
      api,
      fromSlide,
      toSlide,
      targetStep,
      immediate,
      playEntryAnimations = targetStep === 0,
      onComplete,
    } = opts;
    this.cancel();
    const token = this.activeToken;

    const sceneElements = api.getSceneElements();
    const elementsMap = new Map(
      sceneElements.map((el) => [el.id, el]),
    ) as ElementsMap;
    const steadyAfter = this.buildSteadyOverrides(
      toSlide,
      targetStep,
      elementsMap,
    );

    const transition = immediate ? "cut" : toSlide.data.transition;
    const duration = immediate ? 0 : toSlide.data.transitionDuration || 720;

    if (transition === "cut" || duration <= 0) {
      const preEntry = this.buildPreEntryOverrides(
        toSlide,
        targetStep,
        elementsMap,
        playEntryAnimations,
      );
      api.setViewport({
        target: toSlide.frame,
        fit: "contain",
        offsets: { top: 0, right: 0, bottom: 0, left: 0 },
        animation: false,
      });
      api.setElementRenderOverrides(preEntry.size ? preEntry : null);
      if (playEntryAnimations) {
        this.runEntryStepAnimations(api, toSlide, targetStep, token, onComplete);
      } else {
        api.setElementRenderOverrides(steadyAfter.size ? steadyAfter : null);
        onComplete?.();
      }
      return;
    }

    if (transition === "dissolve") {
      const preEntry = this.buildPreEntryOverrides(
        toSlide,
        targetStep,
        elementsMap,
        playEntryAnimations,
      );
      api.setViewport({
        target: toSlide.frame,
        fit: "contain",
        offsets: { top: 0, right: 0, bottom: 0, left: 0 },
        animation: false,
      });
      const startTime = performance.now();
      const fadeDuration = Math.min(Math.max(duration, 280), 900);
      const tick = (now: number) => {
        if (this.activeToken !== token) {
          return;
        }
        const p = clamp((now - startTime) / fadeDuration, 0, 1);
        const eased = easeOutCubic(p);
        const frameOverrides = new Map<string, ElementRenderOverride>(preEntry);
        for (const el of toSlide.elements) {
          if (preEntry.has(el.id)) {
            continue;
          }
          frameOverrides.set(el.id, { opacity: el.opacity * eased });
        }
        api.setElementRenderOverrides(frameOverrides);
        if (p < 1) {
          this.activeRafId = window.requestAnimationFrame(tick);
        } else {
          this.activeRafId = null;
          if (playEntryAnimations) {
            api.setElementRenderOverrides(preEntry.size ? preEntry : null);
            this.runEntryStepAnimations(api, toSlide, targetStep, token, onComplete);
          } else {
            api.setElementRenderOverrides(steadyAfter.size ? steadyAfter : null);
            onComplete?.();
          }
        }
      };
      this.activeRafId = window.requestAnimationFrame(tick);
      return;
    }

    // Check for Magic Move morphing between two distinct slides
    const isMagicMove =
      transition === "magic-move" &&
      fromSlide !== null &&
      fromSlide.id !== toSlide.id;

    const magicPairs = isMagicMove
      ? findMagicMovePairs(fromSlide, toSlide, elementsMap)
      : [];
    const pairedFromIds = new Set(magicPairs.map((p) => p.from.id));
    const pairedToIds = new Set(magicPairs.map((p) => p.to.id));

    const preEntryOverrides = this.buildPreEntryOverrides(
      toSlide,
      targetStep,
      elementsMap,
      playEntryAnimations,
      pairedToIds,
    );

    const flightArc =
      transition === "zoom-dive"
        ? Math.max(0.55, toSlide.data.flightArc || 0.58)
        : transition === "spatial-glide"
        ? 0
        : isMagicMove
        ? Math.min(0.22, toSlide.data.flightArc ?? 0.16)
        : toSlide.data.flightArc ?? 0.36;

    const easing =
      isMagicMove
        ? "ease-in-out"
        : transition === "spatial-glide"
        ? "ease-in-out"
        : toSlide.data.easing || "expo-out";

    // Pre-hide future build steps & animated step-0 elements on destination slide BEFORE camera moves
    api.setElementRenderOverrides(
      preEntryOverrides.size ? preEntryOverrides : null,
    );

    api.setViewport({
      target: toSlide.frame,
      fit: "contain",
      offsets: { top: 0, right: 0, bottom: 0, left: 0 },
      animation: {
        duration,
        easing,
        flightArc,
        onFrame: (progress) => {
          if (this.activeToken !== token) {
            return;
          }
          if (!isMagicMove || magicPairs.length === 0) {
            return;
          }

          const t = easeInOutCubic(progress);
          const overrides = new Map<string, ElementRenderOverride>(
            preEntryOverrides,
          );

          // Gently fade unmatched outgoing elements on fromSlide
          const outFade = 1 - smoothstep(0.05, 0.45, progress);
          if (fromSlide) {
            for (const el of fromSlide.elements) {
              if (el.type === "text" && el.containerId) {
                continue;
              }
              if (pairedFromIds.has(el.id)) {
                continue;
              }
              overrides.set(el.id, { opacity: el.opacity * outFade });
              const bound = getBoundTextElement(el, elementsMap);
              if (bound) {
                overrides.set(bound.id, { opacity: bound.opacity * outFade });
              }
            }
          }

          // Smoothly fade in unmatched incoming static step-0 elements near arrival
          const inFade = smoothstep(0.58, 1.0, progress);
          for (const el of toSlide.elements) {
            if (el.type === "text" && el.containerId) {
              continue;
            }
            if (pairedToIds.has(el.id) || preEntryOverrides.has(el.id)) {
              continue;
            }
            overrides.set(el.id, {
              opacity: el.opacity * inFade,
              scale: { x: lerp(0.94, 1, inFade), y: lerp(0.94, 1, inFade) },
            });
            const bound = getBoundTextElement(el, elementsMap);
            if (bound) {
              overrides.set(bound.id, { opacity: bound.opacity * inFade });
            }
          }

          // Morph every Magic Move pair seamlessly across the infinite canvas!
          const crossFadeOut = 1 - smoothstep(0.32, 0.68, progress);
          const crossFadeIn = smoothstep(0.28, 0.64, progress);

          for (const pair of magicPairs) {
            const fromScaleX = lerp(1, pair.scaleX, t);
            const fromScaleY = lerp(1, pair.scaleY, t);
            const fromOverride: ElementRenderOverride = {
              offset: { x: pair.dx * t, y: pair.dy * t },
              scale: { x: fromScaleX, y: fromScaleY },
              rotation: pair.angleDelta * t,
              opacity: pair.from.opacity * crossFadeOut,
              ignoreFrameClip: true,
            };
            overrides.set(pair.from.id, fromOverride);
            if (pair.fromBoundText) {
              overrides.set(pair.fromBoundText.id, {
                opacity: pair.fromBoundText.opacity * crossFadeOut,
                ignoreFrameClip: true,
              });
            }

            const invScaleX = 1 / Math.max(0.1, pair.scaleX);
            const invScaleY = 1 / Math.max(0.1, pair.scaleY);
            const toScaleX = lerp(invScaleX, 1, t);
            const toScaleY = lerp(invScaleY, 1, t);
            const toOverride: ElementRenderOverride = {
              offset: { x: -pair.dx * (1 - t), y: -pair.dy * (1 - t) },
              scale: { x: toScaleX, y: toScaleY },
              rotation: -pair.angleDelta * (1 - t),
              opacity: pair.to.opacity * crossFadeIn,
              ignoreFrameClip: true,
            };
            overrides.set(pair.to.id, toOverride);
            if (pair.toBoundText) {
              overrides.set(pair.toBoundText.id, {
                opacity: pair.toBoundText.opacity * crossFadeIn,
                ignoreFrameClip: true,
              });
            }
          }

          api.setElementRenderOverrides(overrides);
        },
        onComplete: () => {
          if (this.activeToken !== token) {
            return;
          }
          if (playEntryAnimations) {
            api.setElementRenderOverrides(
              preEntryOverrides.size ? preEntryOverrides : null,
            );
            this.runEntryStepAnimations(
              api,
              toSlide,
              targetStep,
              token,
              onComplete,
            );
          } else {
            api.setElementRenderOverrides(
              steadyAfter.size ? steadyAfter : null,
            );
            onComplete?.();
          }
        },
      },
    });
  }

  /**
   * Animates any step-0 elements on `slide` that have an explicit entrance effect
   * (such as draw-on arrows or popping KPI badges) right as the camera lands.
   */
  private runEntryStepAnimations(
    api: ExcalidrawImperativeAPI,
    slide: ResolvedSlide,
    visibleStep: number,
    token: number,
    onComplete?: () => void,
  ) {
    if (visibleStep !== 0) {
      onComplete?.();
      return;
    }
    const animatedEntry = slide.elements.filter((el) => {
      if (el.type === "text" && el.containerId) {
        return false;
      }
      const d = getElementDeckData(el);
      return (d.step ?? 0) === 0 && d.entrance && d.entrance !== "none";
    });

    if (!animatedEntry.length) {
      onComplete?.();
      return;
    }

    this.animateElementsSet({
      api,
      slide,
      elementsToAnimate: animatedEntry,
      visibleStepAfter: 0,
      token,
      onComplete,
    });
  }

  /**
   * Animates a specific build step (`step >= 1`) revealing on the active slide.
   */
  public animateBuildStep(opts: {
    api: ExcalidrawImperativeAPI;
    slide: ResolvedSlide;
    step: number;
    onComplete?: () => void;
  }) {
    const { api, slide, step, onComplete } = opts;
    this.cancel();
    const token = this.activeToken;

    const elementsToAnimate = slide.elements.filter((el) => {
      if (el.type === "text" && el.containerId) {
        return false;
      }
      return Math.floor(getElementDeckData(el).step ?? 0) === step;
    });

    if (!elementsToAnimate.length) {
      this.applySteadyState(api, slide, step);
      onComplete?.();
      return;
    }

    this.animateElementsSet({
      api,
      slide,
      elementsToAnimate,
      visibleStepAfter: step,
      token,
      onComplete,
    });
  }

  /**
   * Plays the entire choreography of a slide live on the canvas in Edit Mode,
   * stepping automatically from Step 0 -> Step 1 -> ... -> maxStep like a motion reel!
   */
  public playSlideChoreography(opts: {
    api: ExcalidrawImperativeAPI;
    slide: ResolvedSlide;
    onStepChange?: (step: number, maxStep: number) => void;
    onComplete?: () => void;
  }) {
    const { api, slide, onStepChange, onComplete } = opts;
    this.cancel();
    const token = this.activeToken;

    const populatedSteps = [
      0,
      ...[...slide.stepCounts.keys()].filter((s) => s > 0).sort((a, b) => a - b),
    ];
    const maxStep = populatedSteps[populatedSteps.length - 1] ?? 0;

    const runStepAtIndex = (idx: number) => {
      if (this.activeToken !== token) {
        return;
      }
      const step = populatedSteps[idx] ?? 0;
      onStepChange?.(step, maxStep);

      const stepTargets = slide.elements.filter((el) => {
        if (el.type === "text" && el.containerId) {
          return false;
        }
        const d = getElementDeckData(el);
        const s = Math.max(0, Math.floor(d.step ?? 0));
        return s === step && (step > 0 || (d.entrance && d.entrance !== "none"));
      });

      const proceedNext = () => {
        if (this.activeToken !== token) {
          return;
        }
        if (idx + 1 < populatedSteps.length) {
          window.setTimeout(() => runStepAtIndex(idx + 1), 360);
        } else {
          window.setTimeout(() => {
            if (this.activeToken !== token) {
              return;
            }
            api.setElementRenderOverrides(null);
            onComplete?.();
          }, 520);
        }
      };

      if (!stepTargets.length) {
        const elementsMap = new Map(
          api.getSceneElements().map((el) => [el.id, el]),
        ) as ElementsMap;
        const steady = this.buildSteadyOverrides(slide, step, elementsMap);
        api.setElementRenderOverrides(steady.size ? steady : null);
        window.setTimeout(proceedNext, 260);
        return;
      }

      this.animateElementsSet({
        api,
        slide,
        elementsToAnimate: stepTargets,
        visibleStepAfter: step,
        token,
        defaultEffect: step === 0 ? "fade" : "draw-on",
        onComplete: proceedNext,
      });
    };

    runStepAtIndex(0);
  }

  /**
   * Previews the entrance animation of selected elements live in Edit Mode!
   */
  public previewElements(
    api: ExcalidrawImperativeAPI,
    slide: ResolvedSlide,
    elementIds: readonly string[],
  ) {
    this.cancel();
    const token = this.activeToken;
    const idSet = new Set(elementIds);
    const targets = slide.elements.filter(
      (el) => idSet.has(el.id) && !(el.type === "text" && el.containerId),
    );
    if (!targets.length) {
      return;
    }
    this.animateElementsSet({
      api,
      slide,
      elementsToAnimate: targets,
      visibleStepAfter: slide.maxStep,
      token,
      defaultEffect: "draw-on",
      onComplete: () => {
        api.setElementRenderOverrides(null);
      },
    });
  }

  private animateElementsSet(opts: {
    api: ExcalidrawImperativeAPI;
    slide: ResolvedSlide;
    elementsToAnimate: NonDeletedExcalidrawElement[];
    visibleStepAfter: number;
    token: number;
    defaultEffect?: ElementEntranceEffect;
    onComplete?: () => void;
  }) {
    const {
      api,
      slide,
      elementsToAnimate,
      visibleStepAfter,
      token,
      defaultEffect = "fade",
      onComplete,
    } = opts;

    const elementsMap = new Map(
      api.getSceneElements().map((el) => [el.id, el]),
    ) as ElementsMap;
    const steadyAfter = this.buildSteadyOverrides(
      slide,
      visibleStepAfter,
      elementsMap,
    );

    // Sort by explicit delay first, then natural visual reading order (top-to-bottom, left-to-right)
    // so elements without explicit delays never animate in random creation/z-index order!
    const sortedTargets = [...elementsToAnimate].sort((a, b) => {
      const da = getElementDeckData(a).delay;
      const db = getElementDeckData(b).delay;
      if (da !== undefined && db !== undefined && da !== db) {
        return da - db;
      }
      const rowA = Math.floor(a.y / 110);
      const rowB = Math.floor(b.y / 110);
      return rowA !== rowB ? rowA - rowB : a.x - b.x;
    });

    const items = sortedTargets.map((el, idx) => {
      const d = getElementDeckData(el);
      const effect: ElementEntranceEffect =
        d.entrance && d.entrance !== "none" ? d.entrance : defaultEffect;
      const duration = Math.max(120, d.duration ?? (effect === "draw-on" ? 680 : 460));
      const delay = Math.max(0, d.delay ?? idx * 75);
      return {
        element: el,
        boundText: getBoundTextElement(el, elementsMap),
        effect,
        duration,
        delay,
      };
    });

    const totalMs = items.reduce(
      (max, item) => Math.max(max, item.delay + item.duration),
      0,
    );
    const startTime = performance.now();

    const tick = (now: number) => {
      if (this.activeToken !== token) {
        return;
      }
      const elapsed = now - startTime;
      const overrides = new Map<string, ElementRenderOverride>(steadyAfter);

      for (const item of items) {
        const localT = clamp((elapsed - item.delay) / item.duration, 0, 1);
        const ov = computeEntranceOverride(
          item.effect,
          localT,
          item.element.opacity,
        );
        if (Object.keys(ov).length > 0) {
          overrides.set(item.element.id, ov);
          if (item.boundText) {
            // Bound text inherits transform/drawProgress from container; match opacity cleanly
            const textOpacity =
              ov.opacity !== undefined
                ? (ov.opacity / Math.max(1, item.element.opacity)) *
                  item.boundText.opacity
                : item.boundText.opacity;
            overrides.set(item.boundText.id, {
              opacity:
                item.effect === "draw-on"
                  ? item.boundText.opacity * smoothstep(0.25, 0.9, localT)
                  : textOpacity,
            });
          }
        }
      }

      api.setElementRenderOverrides(overrides.size ? overrides : null);

      if (elapsed < totalMs) {
        this.activeRafId = window.requestAnimationFrame(tick);
      } else {
        this.activeRafId = null;
        api.setElementRenderOverrides(steadyAfter.size ? steadyAfter : null);
        onComplete?.();
      }
    };

    this.activeRafId = window.requestAnimationFrame(tick);
  }
}

export const deckAnimator = new ExcalideckAnimator();
