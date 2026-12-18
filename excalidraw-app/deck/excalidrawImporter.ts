import {
  CaptureUpdateAction,
  getCommonBounds,
} from "@excalidraw/excalidraw";
import { randomId } from "@excalidraw/common";
import { loadFromBlob } from "@excalidraw/excalidraw/data/blob";
import { restoreElements } from "@excalidraw/excalidraw/data/restore";
import {
  getNonDeletedElements,
  isFrameLikeElement,
  isFreeDrawElement,
  isInitializedImageElement,
  isLinearElement,
  isTextElement,
  newFrameElement,
  syncInvalidIndices,
} from "@excalidraw/element";
import { decompressData } from "@excalidraw/excalidraw/data/encode";
import {
  decryptData,
  IV_LENGTH_BYTES,
} from "@excalidraw/excalidraw/data/encryption";

import type {
  ExcalidrawElement,
  FileId,
  NonDeletedExcalidrawElement,
  OrderedExcalidrawElement,
} from "@excalidraw/element/types";
import type {
  BinaryFiles,
  ExcalidrawImperativeAPI,
} from "@excalidraw/excalidraw/types";

import { loadFilesFromFirebase } from "../data/firebase";
import { FIREBASE_STORAGE_PREFIXES } from "../app_constants";

import {
  runAutomaticaAnimator,
  type AutoAnimateOptions,
} from "./autoAnimator";
import {
  applyThemeAndMasterToDeck,
  computeNextSlidePosition,
  resolveSlides,
} from "./deckEngine";
import { getDeckTheme } from "./themes";
import {
  DEFAULT_SLIDE_DATA,
  SLIDE_DIMENSIONS,
  type DeckSettings,
  type SlideCustomData,
} from "./types";

const EXCALIDRAW_V2_GET_URL =
  import.meta.env.VITE_APP_BACKEND_V2_GET_URL ||
  "https://json.excalidraw.com/api/v2/";

export type ExcalidrawImportMode =
  | "new-slide-fit"
  | "auto-split-slides"
  | "replace-deck";

export interface ImportedExcalidrawPayload {
  elements: NonDeletedExcalidrawElement[];
  files: BinaryFiles;
  title?: string;
  frameCount: number;
}

export interface ExcalidrawImportResult {
  slidesCreated: number;
  elementsImported: number;
  firstSlideId: string | null;
}

/**
 * Parses an excalidraw.com share URL (`https://excalidraw.com/#json=<id>,<key>`),
 * direct URL to a `.excalidraw` JSON file, or raw JSON string!
 */
