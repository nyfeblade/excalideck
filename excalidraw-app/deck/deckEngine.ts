import { FONT_FAMILY, randomId } from "@excalidraw/common";
import {
  convertToExcalidrawElements,
  getBoundTextElement,
  isFrameLikeElement,
  newFrameElement,
  syncInvalidIndices,
} from "@excalidraw/element";
import { CaptureUpdateAction } from "@excalidraw/history";

import type {
  ExcalidrawElement,
  ExcalidrawFrameLikeElement,
  NonDeletedExcalidrawElement,
  OrderedExcalidrawElement,
} from "@excalidraw/element/types";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

import { getDeckTheme } from "./themes";
import {
  DEFAULT_SLIDE_DATA,
  SLIDE_DIMENSIONS,
  getElementDeckData,
  getSlideCustomData,
  type DeckSettings,
  type ElementDeckCustomData,
  type ResolvedSlide,
  type SlideCustomData,
  type SpatialLayoutPreset,
} from "./types";

const CANVAS_GAP_X = 240;
const CANVAS_GAP_Y = 200;

/**
 * Discovers all slide frames on the canvas and returns them sorted in
 * presentation order along with their child elements and build-step metadata.
 */
export const resolveSlides = (
  elements: readonly ExcalidrawElement[],
  defaultSettings?: DeckSettings,
): ResolvedSlide[] => {
  const nonDeleted = elements.filter(
    (el): el is NonDeletedExcalidrawElement => !el.isDeleted,
  );
  const frames = nonDeleted.filter(isFrameLikeElement);
  if (!frames.length) {
    return [];
  }

  // Group children by frameId
  const childrenByFrame = new Map<string, NonDeletedExcalidrawElement[]>();
  for (const el of nonDeleted) {
    if (el.frameId && !isFrameLikeElement(el)) {
      const list = childrenByFrame.get(el.frameId);
      if (list) {
        list.push(el);
      } else {
        childrenByFrame.set(el.frameId, [el]);
      }
    }
  }

  const theme = defaultSettings
    ? getDeckTheme(defaultSettings.themeId)
    : undefined;

  const rawSlides = frames.map((frame, idx) => {
    const raw = getSlideCustomData(frame);
    const hasExplicitOrder = typeof raw?.order === "number";
    const data: SlideCustomData = {
      ...DEFAULT_SLIDE_DATA,
      backgroundColor: theme?.slideBg ?? DEFAULT_SLIDE_DATA.backgroundColor,
      pattern: theme?.pattern ?? DEFAULT_SLIDE_DATA.pattern,
      ...raw,
      isSlide: true,
      order: hasExplicitOrder ? (raw!.order as number) : idx * 100,
    };

    const slideElements = childrenByFrame.get(frame.id) ?? [];
    let maxStep = 0;
    const stepCounts = new Map<number, number>();
    for (const el of slideElements) {
      // Bound text shares step with container
      if (el.type === "text" && el.containerId) {
        continue;
      }
      const step = Math.max(0, Math.floor(getElementDeckData(el).step ?? 0));
      if (step > maxStep) {
        maxStep = step;
      }
      stepCounts.set(step, (stepCounts.get(step) ?? 0) + 1);
    }

    return {
      frame,
      data,
      hasExplicitOrder,
      elements: slideElements,
      maxStep,
      stepCounts,
    };
  });

  rawSlides.sort((a, b) => {
    if (a.hasExplicitOrder && b.hasExplicitOrder) {
      if (a.data.order !== b.data.order) {
        return a.data.order - b.data.order;
      }
    }
    if (a.hasExplicitOrder !== b.hasExplicitOrder) {
      return a.hasExplicitOrder ? -1 : 1;
    }
    // Natural reading order fallback (row buckets of 350px, then X)
    const rowA = Math.round(a.frame.y / 350);
    const rowB = Math.round(b.frame.y / 350);
    if (rowA !== rowB) {
      return rowA - rowB;
    }
    return a.frame.x - b.frame.x;
  });

  return rawSlides.map((item, index) => ({
    id: item.frame.id,
    frame: item.frame,
    title: item.frame.name?.trim() || `Slide ${index + 1}`,
    index,
    data: { ...item.data, order: index },
    elements: item.elements,
    maxStep: item.maxStep,
    stepCounts: item.stepCounts,
  }));
};

