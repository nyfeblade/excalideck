import type { CameraEasing } from "@excalidraw/excalidraw";
import type {
  ExcalidrawElement,
  ExcalidrawFrameLikeElement,
  NonDeleted,
  NonDeletedExcalidrawElement,
} from "@excalidraw/element/types";

export type SlideTransitionType =
  | "spatial-swoop"
  | "spatial-glide"
  | "magic-move"
  | "zoom-dive"
  | "dissolve"
  | "cut";

export type SlidePattern = "none" | "dots" | "grid" | "paper";

export type SlideAspectRatio = "16:9" | "4:3";

export type ElementEntranceEffect =
  | "none"
  | "draw-on"
  | "fade"
  | "pop"
  | "slide-up"
  | "slide-down"
  | "slide-left"
  | "slide-right"
  | "zoom"
  | "wipe-right"
  | "spin-in";

export interface SlideCustomData {
  isSlide: true;
  order: number;
  transition: SlideTransitionType;
  transitionDuration: number;
  flightArc: number;
  easing: CameraEasing;
  notes: string;
  backgroundColor?: string;
  pattern?: SlidePattern;
  skip?: boolean;
  autoAdvanceSec?: number;
}

export interface ElementDeckCustomData {
  /** 0 = shown on slide entry; 1, 2, 3... = click-to-reveal build order */
  step?: number;
  entrance?: ElementEntranceEffect;
  duration?: number;
  delay?: number;
  /** Shared key pairing elements across adjacent slides for Magic Move morphing */
  magicId?: string;
  /** Target slide frame ID for Nested Zoom-Dive Decks (click box mid-talk to dive in!) */
  zoomTargetSlideId?: string;
  /** Managed by deck master footer / slide-number sync */
  isMasterElement?: boolean;
  masterRole?: "footer" | "slide-number";
}

export type DeckThemeId =
  | "sketch-light"
  | "midnight-ink"
  | "warm-paper"
  | "blueprint"
  | "chalkboard"
  | "swiss-mono";

export interface DeckTheme {
  id: DeckThemeId;
  name: string;
  description: string;
  editorTheme: "light" | "dark";
  canvasBg: string;
  slideBg: string;
  pattern: SlidePattern;
  textPrimary: string;
  textMuted: string;
  accent: string;
  accentSoft: string;
  secondary: string;
  secondarySoft: string;
  highlight: string;
  highlightSoft: string;
  cardBg: string;
  cardStroke: string;
  swatches: readonly string[];
}

export interface DeckSettings {
  title: string;
  author: string;
  themeId: DeckThemeId;
  aspectRatio: SlideAspectRatio;
  showSlideNumbers: boolean;
  footerText: string;
  defaultTransition: SlideTransitionType;
  defaultDuration: number;
}

export interface ResolvedSlide {
  id: string;
  frame: NonDeleted<ExcalidrawFrameLikeElement>;
  title: string;
  index: number;
  data: SlideCustomData;
  elements: NonDeletedExcalidrawElement[];
  maxStep: number;
  stepCounts: Map<number, number>;
}

export type PresentationMode = "edit" | "present" | "overview";

export type StageTool =
  | "pointer"
  | "laser"
  | "spotlight"
  | "ink"
  | "blackout"
  | "whiteout";

export type SlideTemplateId =
  | "hero-title"
  | "section-divider"
  | "two-column"
  | "architecture-flow"
  | "kpi-trio"
  | "comparison"
  | "timeline"
  | "quote"
  | "code-diagram"
  | "blank";

export type SpatialLayoutPreset = "strip" | "grid" | "spiral" | "diagonal";

export interface PresenterSlideSnapshot {
  id: string;
  index: number;
  title: string;
  notes: string;
  transition: SlideTransitionType;
  maxStep: number;
  skip: boolean;
  thumbnailDataUrl?: string;
}

export type PresenterSyncMessage =
  | {
      type: "DECK_SYNC";
      sessionId: string;
      deckTitle: string;
      slides: PresenterSlideSnapshot[];
      currentSlideIndex: number;
      currentStep: number;
      mode: PresentationMode;
      stageTool: StageTool;
      timestamp: number;
    }
  | {
      type: "REQUEST_SYNC";
      sessionId: string;
    }
  | {
      type: "PRESENTER_DISCONNECT";
      sessionId: string;
    }
  | {
      type: "CMD_NEXT";
      sessionId: string;
    }
  | {
      type: "CMD_PREV";
      sessionId: string;
    }
  | {
      type: "CMD_GOTO";
      sessionId: string;
      slideIndex: number;
      step?: number;
    }
  | {
      type: "CMD_SET_TOOL";
      sessionId: string;
      tool: StageTool;
    }
  | {
      type: "CMD_TOGGLE_OVERVIEW";
      sessionId: string;
    }
  | {
      type: "CMD_UPDATE_NOTES";
      sessionId: string;
      slideId: string;
      notes: string;
    }
  | {
      type: "CMD_CONFETTI";
      sessionId: string;
    }
  | {
      type: "REMOTE_POINTER";
      sessionId: string;
      /** Normalized 0..1 coordinates inside active slide frame */
      nx: number;
      ny: number;
      active: boolean;
      tool: "laser" | "spotlight";
    };

export const SLIDE_DIMENSIONS: Record<
  SlideAspectRatio,
  { width: number; height: number }
> = {
  "16:9": { width: 1280, height: 720 },
  "4:3": { width: 1024, height: 768 },
};

export const DEFAULT_SLIDE_DATA: SlideCustomData = {
  isSlide: true,
  order: 0,
  transition: "spatial-swoop",
  transitionDuration: 720,
  flightArc: 0.36,
  easing: "expo-out",
  notes: "",
  backgroundColor: "#ffffff",
  pattern: "dots",
  skip: false,
};

export const getSlideCustomData = (
  element: ExcalidrawElement,
): Partial<SlideCustomData> | undefined => {
  const raw = (element.customData as Record<string, any> | undefined)
    ?.excalideck;
  return raw && typeof raw === "object"
    ? (raw as Partial<SlideCustomData>)
    : undefined;
};

export const getElementDeckData = (
  element: ExcalidrawElement,
): ElementDeckCustomData => {
  const raw = (element.customData as Record<string, any> | undefined)
    ?.excalideck;
  return raw && typeof raw === "object" ? (raw as ElementDeckCustomData) : {};
};