export const parseExcalidrawShareLink = (
  input: string,
): { id: string; key: string } | null => {
  const trimmed = input.trim();
  const hashMatch = trimmed.match(/#json=([a-zA-Z0-9_-]+),([a-zA-Z0-9_-]+)/);
  if (hashMatch) {
    return { id: hashMatch[1], key: hashMatch[2] };
  }
  const bareMatch = trimmed.match(/^([a-zA-Z0-9_-]{8,}),([a-zA-Z0-9_-]{16,})$/);
  if (bareMatch) {
    return { id: bareMatch[1], key: bareMatch[2] };
  }
  return null;
};

/**
 * Fetches & decrypts a drawing directly from excalidraw.com's public share backend
 * (`https://excalidraw.com/#json=<id>,<encryptionKey>`), including embedded images!
 */
export const fetchFromExcalidrawLink = async (
  rawUrl: string,
): Promise<ImportedExcalidrawPayload> => {
  const trimmed = rawUrl.trim();
  const share = parseExcalidrawShareLink(trimmed);

  if (share) {
    const resp = await fetch(`${EXCALIDRAW_V2_GET_URL}${share.id}`);
    if (!resp.ok) {
      throw new Error(
        `Could not download scene from excalidraw.com (HTTP ${resp.status}). Verify the share link is valid.`,
      );
    }
    const buffer = await resp.arrayBuffer();
    let parsed: any;
    try {
      const { data: decoded } = await decompressData(new Uint8Array(buffer), {
        decryptionKey: share.key,
      });
      parsed = JSON.parse(new TextDecoder().decode(decoded));
    } catch {
      // Legacy buffer fallback
      const iv = buffer.slice(0, IV_LENGTH_BYTES);
      const encrypted = buffer.slice(IV_LENGTH_BYTES);
      const decrypted = await decryptData(
        new Uint8Array(iv),
        encrypted,
        share.key,
      );
      parsed = JSON.parse(new TextDecoder().decode(new Uint8Array(decrypted)));
    }

    const restored = getNonDeletedElements(
      restoreElements(parsed?.elements, null, {
        repairBindings: true,
        deleteInvisibleElements: true,
      }),
    ) as NonDeletedExcalidrawElement[];

    const files: BinaryFiles = {};
    const fileIds = restored.reduce<FileId[]>((acc, el) => {
      if (isInitializedImageElement(el)) {
        acc.push(el.fileId);
      }
      return acc;
    }, []);

    if (fileIds.length > 0) {
      try {
        const { loadedFiles } = await loadFilesFromFirebase(
          `${FIREBASE_STORAGE_PREFIXES.shareLinkFiles}/${share.id}`,
          share.key,
          fileIds,
        );
        for (const f of loadedFiles) {
          files[f.id] = f;
        }
      } catch {
        // Proceed gracefully even if image CDN is unavailable offline
      }
    }

    return {
      elements: restored,
      files,
      title: parsed?.appState?.name || "Excalidraw Import",
      frameCount: restored.filter(isFrameLikeElement).length,
    };
  }

  // Fallback: direct HTTP(S) URL to a raw .excalidraw JSON file
  if (/^https?:\/\//i.test(trimmed)) {
    const resp = await fetch(trimmed);
    if (!resp.ok) {
      throw new Error(`Failed to fetch URL (HTTP ${resp.status}).`);
    }
    const text = await resp.text();
    return parseRawExcalidrawJson(text);
  }

  throw new Error(
    "Paste a valid excalidraw.com share link (https://excalidraw.com/#json=...) or a direct .excalidraw file URL.",
  );
};

/**
 * Loads ANY `.excalidraw`, `.json`, `.png` (with embedded scene), or `.svg` (with embedded scene)
 * exported from excalidraw.com!
 */
export const loadFromExcalidrawFile = async (
  file: File,
): Promise<ImportedExcalidrawPayload> => {
  const loaded = await loadFromBlob(file, null, null);
  const restored = getNonDeletedElements(
    restoreElements(loaded.elements, null, {
      repairBindings: true,
      deleteInvisibleElements: true,
    }),
  ) as NonDeletedExcalidrawElement[];

  return {
    elements: restored,
    files: loaded.files ?? {},
    title: file.name.replace(/\.(excalidraw|json|png|svg)$/i, ""),
    frameCount: restored.filter(isFrameLikeElement).length,
  };
};

/**
 * Parses raw `.excalidraw` JSON or clipboard JSON copied directly from excalidraw.com!
 */
export const parseRawExcalidrawJson = (
  rawText: string,
): ImportedExcalidrawPayload => {
  const parsed = JSON.parse(rawText);
  const rawElements = Array.isArray(parsed) ? parsed : parsed?.elements;
  if (!Array.isArray(rawElements)) {
    throw new Error(
      "Invalid Excalidraw JSON: expected an object containing an `elements` array.",
    );
  }
  const restored = getNonDeletedElements(
    restoreElements(rawElements, null, {
      repairBindings: true,
      deleteInvisibleElements: true,
    }),
  ) as NonDeletedExcalidrawElement[];

  return {
    elements: restored,
    files: parsed?.files ?? {},
    title: parsed?.appState?.name || "Pasted Excalidraw Drawing",
    frameCount: restored.filter(isFrameLikeElement).length,
  };
};

/**
 * Clones imported elements with fresh unique IDs (remapping bindings, containerId,
 * boundElements, groupIds, and frameId cleanly) and transforms them by (offsetX, offsetY, scale).
 */
const cloneAndTransformElements = (
  source: readonly NonDeletedExcalidrawElement[],
  opts: {
    scale: number;
    originX: number;
    originY: number;
    targetX: number;
    targetY: number;
    assignFrameId?: string | null;
  },
): ExcalidrawElement[] => {
  const { scale, originX, originY, targetX, targetY, assignFrameId } = opts;
  const idMap = new Map<string, string>();
  const groupMap = new Map<string, string>();

  for (const el of source) {
    idMap.set(el.id, randomId());
  }

  return source.map((el) => {
    const newId = idMap.get(el.id)!;
    const mappedGroups = el.groupIds.map((g) => {
      let ng = groupMap.get(g);
      if (!ng) {
        ng = randomId();
        groupMap.set(g, ng);
      }
      return ng;
    });

    const nx = targetX + (el.x - originX) * scale;
    const ny = targetY + (el.y - originY) * scale;

    const cloned: any = {
      ...el,
      id: newId,
      x: nx,
      y: ny,
      width: el.width * scale,
      height: el.height * scale,
      groupIds: mappedGroups,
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

    if (assignFrameId !== undefined) {
      cloned.frameId = isFrameLikeElement(el) ? null : assignFrameId;
    } else if (el.frameId) {
      cloned.frameId = idMap.get(el.frameId) ?? null;
    }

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

    if ((isLinearElement(el) || isFreeDrawElement(el)) && el.points) {
      cloned.points = el.points.map((pt) => [pt[0] * scale, pt[1] * scale]);
    }
    if (isTextElement(el)) {
      cloned.fontSize = Math.max(10, Math.round(el.fontSize * scale * 10) / 10);
    }

    return cloned as ExcalidrawElement;
  });
};

/**
 * Splits a freeform unframed whiteboard into spatial clusters (connected components
 * within `gapThreshold` scene units) so multi-diagram Excalidraw boards become
 * multiple clean slides automatically!
 */
const clusterFreeformElements = (
  elements: readonly NonDeletedExcalidrawElement[],
  gapThreshold = 260,
): NonDeletedExcalidrawElement[][] => {
  const nonFrames = elements.filter((el) => !isFrameLikeElement(el));
  if (!nonFrames.length) {
    return [];
  }

  // Keep bound text attached to its container
  const roots = nonFrames.filter((el) => !(isTextElement(el) && el.containerId));
  const boundByContainer = new Map<string, NonDeletedExcalidrawElement[]>();
  for (const el of nonFrames) {
    if (isTextElement(el) && el.containerId) {
      const arr = boundByContainer.get(el.containerId) ?? [];
      arr.push(el);
      boundByContainer.set(el.containerId, arr);
    }
  }

  const boxes = roots.map((el) => {
    const [x1, y1, x2, y2] = getCommonBounds([el]);
    return { el, x1, y1, x2, y2 };
  });

  const parent = roots.map((_, i) => i);
  const find = (i: number): number =>
    parent[i] === i ? i : (parent[i] = find(parent[i]));
  const union = (a: number, b: number) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) {
      parent[ra] = rb;
    }
  };

  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i];
      const b = boxes[j];
      const dx = Math.max(0, a.x1 - b.x2, b.x1 - a.x2);
      const dy = Math.max(0, a.y1 - b.y2, b.y1 - a.y2);
      const sameGroup =
        a.el.groupIds.length > 0 &&
        a.el.groupIds.some((g) => b.el.groupIds.includes(g));
      if (sameGroup || Math.hypot(dx, dy) <= gapThreshold) {
        union(i, j);
      }
    }
  }

  const groups = new Map<number, NonDeletedExcalidrawElement[]>();
  boxes.forEach((b, i) => {
    const rootIdx = find(i);
    const list = groups.get(rootIdx) ?? [];
    list.push(b.el);
    const bound = boundByContainer.get(b.el.id);
    if (bound) {
      list.push(...bound);
    }
    groups.set(rootIdx, list);
  });

  const clusters = [...groups.values()];
  // Sort clusters in strictly transitive reading order (top-to-bottom rows, left-to-right)
  clusters.sort((a, b) => {
    const ba = getCommonBounds(a);
    const bb = getCommonBounds(b);
    const rowA = Math.floor(ba[1] / 360);
    const rowB = Math.floor(bb[1] / 360);
    return rowA !== rowB ? rowA - rowB : ba[0] - bb[0];
  });

  return clusters;
};

