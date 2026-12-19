import { CaptureUpdateAction } from "@excalidraw/excalidraw";
import { restoreElements } from "@excalidraw/excalidraw/data/restore";
import { syncInvalidIndices } from "@excalidraw/element";

import type {
  ExcalidrawElement,
  OrderedExcalidrawElement,
} from "@excalidraw/element/types";
import type {
  BinaryFileData,
  ExcalidrawImperativeAPI,
} from "@excalidraw/excalidraw/types";

import { resolveSlides } from "./deckEngine";
import { DEFAULT_DECK_SETTINGS } from "./store";
import { getDeckTheme } from "./themes";
import type {
  DeckSettings,
  PresentationMode,
  ResolvedSlide,
  SlideTransitionType,
  StageTool,
} from "./types";

export interface EmbedPlayerConfig {
  /** Strip all editor chrome and isolate from local IndexedDB/localStorage */
  embed: boolean;
  /** Optional URL to a `.excalideck.json` or `.excalidraw` file fetched on mount */
  deckUrl: string | null;
  /** Auto-enter 60fps presentation stage as soon as the deck loads */
  present: boolean;
  /** Initial 0-based slide index (derived from ?slide=1..N or ?slideIndex=0..N-1) */
  initialSlideIndex: number;
  /** Initial build step on the starting slide */
  initialStep: number;
  /** Show auto-hiding floating stage HUD controls (default true; ?controls=0 hides) */
  showControls: boolean;
  /** Show bottom progress bar (default true; ?progress=0 hides) */
  showProgress: boolean;
  /** Optional explicit theme override (?theme=light|dark) */
  themeOverride: "light" | "dark" | null;
  /** Load the bundled 7-slide showcase deck when ?demo=1 is passed */
  loadDemo: boolean;
}

const isTruthyFlag = (val: string | null): boolean =>
  val === "1" || val === "true" || val === "yes" || val === "";

const isFalsyFlag = (val: string | null): boolean =>
  val === "0" || val === "false" || val === "no";

/**
 * Parses URL search parameters for Excalideck's embed & direct-player modes:
 *   ?embed=1&deckUrl=https://.../deck.excalideck.json&present=1
 *   ?embed=1&present=1&controls=0&slide=2
 */
export const parseEmbedConfig = (
  search: string = typeof window !== "undefined" ? window.location.search : "",
): EmbedPlayerConfig => {
  const params = new URLSearchParams(search);
  const rawEmbed = params.get("embed");
  const embed = params.has("embed") && !isFalsyFlag(rawEmbed) && isTruthyFlag(rawEmbed);

  const deckUrlRaw = params.get("deckUrl") ?? params.get("deck");
  const deckUrl = deckUrlRaw && deckUrlRaw.trim() ? deckUrlRaw.trim() : null;

  const rawPresent = params.get("present");
  // In embed mode, default to presenting automatically unless ?present=0 is explicitly passed
  const present = params.has("present")
    ? !isFalsyFlag(rawPresent) && isTruthyFlag(rawPresent)
    : embed;

  let initialSlideIndex = 0;
  const slideIndexParam = params.get("slideIndex");
  const slideParam = params.get("slide");
  if (slideIndexParam !== null && /^\d+$/.test(slideIndexParam)) {
    initialSlideIndex = Math.max(0, parseInt(slideIndexParam, 10));
  } else if (slideParam !== null && /^\d+$/.test(slideParam)) {
    // ?slide=1 is 1-based for human-friendly URLs
    initialSlideIndex = Math.max(0, parseInt(slideParam, 10) - 1);
  }

  const stepParam = params.get("step");
  const initialStep =
    stepParam !== null && /^\d+$/.test(stepParam)
      ? Math.max(0, parseInt(stepParam, 10))
      : 0;

  const showControls = !isFalsyFlag(params.get("controls"));
  const showProgress = !isFalsyFlag(params.get("progress"));

  const rawTheme = params.get("theme");
  const themeOverride =
    rawTheme === "dark" || rawTheme === "light" ? rawTheme : null;

  const rawDemo = params.get("demo");
  const loadDemo = params.has("demo") && !isFalsyFlag(rawDemo) && isTruthyFlag(rawDemo);

  return {
    embed,
    deckUrl,
    present,
    initialSlideIndex,
    initialStep,
    showControls,
    showProgress,
    themeOverride,
    loadDemo,
  };
};

export interface ExcalideckJsonPayload {
  type?: string;
  version?: number;
  source?: string;
  elements: readonly ExcalidrawElement[];
  appState?: Record<string, any>;
  files?: Record<string, BinaryFileData>;
  excalideck?: {
    version?: number;
    settings?: Partial<DeckSettings>;
  };
}

export interface EmbedSlideSummary {
  id: string;
  index: number;
  title: string;
  maxStep: number;
  transition: SlideTransitionType;
  notes: string;
  skip: boolean;
}