/**
 * Finds the best canvas coordinates to place a new slide frame after `afterSlide`.
 */
export const computeNextSlidePosition = (
  slides: ResolvedSlide[],
  settings: DeckSettings,
  insertAfterIndex?: number,
): { x: number; y: number } => {
  const dims = SLIDE_DIMENSIONS[settings.aspectRatio];
  if (slides.length === 0) {
    return { x: 0, y: 0 };
  }
  const refSlide =
    insertAfterIndex !== undefined && slides[insertAfterIndex]
      ? slides[insertAfterIndex]
      : slides[slides.length - 1];

  // Check if a slot immediately to the right is free; if occupied, step right until free
  let candidateX = refSlide.frame.x + refSlide.frame.width + CANVAS_GAP_X;
  const candidateY = refSlide.frame.y;
  let guard = 0;
  while (
    guard < 25 &&
    slides.some(
      (s) =>
        Math.abs(s.frame.x - candidateX) < dims.width * 0.6 &&
        Math.abs(s.frame.y - candidateY) < dims.height * 0.6,
    )
  ) {
    candidateX += dims.width + CANVAS_GAP_X;
    guard++;
  }
  return { x: candidateX, y: candidateY };
};

/**
 * Updates a slide frame's Excalideck metadata (and optionally its title).
 */
export const updateSlideMetadata = (
  api: ExcalidrawImperativeAPI,
  slideId: string,
  patch: Partial<SlideCustomData> & { title?: string },
) => {
  const elements = api.getSceneElements();
  const resolvedSlides = resolveSlides(elements);
  const resolvedOrder = new Map(resolvedSlides.map((s) => [s.id, s.index]));

  const next = elements.map((el) => {
    if (!isFrameLikeElement(el)) {
      return el;
    }
    const existing = getSlideCustomData(el) ?? {};
    const canonicalOrder = resolvedOrder.get(el.id);

    if (el.id === slideId) {
      const { title, ...dataPatch } = patch;
      return {
        ...el,
        ...(title !== undefined ? { name: title } : {}),
        customData: {
          ...el.customData,
          excalideck: {
            ...DEFAULT_SLIDE_DATA,
            ...existing,
            ...(canonicalOrder !== undefined ? { order: canonicalOrder } : {}),
            ...dataPatch,
            isSlide: true,
          },
        },
        version: el.version + 1,
        versionNonce: Math.floor(Math.random() * 2 ** 31),
      };
    }

    // Ensure sibling frames without explicit order lock in their canonical order
    // so patching one slide can never reshuffle the deck!
    if (typeof existing.order !== "number" && canonicalOrder !== undefined) {
      return {
        ...el,
        customData: {
          ...el.customData,
          excalideck: {
            ...DEFAULT_SLIDE_DATA,
            ...existing,
            order: canonicalOrder,
            isSlide: true,
          },
        },
        version: el.version + 1,
        versionNonce: Math.floor(Math.random() * 2 ** 31),
      };
    }

    return el;
  });

  api.updateScene({
    elements: syncInvalidIndices(next as OrderedExcalidrawElement[]),
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  });
};

/**
 * Updates Excalideck build/animation/Magic Move metadata on one or more elements.
 */
export const updateElementsDeckMetadata = (
  api: ExcalidrawImperativeAPI,
  elementIds: readonly string[],
  patch: Partial<ElementDeckCustomData>,
) => {
  if (!elementIds.length) {
    return;
  }
  const idSet = new Set(elementIds);
  const elements = api.getSceneElements();

  // Also include container if user selected bound text, or bound text if user selected container
  const expandedSet = new Set(idSet);
  for (const el of elements) {
    if (idSet.has(el.id) && el.type === "text" && el.containerId) {
      expandedSet.add(el.containerId);
    }
    if (
      el.type === "text" &&
      el.containerId &&
      idSet.has(el.containerId)
    ) {
      expandedSet.add(el.id);
    }
  }

  const next = elements.map((el) => {
    if (!expandedSet.has(el.id)) {
      return el;
    }
    const existing = getElementDeckData(el);
    const merged: ElementDeckCustomData = { ...existing, ...patch };
    if (merged.magicId === "") {
      delete merged.magicId;
    }
    if (merged.zoomTargetSlideId === "") {
      delete merged.zoomTargetSlideId;
    }
    return {
      ...el,
      customData: {
        ...el.customData,
        excalideck: merged,
      },
      version: el.version + 1,
      versionNonce: Math.floor(Math.random() * 2 ** 31),
    };
  });

  api.updateScene({
    elements: syncInvalidIndices(next as OrderedExcalidrawElement[]),
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  });
};

