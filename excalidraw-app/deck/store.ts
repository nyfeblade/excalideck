import { atom } from "../app-jotai";

import type {
  AutoAnimateIntensity,
  AutoAnimatePacing,
  AutoAnimateStyle,
} from "./autoAnimator";
import type {
  DeckSettings,
  PresentationMode,
  StageTool,
} from "./types";

const DECK_SETTINGS_STORAGE_KEY = "excalideck-settings-v1";

export const DEFAULT_DECK_SETTINGS: DeckSettings = {
  title: "Untitled Excalideck",
  author: "",
  themeId: "sketch-light",
  aspectRatio: "16:9",
  showSlideNumbers: true,
  footerText: "Excalideck",
  defaultTransition: "spatial-swoop",
  defaultDuration: 720,
};

const loadInitialDeckSettings = (): DeckSettings => {
  try {
    const raw = window.localStorage.getItem(DECK_SETTINGS_STORAGE_KEY);
    if (!raw) {
      return DEFAULT_DECK_SETTINGS;
    }
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_DECK_SETTINGS,
      ...parsed,
    };
  } catch {
    return DEFAULT_DECK_SETTINGS;
  }
};

export const persistDeckSettings = (settings: DeckSettings) => {
  try {
    const serialized = JSON.stringify(settings);
    if (window.localStorage.getItem(DECK_SETTINGS_STORAGE_KEY) === serialized) {
      return;
    }
    window.localStorage.setItem(DECK_SETTINGS_STORAGE_KEY, serialized);
  } catch {
    // ignore quota errors
  }
};

export const deckSettingsAtom = atom<DeckSettings>(loadInitialDeckSettings());

export const presentationModeAtom = atom<PresentationMode>("edit");

export const currentSlideIndexAtom = atom<number>(0);

export const currentBuildStepAtom = atom<number>(0);

export const activeSlideIdAtom = atom<string | null>(null);

export const stageToolAtom = atom<StageTool>("pointer");

export const slideStripVisibleAtom = atom<boolean>(true);

export const cameraPathsVisibleAtom = atom<boolean>(true);

export const buildBadgesVisibleAtom = atom<boolean>(true);

export const deckGeneratorOpenAtom = atom<boolean>(false);

export const deckExportModalOpenAtom = atom<boolean>(false);

export const importModalOpenAtom = atom<boolean>(false);

export const importModalInitialTabAtom = atom<"pptx" | "link" | "file" | "json">("pptx");

export const autoAnimateModalOpenAtom = atom<boolean>(false);

export const prKeynoteModalOpenAtom = atom<boolean>(false);

export interface ZoomDiveFrame {
  fromSlideIndex: number;
  fromSlideId: string;
  fromSlideTitle: string;
  targetSlideId: string;
  targetSlideTitle: string;
}

export const zoomDiveStackAtom = atom<ZoomDiveFrame[]>([]);

export const autoAnimateStyleAtom = atom<AutoAnimateStyle>("editorial-sketch");

export const autoAnimateIntensityAtom = atom<AutoAnimateIntensity>("balanced");

export const autoAnimatePacingAtom = atom<AutoAnimatePacing>("click-beats");

export const replayBannerAtom = atom<string | null>(null);

export const deckSidebarTabAtom = atom<"slides" | "animate" | "theme">("slides");

export const deckSceneRevisionAtom = atom<number>(0);

export const inkColorAtom = atom<string>("#e03131");

export const laserColorAtom = atom<string>("#ff3b5c");

export const remotePointerAtom = atom<{
  nx: number;
  ny: number;
  active: boolean;
  tool: "laser" | "spotlight";
} | null>(null);

export const confettiBurstAtom = atom<number>(0);

export interface EmbedPlayerStatus {
  state: "idle" | "loading" | "waiting" | "ready" | "error";
  message?: string;
}

export const embedStatusAtom = atom<EmbedPlayerStatus>({ state: "idle" });

export const DECK_SYNC_CHANNEL_NAME = "excalideck-presenter-sync-v1";
export const DECK_SNAPSHOT_STORAGE_KEY = "excalideck-presenter-snapshot-v1";

export const getOrCreateDeckSessionId = (): string => {
  const params = new URLSearchParams(window.location.search);
  const fromUrl = params.get("session");
  if (fromUrl) {
    return fromUrl;
  }
  const key = "excalideck-session-id";
  let id = window.sessionStorage.getItem(key);
  if (!id) {
    id = `deck-${Math.random().toString(36).slice(2, 10)}`;
    window.sessionStorage.setItem(key, id);
  }
  return id;
};