/**
 * Inserts an imported Excalidraw.com drawing cleanly into Excalideck as one or more
 * crisp framed slides, with optional Automatica Animator choreography!
 */
export const insertImportedDrawingIntoDeck = (
  api: ExcalidrawImperativeAPI,
  payload: ImportedExcalidrawPayload,
  settings: DeckSettings,
  opts: {
    mode: ExcalidrawImportMode;
    autoAnimate?: boolean;
    autoAnimateOptions?: AutoAnimateOptions;
  },
): ExcalidrawImportResult => {
  if (!payload.elements.length) {
    throw new Error("The imported Excalidraw drawing is empty.");
  }

  // Register any binary image files first
  const fileValues = Object.values(payload.files || {});
  if (fileValues.length) {
    api.addFiles(fileValues);
  }

  const theme = getDeckTheme(settings.themeId);
  const dims = SLIDE_DIMENSIONS[settings.aspectRatio];
  const existingRawElements =
    opts.mode === "replace-deck" ? [] : [...api.getSceneElements()];
  const existingSlides =
    opts.mode === "replace-deck"
      ? []
      : resolveSlides(existingRawElements, settings);
  const existingSlideOrderMap = new Map(
    existingSlides.map((s) => [s.id, s]),
  );
  // Lock canonical order onto any pre-existing frames so newly imported slides always append cleanly
  const existingElements = existingRawElements.map((el) => {
    const s = existingSlideOrderMap.get(el.id);
    if (!s || !isFrameLikeElement(el)) {
      return el;
    }
    return {
      ...el,
      customData: {
        ...el.customData,
        excalideck: {
          ...s.data,
          order: s.index,
          isSlide: true,
        },
      },
    };
  });

  const startOrder = existingSlides.length;
  const startPos = computeNextSlidePosition(existingSlides, settings);
  const importedFrames = payload.elements.filter(isFrameLikeElement);

  const createdFrameIds: string[] = [];
  const appended: ExcalidrawElement[] = [];

  // Helper to wrap a set of elements cleanly scaled & centered inside a new slide frame
  const createFittedSlide = (
    els: NonDeletedExcalidrawElement[],
    slideOrder: number,
    slideTitle: string,
    slotIndex: number,
  ) => {
    const col = slotIndex % 3;
    const row = Math.floor(slotIndex / 3);
    const fx = startPos.x + col * (dims.width + 240);
    const fy = startPos.y + row * (dims.height + 220);

    const [bx1, by1, bx2, by2] = getCommonBounds(els);
    const bw = Math.max(1, bx2 - bx1);
    const bh = Math.max(1, by2 - by1);

    const padX = 72;
    const padTop = 64;
    const padBottom = 68;
    const availW = dims.width - padX * 2;
    const availH = dims.height - padTop - padBottom;
    // Scale down large whiteboards cleanly; allow gentle scale-up up to 1.25x for tiny sketches
    const scale = Math.min(availW / bw, availH / bh, 1.25);

    const fittedW = bw * scale;
    const fittedH = bh * scale;
    const targetX = fx + padX + (availW - fittedW) / 2;
    const targetY = fy + padTop + (availH - fittedH) / 2;

    const frameId = randomId();
    const frame = newFrameElement({
      x: fx,
      y: fy,
      width: dims.width,
      height: dims.height,
      name: slideTitle,
      customData: {
        excalideck: {
          ...DEFAULT_SLIDE_DATA,
          isSlide: true,
          order: slideOrder,
          transition: settings.defaultTransition,
          transitionDuration: settings.defaultDuration,
          backgroundColor: theme.slideBg,
          pattern: theme.pattern,
          notes: `Imported from Excalidraw (${els.length} elements).`,
        } satisfies SlideCustomData,
      },
    });
    (frame as any).id = frameId;

    const transformed = cloneAndTransformElements(els, {
      scale,
      originX: bx1,
      originY: by1,
      targetX,
      targetY,
      assignFrameId: frameId,
    });

    appended.push(...transformed, frame);
    createdFrameIds.push(frameId);
  };

  if (
    importedFrames.length > 0 &&
    (opts.mode === "auto-split-slides" || opts.mode === "replace-deck")
  ) {
    // Convert every imported Frame from excalidraw.com into its own Excalideck slide!
    const sortedFrames = [...importedFrames].sort((a, b) => {
      const rowA = Math.floor(a.y / 350);
      const rowB = Math.floor(b.y / 350);
      return rowA !== rowB ? rowA - rowB : a.x - b.x;
    });

    sortedFrames.forEach((srcFrame, idx) => {
      const children = payload.elements.filter(
        (el) => el.frameId === srcFrame.id && !isFrameLikeElement(el),
      );
      createFittedSlide(
        children.length ? children : [srcFrame],
        startOrder + idx,
        srcFrame.name?.trim() || `${payload.title || "Imported"} · ${idx + 1}`,
        idx,
      );
    });
  } else if (opts.mode === "auto-split-slides") {
    // Spatial cluster splitting for unframed excalidraw.com whiteboards!
    const clusters = clusterFreeformElements(payload.elements);
    clusters.forEach((cluster, idx) => {
      createFittedSlide(
        cluster,
        startOrder + idx,
        clusters.length > 1
          ? `${payload.title || "Excalidraw"} · Part ${idx + 1}`
          : payload.title || "Imported Slide",
        idx,
      );
    });
  } else {
    // Fit the entire drawing cleanly onto one new crisp slide!
    const contentEls = payload.elements.filter((el) => !isFrameLikeElement(el));
    createFittedSlide(
      contentEls.length ? contentEls : payload.elements,
      startOrder,
      payload.title || "Imported from Excalidraw",
      0,
    );
  }

  const combined = [...existingElements, ...appended];
  api.updateScene({
    elements: syncInvalidIndices(combined as OrderedExcalidrawElement[]),
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  });

  applyThemeAndMasterToDeck(api, settings, {
    updateSlideSurfaces: false,
    syncMasterOverlays: true,
  });

  if (opts.autoAnimate && createdFrameIds.length > 0) {
    const animOpts: AutoAnimateOptions = opts.autoAnimateOptions ?? {
      style: "editorial-sketch",
      pacing: "click-beats",
    };
    if (createdFrameIds.length === 1) {
      runAutomaticaAnimator(api, settings, animOpts, createdFrameIds[0]);
    } else {
      for (const fid of createdFrameIds) {
        runAutomaticaAnimator(api, settings, animOpts, fid);
      }
    }
  }

  const firstId = createdFrameIds[0] ?? null;
  if (firstId) {
    const frame = api.getSceneElements().find((e) => e.id === firstId);
    if (frame) {
      api.setViewport({
        target: frame,
        fit: "contain",
        offsets: { top: 76, right: 320, bottom: 72, left: 32 },
        animation: { duration: 480, easing: "expo-out" },
      });
    }
  }

  return {
    slidesCreated: createdFrameIds.length,
    elementsImported: payload.elements.length,
    firstSlideId: firstId,
  };
};