/**
 * Reorders slides by updating their `customData.excalideck.order` fields.
 */
export const reorderSlides = (
  api: ExcalidrawImperativeAPI,
  fromIndex: number,
  toIndex: number,
  settings?: DeckSettings,
) => {
  const elements = api.getSceneElements();
  const slides = resolveSlides(elements, settings);
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= slides.length ||
    toIndex >= slides.length
  ) {
    return;
  }

  const reordered = [...slides];
  const [moved] = reordered.splice(fromIndex, 1);
  reordered.splice(toIndex, 0, moved);

  const orderMap = new Map<string, number>();
  reordered.forEach((s, idx) => orderMap.set(s.id, idx));

  const next = elements.map((el) => {
    const newOrder = orderMap.get(el.id);
    if (newOrder === undefined || !isFrameLikeElement(el)) {
      return el;
    }
    const existing = getSlideCustomData(el) ?? {};
    return {
      ...el,
      customData: {
        ...el.customData,
        excalideck: {
          ...DEFAULT_SLIDE_DATA,
          ...existing,
          isSlide: true,
          order: newOrder,
        },
      },
      version: el.version + 1,
      versionNonce: Math.floor(Math.random() * 2 ** 31),
    };
  });

  api.updateScene({
    elements: syncInvalidIndices(next as OrderedExcalidrawElement[]),
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  });
};

/**
 * Duplicates a slide frame and all its elements, assigning matching `magicId`s
 * on both original and cloned elements so transitioning between them performs
 * a seamless Keynote-style Magic Move morph!
 */