export type EmbedInboundMessage =
  | {
      type: "excalideck:load" | "EXCALIDECK_LOAD";
      deck: ExcalideckJsonPayload | string;
      present?: boolean;
      slideIndex?: number;
      step?: number;
    }
  | {
      type: "excalideck:loadUrl" | "EXCALIDECK_LOAD_URL";
      deckUrl: string;
      present?: boolean;
      slideIndex?: number;
      step?: number;
    }
  | {
      type: "excalideck:next" | "EXCALIDECK_NEXT";
    }
  | {
      type: "excalideck:prev" | "EXCALIDECK_PREV";
    }
  | {
      type: "excalideck:goto" | "EXCALIDECK_GOTO";
      slideIndex: number;
      step?: number;
      animate?: boolean;
    }
  | {
      type: "excalideck:present" | "EXCALIDECK_PRESENT";
      slideIndex?: number;
    }
  | {
      type: "excalideck:overview" | "EXCALIDECK_OVERVIEW";
    }
  | {
      type: "excalideck:setTool" | "EXCALIDECK_SET_TOOL";
      tool: StageTool;
    }
  | {
      type: "excalideck:confetti" | "EXCALIDECK_CONFETTI";
    }
  | {
      type: "excalideck:getState" | "EXCALIDECK_GET_STATE";
    };

export type EmbedOutboundMessage =
  | {
      type: "excalideck:ready";
      version: 1;
      mode: "embed" | "standard";
    }
  | {
      type: "excalideck:loaded";
      deckTitle: string;
      slideCount: number;
      slides: EmbedSlideSummary[];
      currentSlideIndex: number;
      currentStep: number;
    }
  | {
      type: "excalideck:state";
      mode: PresentationMode;
      currentSlideIndex: number;
      currentStep: number;
      totalSlides: number;
      maxStep: number;
      slideId: string | null;
      slideTitle: string;
      notes: string;
      stageTool: StageTool;
    }
  | {
      type: "excalideck:escape";
    }
  | {
      type: "excalideck:error";
      code: "FETCH_FAILED" | "INVALID_DECK" | "EMPTY_DECK";
      message: string;
    };

export const postEmbedEvent = (message: EmbedOutboundMessage): void => {
  if (typeof window === "undefined") {
    return;
  }
  try {
    if (window.parent && window.parent !== window) {
      window.parent.postMessage(message, "*");
    }
  } catch {
    // ignore cross-origin postMessage restriction
  }
};

export const parseExcalideckJsonPayload = (
  raw: unknown,
): ExcalideckJsonPayload => {
  const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
  if (
    !parsed ||
    typeof parsed !== "object" ||
    !Array.isArray((parsed as any).elements)
  ) {
    throw new Error(
      "Invalid Excalideck payload: expected JSON object with an `elements` array.",
    );
  }
  return parsed as ExcalideckJsonPayload;
};

export const fetchDeckPayload = async (
  deckUrl: string,
  signal?: AbortSignal,
): Promise<ExcalideckJsonPayload> => {
  const response = await fetch(deckUrl, {
    method: "GET",
    mode: "cors",
    credentials: "omit",
    signal,
  });
  if (!response.ok) {
    throw new Error(
      `Failed to fetch deck (${response.status} ${response.statusText}) from ${deckUrl}`,
    );
  }
  const text = await response.text();
  return parseExcalideckJsonPayload(text);
};

export const summarizeSlidesForEmbed = (
  slides: readonly ResolvedSlide[],
): EmbedSlideSummary[] =>
  slides.map((s) => ({
    id: s.id,
    index: s.index,
    title: s.title,
    maxStep: s.maxStep,
    transition: s.data.transition,
    notes: s.data.notes,
    skip: Boolean(s.data.skip),
  }));

/**
 * Restores and loads a `.excalideck.json` payload directly into an active
 * ExcalidrawImperativeAPI instance, returning the resolved slides and merged DeckSettings.
 */
export const applyDeckPayloadToApi = (
  api: ExcalidrawImperativeAPI,
  payload: ExcalideckJsonPayload,
  fallbackSettings: DeckSettings = DEFAULT_DECK_SETTINGS,
  themeOverride: "light" | "dark" | null = null,
): {
  slides: ResolvedSlide[];
  settings: DeckSettings;
  editorTheme: "light" | "dark";
} => {
  const mergedSettings: DeckSettings = {
    ...fallbackSettings,
    ...(payload.excalideck?.settings ?? {}),
  };
  const deckTheme = getDeckTheme(mergedSettings.themeId);
  const editorTheme: "light" | "dark" =
    themeOverride ??
    (payload.appState?.theme === "dark" || payload.appState?.theme === "light"
      ? payload.appState.theme
      : deckTheme.editorTheme);

  const restored = restoreElements(payload.elements as any, null, {
    repairBindings: true,
    deleteInvisibleElements: true,
  });
  const ordered = syncInvalidIndices(restored as OrderedExcalidrawElement[]);

  if (payload.files && typeof payload.files === "object") {
    const fileEntries = Object.values(payload.files).filter(Boolean);
    if (fileEntries.length > 0) {
      api.addFiles(fileEntries);
    }
  }

  api.updateScene({
    elements: ordered,
    appState: {
      viewBackgroundColor:
        payload.appState?.viewBackgroundColor ?? deckTheme.canvasBg,
      theme: editorTheme,
      isLoading: false,
    },
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  });

  const slides = resolveSlides(ordered, mergedSettings);
  return {
    slides,
    settings: mergedSettings,
    editorTheme,
  };
};