export const duplicateSlideForMagicMove = (
  api: ExcalidrawImperativeAPI,
  slideId: string,
  settings: DeckSettings,
): string | null => {
  const elements = api.getSceneElements();
  const slides = resolveSlides(elements, settings);
  const sourceSlide = slides.find((s) => s.id === slideId);
  if (!sourceSlide) {
    return null;
  }

  const pos = computeNextSlidePosition(slides, settings, sourceSlide.index);
  const dx = pos.x - sourceSlide.frame.x;
  const dy = pos.y - sourceSlide.frame.y;
  const newFrameId = randomId();

  // Map old element IDs -> new element IDs and mint shared magicIds
  const idMap = new Map<string, string>();
  const magicIdMap = new Map<string, string>();
  idMap.set(sourceSlide.frame.id, newFrameId);

  for (const child of sourceSlide.elements) {
    idMap.set(child.id, randomId());
    const existingData = getElementDeckData(child);
    if (!existingData.isMasterElement && !(child.type === "text" && child.containerId)) {
      const mId = existingData.magicId || `mm-${child.id.slice(0, 8)}`;
      magicIdMap.set(child.id, mId);
    }
  }

  // Update existing elements: preserve canonical order on ALL slides (bumping slides after sourceSlide)
  // and attach minted magicIds to source children
  const updatedExisting = elements.map((el) => {
    if (isFrameLikeElement(el)) {
      const s = slides.find((sl) => sl.id === el.id);
      if (s) {
        const nextOrder = s.index > sourceSlide.index ? s.index + 1 : s.index;
        const existingOrder = getSlideCustomData(el)?.order;
        if (existingOrder !== nextOrder) {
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
      }
      return el;
    }
    const mintedMagicId = magicIdMap.get(el.id);
    if (mintedMagicId && getElementDeckData(el).magicId !== mintedMagicId) {
      return {
        ...el,
        customData: {
          ...el.customData,
          excalideck: {
            ...getElementDeckData(el),
            magicId: mintedMagicId,
          },
        },
        version: el.version + 1,
        versionNonce: Math.floor(Math.random() * 2 ** 31),
      };
    }
    return el;
  });

  // Clone children with remapped bindings, containerId, boundElements, groupIds, frameId
  const groupIdMap = new Map<string, string>();
  const clonedChildren: ExcalidrawElement[] = sourceSlide.elements.map((el) => {
    const newId = idMap.get(el.id)!;
    const newGroupIds = el.groupIds.map((gid) => {
      let mapped = groupIdMap.get(gid);
      if (!mapped) {
        mapped = randomId();
        groupIdMap.set(gid, mapped);
      }
      return mapped;
    });

    const cloned: any = {
      ...el,
      id: newId,
      x: el.x + dx,
      y: el.y + dy,
      frameId: newFrameId,
      groupIds: newGroupIds,
      version: 1,
      versionNonce: Math.floor(Math.random() * 2 ** 31),
      updated: Date.now(),
      boundElements: el.boundElements
        ? el.boundElements.map((b) => ({
            ...b,
            id: idMap.get(b.id) ?? b.id,
          }))
        : null,
    };

    if ("containerId" in el && el.containerId) {
      cloned.containerId = idMap.get(el.containerId) ?? null;
    }
    if ("startBinding" in el && el.startBinding) {
      cloned.startBinding = {
        ...el.startBinding,
        elementId:
          idMap.get(el.startBinding.elementId) ?? el.startBinding.elementId,
      };
    }
    if ("endBinding" in el && el.endBinding) {
      cloned.endBinding = {
        ...el.endBinding,
        elementId:
          idMap.get(el.endBinding.elementId) ?? el.endBinding.elementId,
      };
    }

    const mintedMagicId = magicIdMap.get(el.id);
    if (mintedMagicId) {
      cloned.customData = {
        ...el.customData,
        excalideck: {
          ...getElementDeckData(el),
          magicId: mintedMagicId,
          // Reset step to 0 on Magic Move target so it morphs cleanly on arrival
          step: 0,
        },
      };
    }

    return cloned as ExcalidrawElement;
  });

  const newFrame: ExcalidrawFrameLikeElement = newFrameElement({
    x: pos.x,
    y: pos.y,
    width: sourceSlide.frame.width,
    height: sourceSlide.frame.height,
    name: `${sourceSlide.title} (Morph)`,
    customData: {
      excalideck: {
        ...sourceSlide.data,
        isSlide: true,
        order: sourceSlide.index + 1,
        transition: "magic-move",
        transitionDuration: 900,
        flightArc: 0.18,
        easing: "ease-in-out",
      } satisfies SlideCustomData,
    },
  });
  (newFrame as any).id = newFrameId;

  const combined = [...updatedExisting, ...clonedChildren, newFrame];
  api.updateScene({
    elements: syncInvalidIndices(combined as OrderedExcalidrawElement[]),
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  });

  return newFrameId;
};

/**
 * Deletes a slide frame and all its contained elements.
 */
export const deleteSlide = (
  api: ExcalidrawImperativeAPI,
  slideId: string,
) => {
  const elements = api.getSceneElements();
  const next = elements.filter(
    (el) => el.id !== slideId && el.frameId !== slideId,
  );
  api.updateScene({
    elements: syncInvalidIndices(next as OrderedExcalidrawElement[]),
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  });
};

/**
 * Arranges all slide frames (and their children) across the infinite canvas
 * into an organized spatial formation.
 */
export const arrangeSlidesSpatially = (
  api: ExcalidrawImperativeAPI,
  preset: SpatialLayoutPreset,
  settings: DeckSettings,
) => {
  const elements = api.getSceneElements();
  const slides = resolveSlides(elements, settings);
  if (!slides.length) {
    return;
  }

  const dims = SLIDE_DIMENSIONS[settings.aspectRatio];
  const stepX = dims.width + CANVAS_GAP_X;
  const stepY = dims.height + CANVAS_GAP_Y;
  const deltas = new Map<string, { dx: number; dy: number }>();

  slides.forEach((slide, idx) => {
    let targetX = 0;
    let targetY = 0;

    if (preset === "strip") {
      targetX = idx * stepX;
      targetY = 0;
    } else if (preset === "grid") {
      const cols = Math.max(2, Math.ceil(Math.sqrt(slides.length)));
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      targetX = col * stepX;
      targetY = row * stepY;
    } else if (preset === "diagonal") {
      targetX = idx * (dims.width * 0.92 + 160);
      targetY = idx * (dims.height * 0.55 + 110);
    } else if (preset === "spiral") {
      if (idx === 0) {
        targetX = 0;
        targetY = 0;
      } else {
        const angle = idx * 1.15;
        const radiusX = 1050 + idx * 520;
        const radiusY = 680 + idx * 340;
        targetX = Math.round(Math.cos(angle) * radiusX);
        targetY = Math.round(Math.sin(angle) * radiusY);
      }
    }

    deltas.set(slide.id, {
      dx: targetX - slide.frame.x,
      dy: targetY - slide.frame.y,
    });
  });

  const next = elements.map((el) => {
    const delta = isFrameLikeElement(el)
      ? deltas.get(el.id)
      : el.frameId
      ? deltas.get(el.frameId)
      : undefined;
    if (!delta || (delta.dx === 0 && delta.dy === 0)) {
      return el;
    }
    return {
      ...el,
      x: el.x + delta.dx,
      y: el.y + delta.dy,
      version: el.version + 1,
      versionNonce: Math.floor(Math.random() * 2 ** 31),
    };
  });

  api.updateScene({
    elements: syncInvalidIndices(next as OrderedExcalidrawElement[]),
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  });
};

/**
 * Auto-links matching elements between two slides with shared `magicId`s
 * based on matching text content or shape type + relative index.
 */
export const autoLinkMagicMovePair = (
  api: ExcalidrawImperativeAPI,
  slideAId: string,
  slideBId: string,
  settings?: DeckSettings,
): number => {
  const elements = api.getSceneElements();
  const slides = resolveSlides(elements, settings);
  const slideA = slides.find((s) => s.id === slideAId);
  const slideB = slides.find((s) => s.id === slideBId);
  if (!slideA || !slideB) {
    return 0;
  }

  const elementsMap = new Map(elements.map((e) => [e.id, e]));
  const getLabelKey = (el: NonDeletedExcalidrawElement): string => {
    if (el.type === "text") {
      return `text:${el.text.trim().toLowerCase()}`;
    }
    const bound = getBoundTextElement(el, elementsMap as any);
    if (bound) {
      return `${el.type}:${bound.text.trim().toLowerCase()}`;
    }
    return "";
  };

  const candidatesA = slideA.elements.filter(
    (el) =>
      !(el.type === "text" && el.containerId) &&
      !getElementDeckData(el).isMasterElement,
  );
  const candidatesB = slideB.elements.filter(
    (el) =>
      !(el.type === "text" && el.containerId) &&
      !getElementDeckData(el).isMasterElement,
  );

  const usedB = new Set<string>();
  const assignments = new Map<string, string>();
  let linkedCount = 0;

  for (const elA of candidatesA) {
    const keyA = getLabelKey(elA);
    const existingMagicA = getElementDeckData(elA).magicId;
    let matchB: NonDeletedExcalidrawElement | undefined;

    if (existingMagicA) {
      matchB = candidatesB.find(
        (b) => !usedB.has(b.id) && getElementDeckData(b).magicId === existingMagicA,
      );
    }
    if (!matchB && keyA) {
      matchB = candidatesB.find(
        (b) => !usedB.has(b.id) && getLabelKey(b) === keyA,
      );
    }
    if (!matchB) {
      matchB = candidatesB.find(
        (b) => !usedB.has(b.id) && b.type === elA.type && !getElementDeckData(b).magicId,
      );
    }

    if (matchB) {
      usedB.add(matchB.id);
      const magicId = existingMagicA || getElementDeckData(matchB).magicId || `mm-${elA.id.slice(0, 8)}`;
      assignments.set(elA.id, magicId);
      assignments.set(matchB.id, magicId);
      linkedCount++;
    }
  }

  if (!linkedCount) {
    return 0;
  }

  const next = elements.map((el) => {
    const magicId = assignments.get(el.id);
    if (!magicId) {
      return el;
    }
    return {
      ...el,
      customData: {
        ...el.customData,
        excalideck: {
          ...getElementDeckData(el),
          magicId,
        },
      },
      version: el.version + 1,
      versionNonce: Math.floor(Math.random() * 2 ** 31),
    };
  });

  api.updateScene({
    elements: syncInvalidIndices(next as OrderedExcalidrawElement[]),
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  });

  return linkedCount;
};

/**
 * Applies deck theme & master footer / slide-number overlays cleanly across all slides.
 */
export const applyThemeAndMasterToDeck = (
  api: ExcalidrawImperativeAPI,
  settings: DeckSettings,
  options?: { updateSlideSurfaces?: boolean; syncMasterOverlays?: boolean },
) => {
  const theme = getDeckTheme(settings.themeId);
  const updateSurfaces = options?.updateSlideSurfaces ?? true;
  const syncMaster = options?.syncMasterOverlays ?? true;

  let elements: ExcalidrawElement[] = [...api.getSceneElements()];

  if (syncMaster) {
    // Strip old master elements first so we regenerate fresh aligned numbers
    elements = elements.filter((el) => !getElementDeckData(el).isMasterElement);
  }

  const slides = resolveSlides(elements, settings);

  if (updateSurfaces) {
    const slideOrderMap = new Map(slides.map((s) => [s.id, s.index]));
    elements = elements.map((el) => {
      const canonicalOrder = slideOrderMap.get(el.id);
      if (canonicalOrder === undefined || !isFrameLikeElement(el)) {
        return el;
      }
      const existing = getSlideCustomData(el) ?? {};
      return {
        ...el,
        customData: {
          ...el.customData,
          excalideck: {
            ...DEFAULT_SLIDE_DATA,
            ...existing,
            order: canonicalOrder,
            isSlide: true,
            backgroundColor: theme.slideBg,
            pattern: theme.pattern,
          },
        },
        version: el.version + 1,
        versionNonce: Math.floor(Math.random() * 2 ** 31),
      };
    });
  }

  if (syncMaster && slides.length > 0) {
    const masterSkeletons: any[] = [];
    const total = slides.length;
    slides.forEach((slide, idx) => {
      const f = slide.frame;
      if (settings.footerText.trim()) {
        masterSkeletons.push({
          type: "text",
          x: f.x + 42,
          y: f.y + f.height - 38,
          text: settings.footerText.trim(),
          fontSize: 15,
          fontFamily: FONT_FAMILY.Nunito,
          strokeColor: theme.textMuted,
          opacity: 70,
          frameId: f.id,
          locked: true,
          customData: {
            excalideck: {
              step: 0,
              entrance: "none",
              isMasterElement: true,
              masterRole: "footer",
            } satisfies ElementDeckCustomData,
          },
        });
      }
      if (settings.showSlideNumbers) {
        const numLabel = `${String(idx + 1).padStart(2, "0")} / ${String(
          total,
        ).padStart(2, "0")}`;
        masterSkeletons.push({
          type: "text",
          x: f.x + f.width - 96,
          y: f.y + f.height - 38,
          text: numLabel,
          fontSize: 15,
          fontFamily: FONT_FAMILY["Comic Shanns"],
          strokeColor: theme.accent,
          opacity: 85,
          frameId: f.id,
          locked: true,
          customData: {
            excalideck: {
              step: 0,
              entrance: "none",
              isMasterElement: true,
              masterRole: "slide-number",
            } satisfies ElementDeckCustomData,
          },
        });
      }
    });

    if (masterSkeletons.length) {
      const converted = convertToExcalidrawElements(masterSkeletons, {
        regenerateIds: true,
      });
      // Insert each master element right before its owning frame so frame clipping applies cleanly
      const byFrame = new Map<string, ExcalidrawElement[]>();
      for (const el of converted) {
        if (el.frameId) {
          const arr = byFrame.get(el.frameId) ?? [];
          arr.push(el);
          byFrame.set(el.frameId, arr);
        }
      }
      const rebuilt: ExcalidrawElement[] = [];
      for (const el of elements) {
        if (isFrameLikeElement(el)) {
          const extras = byFrame.get(el.id);
          if (extras) {
            rebuilt.push(...extras);
          }
        }
        rebuilt.push(el);
      }
      elements = rebuilt;
    }
  }

  api.updateScene({
    elements: syncInvalidIndices(elements as OrderedExcalidrawElement[]),
    appState: {
      theme: theme.editorTheme,
      viewBackgroundColor: theme.canvasBg,
    },
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  });
};

/**
 * Helper to insert a frame and its children in exact Excalidraw frame-child paint order
 * (children immediately precede their frame).
 */
export const appendSlideElementsToScene = (
  api: ExcalidrawImperativeAPI,
  frame: ExcalidrawFrameLikeElement,
  children: readonly ExcalidrawElement[],
  replaceScene = false,
) => {
  const base = replaceScene ? [] : [...api.getSceneElements()];
  const stampedChildren = children.map((el) => ({
    ...el,
    frameId: frame.id,
  }));
  const combined = [...base, ...stampedChildren, frame];
  api.updateScene({
    elements: syncInvalidIndices(combined as OrderedExcalidrawElement[]),
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  });
};
