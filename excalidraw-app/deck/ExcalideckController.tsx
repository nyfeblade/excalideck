import React, { useCallback, useEffect, useMemo, useRef } from "react";

import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

import { useAtom, useAtomValue } from "../app-jotai";
import { computeElementsSignature } from "../data/LocalData";

import { deckAnimator } from "./animationEngine";
import { AutoAnimateModal } from "./components/AutoAnimateModal";
import { CameraPathOverlay } from "./components/CameraPathOverlay";
import { ExportDeckModal } from "./components/ExportDeckModal";
import { ImportExcalidrawModal } from "./components/ImportExcalidrawModal";
import { MarkdownGeneratorModal } from "./components/MarkdownGeneratorModal";
import { PRKeynoteModal } from "./components/PRKeynoteModal";
import { PresentationStage } from "./components/PresentationStage";
import { renderSlideThumbnailDataUrl } from "./components/SlideThumbnail";
import { SlideStripBar } from "./components/SlideStripBar";
import { resolveSlides, updateSlideMetadata } from "./deckEngine";
import {
  applyDeckPayloadToApi,
  fetchDeckPayload,
  parseEmbedConfig,
  parseExcalideckJsonPayload,
  postEmbedEvent,
  summarizeSlidesForEmbed,
  type EmbedInboundMessage,
  type EmbedPlayerConfig,
  type ExcalideckJsonPayload,
} from "./embedPlayer";
import {
  insertImportedPptxIntoDeck,
  loadFromPptxFile,
} from "./pptxImporter";
import { loadShowcaseDeck } from "./showcaseDeck";
import {
  DECK_SNAPSHOT_STORAGE_KEY,
  DECK_SYNC_CHANNEL_NAME,
  activeSlideIdAtom,
  confettiBurstAtom,
  currentBuildStepAtom,
  currentSlideIndexAtom,
  deckSceneRevisionAtom,
  deckSettingsAtom,
  embedStatusAtom,
  getOrCreateDeckSessionId,
  persistDeckSettings,
  presentationModeAtom,
  remotePointerAtom,
  replayBannerAtom,
  stageToolAtom,
  zoomDiveStackAtom,
} from "./store";
import type {
  PresenterSlideSnapshot,
  PresenterSyncMessage,
  ResolvedSlide,
} from "./types";

import "./deck.scss";

const FIRST_LOAD_FLAG_KEY = "excalideck-seeded-showcase-v1";

export interface ExcalideckActions {
  slides: ResolvedSlide[];
  embedConfig: EmbedPlayerConfig;
  startPresent: (slideIndex?: number, openConsole?: boolean) => void;
  exitPresent: () => void;
  enterOverview: () => void;
  openPresenterConsole: () => void;
  nextStepOrSlide: () => void;
  prevStepOrSlide: () => void;
  goToSlide: (
    index: number,
    step?: number,
    opts?: { playEntryAnimations?: boolean },
  ) => void;
  zoomDiveIntoSlide: (targetSlideId: string) => void;
  zoomOutOfDive: () => void;
  loadDeckPayload: (
    raw: ExcalideckJsonPayload | string,
    opts?: { present?: boolean; slideIndex?: number; step?: number },
  ) => ResolvedSlide[];
}

/**
 * Custom hook owning all Excalideck runtime orchestration:
 * - Reactive slide resolution from Excalidraw scene
 * - Cinema Presentation Mode lifecycle + spatial camera + Magic Move + build steps
 * - URL-driven `?embed=1&deckUrl=...&present=1` player + bidirectional `postMessage` bridge
 * - Bidirectional BroadcastChannel sync with Dual-Screen Presenter Console
 * - First-visit Showcase Deck onboarding
 */
export const useExcalideckController = (
  api: ExcalidrawImperativeAPI | null,
  options?: {
    embedConfig?: EmbedPlayerConfig;
    onApplyEditorTheme?: (theme: "light" | "dark") => void;
  },
): ExcalideckActions => {
  const embedConfig = useMemo(
    () => options?.embedConfig ?? parseEmbedConfig(),
    [options?.embedConfig],
  );
  const onApplyEditorThemeRef = useRef(options?.onApplyEditorTheme);
  onApplyEditorThemeRef.current = options?.onApplyEditorTheme;

  const [mode, setMode] = useAtom(presentationModeAtom);
  const [currentSlideIndex, setCurrentSlideIndex] = useAtom(
    currentSlideIndexAtom,
  );
  const [currentStep, setCurrentStep] = useAtom(currentBuildStepAtom);
  const [activeSlideId, setActiveSlideId] = useAtom(activeSlideIdAtom);
  const [stageTool, setStageTool] = useAtom(stageToolAtom);
  const [settings, setSettings] = useAtom(deckSettingsAtom);
  const [sceneRevision, bumpRevision] = useAtom(deckSceneRevisionAtom);
  const [, setRemotePointer] = useAtom(remotePointerAtom);
  const [, triggerConfetti] = useAtom(confettiBurstAtom);
  const [, setEmbedStatus] = useAtom(embedStatusAtom);
  const [zoomDiveStack, setZoomDiveStack] = useAtom(zoomDiveStackAtom);
  const zoomDiveStackRef = useRef(zoomDiveStack);
  zoomDiveStackRef.current = zoomDiveStack;

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const sessionId = useMemo(() => getOrCreateDeckSessionId(), []);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const lastSceneSigRef = useRef<string>("");
  const presenterConnectedRef = useRef<boolean>(false);
  const lastBroadcastKeyRef = useRef<string>("");
  const savedEditorPrefsRef = useRef<{
    viewModeEnabled: boolean;
    zenModeEnabled: boolean;
    frameName: boolean;
    frameOutline: boolean;
    frameClip: boolean;
  } | null>(null);

  // Purge any legacy multi-MB presenter snapshot blob left in localStorage
  useEffect(() => {
    try {
      window.localStorage.removeItem(DECK_SNAPSHOT_STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  // Subscribe to Excalidraw scene changes ONLY when element structure/versions actually changed.
  // Excalidraw's <App>.componentDidUpdate fires `onChange` on every React re-render — diffing
  // the element signature prevents an infinite re-render + storage write loop while idle!
  useEffect(() => {
    if (!api) {
      return;
    }
    lastSceneSigRef.current = computeElementsSignature(api.getSceneElements());
    let timer: number | null = null;
    const unsub = api.onChange((elements) => {
      const nextSig = computeElementsSignature(elements);
      if (nextSig === lastSceneSigRef.current) {
        return;
      }
      lastSceneSigRef.current = nextSig;
      if (timer !== null) {
        window.clearTimeout(timer);
      }
      timer = window.setTimeout(() => {
        timer = null;
        bumpRevision((n) => n + 1);
      }, 180);
    });
    return () => {
      unsub();
      if (timer !== null) {
        window.clearTimeout(timer);
      }
    };
  }, [api, bumpRevision]);

  // Auto-seed the 7-slide showcase deck on first visit if canvas is empty!
  // Skipped in embed / deckUrl mode so embedded iframes never flash or write localStorage.
  useEffect(() => {
    if (!api) {
      return;
    }
    if (embedConfig.embed || embedConfig.deckUrl) {
      return;
    }
    let cancelled = false;
    let timer: number | null = null;
    let attempts = 0;

    const trySeedShowcase = () => {
      if (cancelled) {
        return;
      }
      // Wait for async IndexedDB scene hydration to finish before checking emptiness
      if (api.getAppState().isLoading && attempts < 20) {
        attempts++;
        timer = window.setTimeout(trySeedShowcase, 120);
        return;
      }
      const elements = api.getSceneElements();
      const alreadySeeded = window.localStorage.getItem(FIRST_LOAD_FLAG_KEY);
      if (elements.length === 0 && !alreadySeeded) {
        window.localStorage.setItem(FIRST_LOAD_FLAG_KEY, "1");
        loadShowcaseDeck(api, settings);
        lastSceneSigRef.current = computeElementsSignature(
          api.getSceneElements(),
        );
        bumpRevision((n) => n + 1);
        // Open the Excalideck sidebar tab so the user immediately sees the slides!
        api.toggleSidebar({ name: "default", tab: "presentation", force: true });
      }
    };

    timer = window.setTimeout(trySeedShowcase, 350);
    return () => {
      cancelled = true;
      if (timer !== null) {
        window.clearTimeout(timer);
      }
    };
    // Run only once when API mounts
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api, embedConfig.embed, embedConfig.deckUrl]);

  // Resolve sorted slides from scene elements
  const slides = useMemo(() => {
    if (!api) {
      return [];
    }
    void sceneRevision;
    return resolveSlides(api.getSceneElements(), settings);
  }, [api, sceneRevision, settings]);

  // Refs for latest state inside event/BroadcastChannel handlers
  const slidesRef = useRef(slides);
  slidesRef.current = slides;
  const slideIndexRef = useRef(currentSlideIndex);
  slideIndexRef.current = currentSlideIndex;
  const stepRef = useRef(currentStep);
  stepRef.current = currentStep;
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const activeSlideIdRef = useRef(activeSlideId);
  activeSlideIdRef.current = activeSlideId;

  const getPopulatedSteps = (slide: ResolvedSlide): number[] => {
    const nonZero = [...slide.stepCounts.keys()]
      .filter((s) => s > 0)
      .sort((a, b) => a - b);
    return [0, ...nonZero];
  };

  const findNextVisibleIndex = useCallback(
    (fromIdx: number, dir: 1 | -1): number | null => {
      const list = slidesRef.current;
      let idx = fromIdx + dir;
      while (idx >= 0 && idx < list.length) {
        if (!list[idx].data.skip) {
          return idx;
        }
        idx += dir;
      }
      return null;
    },
    [],
  );

  const openPresenterConsole = useCallback(() => {
    presenterConnectedRef.current = true;
    const url = `${window.location.origin}${window.location.pathname}?presenter=1&session=${encodeURIComponent(
      sessionId,
    )}`;
    window.open(
      url,
      "excalideck-presenter-console",
      "width=1280,height=800,menubar=no,toolbar=no,location=no",
    );
  }, [sessionId]);

  const enterStageChrome = useCallback(() => {
    if (!api) {
      return;
    }
    if (!savedEditorPrefsRef.current) {
      const st = api.getAppState();
      savedEditorPrefsRef.current = {
        viewModeEnabled: st.viewModeEnabled,
        zenModeEnabled: st.zenModeEnabled,
        frameName: st.frameRendering.name,
        frameOutline: st.frameRendering.outline,
        frameClip: st.frameRendering.clip,
      };
    }
    api.toggleSidebar({ name: "default", force: false });
    api.updateFrameRendering({
      enabled: true,
      name: false,
      outline: false,
      clip: true,
    });
    api.updateScene({
      appState: {
        viewModeEnabled: true,
        zenModeEnabled: true,
        selectedElementIds: {},
      },
    });
  }, [api]);

  const restoreEditorChrome = useCallback(() => {
    if (!api) {
      return;
    }
    deckAnimator.clearOverrides(api);
    const saved = savedEditorPrefsRef.current;
    savedEditorPrefsRef.current = null;
    api.updateFrameRendering({
      enabled: true,
      name: saved?.frameName ?? true,
      outline: saved?.frameOutline ?? true,
      clip: saved?.frameClip ?? true,
    });
    api.updateScene({
      appState: {
        viewModeEnabled: saved?.viewModeEnabled ?? false,
        zenModeEnabled: saved?.zenModeEnabled ?? false,
      },
    });
    setStageTool("pointer");
    setRemotePointer(null);
  }, [api, setStageTool, setRemotePointer]);

  const goToSlide = useCallback(
    (
      targetIdx: number,
      targetStep = 0,
      opts?: { playEntryAnimations?: boolean },
    ) => {
      if (!api) {
        return;
      }
      const list = slidesRef.current;
      if (!list.length) {
        return;
      }
      const clampedIdx = Math.max(0, Math.min(list.length - 1, targetIdx));
      const fromSlide =
        modeRef.current === "present"
          ? list[slideIndexRef.current] ?? null
          : null;
      const toSlide = list[clampedIdx];
      const clampedStep = Math.max(0, Math.min(toSlide.maxStep, targetStep));

      if (modeRef.current !== "present") {
        enterStageChrome();
        modeRef.current = "present";
        setMode("present");
      }

      // Synchronously update refs so rapid Space / Arrow presses always step in exact order!
      slideIndexRef.current = clampedIdx;
      stepRef.current = clampedStep;
      activeSlideIdRef.current = toSlide.id;

      setCurrentSlideIndex(clampedIdx);
      setCurrentStep(clampedStep);
      setActiveSlideId(toSlide.id);

      deckAnimator.transitionToSlide({
        api,
        fromSlide,
        toSlide,
        targetStep: clampedStep,
        playEntryAnimations: opts?.playEntryAnimations ?? clampedStep === 0,
      });
    },
    [
      api,
      enterStageChrome,
      setMode,
      setCurrentSlideIndex,
      setCurrentStep,
      setActiveSlideId,
    ],
  );

  const startPresent = useCallback(
    (slideIndex = 0, openConsole = false) => {
      if (!api) {
        return;
      }
      const list = slidesRef.current;
      if (!list.length) {
        api.setToast({
          message: "Add at least one slide frame before presenting!",
          duration: 2400,
        });
        return;
      }

      let startIdx = Math.max(0, Math.min(list.length - 1, slideIndex));
      if (list[startIdx]?.data.skip) {
        startIdx = findNextVisibleIndex(startIdx - 1, 1) ?? 0;
      }

      enterStageChrome();
      modeRef.current = "present";
      slideIndexRef.current = startIdx;
      stepRef.current = 0;
      activeSlideIdRef.current = list[startIdx].id;

      setStageTool("pointer");
      setMode("present");
      setCurrentSlideIndex(startIdx);
      setCurrentStep(0);
      setActiveSlideId(list[startIdx].id);

      deckAnimator.transitionToSlide({
        api,
        fromSlide: null,
        toSlide: list[startIdx],
        targetStep: 0,
        immediate: false,
        playEntryAnimations: true,
      });

      if (openConsole) {
        openPresenterConsole();
      }
    },
    [
      api,
      findNextVisibleIndex,
      enterStageChrome,
      setStageTool,
      setMode,
      setCurrentSlideIndex,
      setCurrentStep,
      setActiveSlideId,
      openPresenterConsole,
    ],
  );

  const exitPresent = useCallback(() => {
    if (embedConfig.embed) {
      // In embedded player mode, never drop back into editor chrome!
      if (document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {});
      }
      postEmbedEvent({ type: "excalideck:escape" });
      return;
    }
    restoreEditorChrome();
    modeRef.current = "edit";
    setMode("edit");
    setZoomDiveStack([]);
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
    const active = slidesRef.current[slideIndexRef.current];
    if (api && active) {
      window.setTimeout(() => {
        api.setViewport({
          target: active.frame,
          fit: "contain",
          offsets: { top: 76, right: 320, bottom: 72, left: 32 },
          animation: { duration: 420, easing: "expo-out" },
        });
      }, 40);
    }
  }, [api, embedConfig.embed, restoreEditorChrome, setMode]);

  const enterOverview = useCallback(() => {
    if (!api) {
      return;
    }
    const list = slidesRef.current;
    if (!list.length) {
      return;
    }
    if (modeRef.current === "overview") {
      // Swoop back into active slide
      const target = list[slideIndexRef.current] ?? list[0];
      enterStageChrome();
      modeRef.current = "present";
      setMode("present");
      deckAnimator.transitionToSlide({
        api,
        fromSlide: null,
        toSlide: target,
        targetStep: stepRef.current,
        playEntryAnimations: false,
      });
      return;
    }

    enterStageChrome();
    deckAnimator.clearOverrides(api);
    modeRef.current = "overview";
    setMode("overview");
    api.setViewport({
      target: list.map((s) => s.frame),
      fit: "contain",
      offsets: { top: 88, right: 64, bottom: 64, left: 64 },
      animation: { duration: 680, easing: "expo-out", flightArc: 0.15 },
    });
  }, [api, enterStageChrome, setMode]);

  const nextStepOrSlide = useCallback(() => {
    if (!api) {
      return;
    }
    const list = slidesRef.current;
    const current = list[slideIndexRef.current];
    if (!current) {
      return;
    }
    const steps = getPopulatedSteps(current);
    const nextStep = steps.find((s) => s > stepRef.current);
    if (nextStep !== undefined) {
      stepRef.current = nextStep;
      setCurrentStep(nextStep);
      deckAnimator.animateBuildStep({
        api,
        slide: current,
        step: nextStep,
      });
      return;
    }
    const nextIdx = findNextVisibleIndex(slideIndexRef.current, 1);
    if (nextIdx !== null) {
      goToSlide(nextIdx, 0, { playEntryAnimations: true });
    }
  }, [api, findNextVisibleIndex, goToSlide, setCurrentStep]);

  const prevStepOrSlide = useCallback(() => {
    if (!api) {
      return;
    }
    const list = slidesRef.current;
    const current = list[slideIndexRef.current];
    if (!current) {
      return;
    }
    const steps = getPopulatedSteps(current);
    const prevSteps = steps.filter((s) => s < stepRef.current);
    if (prevSteps.length > 0) {
      const prevStep = prevSteps[prevSteps.length - 1];
      stepRef.current = prevStep;
      setCurrentStep(prevStep);
      deckAnimator.applySteadyState(api, current, prevStep);
      return;
    }
    const prevIdx = findNextVisibleIndex(slideIndexRef.current, -1);
    if (prevIdx !== null) {
      const prevSlide = list[prevIdx];
      goToSlide(prevIdx, prevSlide.maxStep, { playEntryAnimations: false });
    }
  }, [api, findNextVisibleIndex, goToSlide, setCurrentStep]);

  // Global Edit-mode keyboard shortcut: Shift+Enter to Present from active slide
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (modeRef.current !== "edit") {
        return;
      }
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        (e.target as HTMLElement | null)?.isContentEditable
      ) {
        return;
      }
      if (e.shiftKey && e.key === "Enter" && slidesRef.current.length > 0) {
        e.preventDefault();
        const activeIdx = Math.max(
          0,
          slidesRef.current.findIndex((s) => s.id === activeSlideIdRef.current),
        );
        startPresent(activeIdx, false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [startPresent]);

  // Global drag-and-drop support for .pptx PowerPoint files straight onto the canvas!
  useEffect(() => {
    if (!api || embedConfig.embed) {
      return;
    }
    const onDrop = async (e: DragEvent) => {
      if (modeRef.current !== "edit") {
        return;
      }
      const files = Array.from(e.dataTransfer?.files ?? []);
      const pptxFile = files.find((f) =>
        f.name.toLowerCase().endsWith(".pptx"),
      );
      if (!pptxFile) {
        return;
      }
      // Don't double-handle if the user dropped inside the Import modal itself
      const targetEl = e.target as HTMLElement | null;
      if (targetEl?.closest(".excalideck-modal")) {
        return;
      }
      e.preventDefault();
      e.stopPropagation();

      api.setToast({
        message: `Importing PowerPoint slides from ${pptxFile.name}…`,
        duration: 2400,
      });
      try {
        const parsed = await loadFromPptxFile(pptxFile);
        const nextSettings = {
          ...settingsRef.current,
          title: parsed.title || settingsRef.current.title,
          author: parsed.author || settingsRef.current.author,
          aspectRatio: parsed.aspectRatio,
        };
        settingsRef.current = nextSettings;
        setSettings(nextSettings);
        persistDeckSettings(nextSettings);

        const result = insertImportedPptxIntoDeck(api, parsed, nextSettings, {
          mode: "replace",
          autoAnimate: false,
        });
        lastSceneSigRef.current = computeElementsSignature(
          api.getSceneElements(),
        );
        bumpRevision((n) => n + 1);
        if (result.firstSlideId) {
          setActiveSlideId(result.firstSlideId);
          const nextSlides = resolveSlides(
            api.getSceneElements(),
            nextSettings,
          );
          const first = nextSlides.find((s) => s.id === result.firstSlideId);
          if (first) {
            window.setTimeout(() => {
              api.setViewport({
                target: first.frame,
                fit: "contain",
                offsets: { top: 76, right: 320, bottom: 72, left: 32 },
                animation: { duration: 460, easing: "expo-out" },
              });
            }, 40);
          }
        }
        api.setToast({
          message: `Imported ${result.slidesImported} PowerPoint slide${
            result.slidesImported === 1 ? "" : "s"
          } (${result.elementsImported} elements${
            result.notesImported > 0 ? `, ${result.notesImported} notes` : ""
          })!`,
          duration: 3800,
        });
      } catch (err: any) {
        api.setToast({
          message: err?.message || "Failed to import .pptx presentation.",
          duration: 4000,
        });
      }
    };

    window.addEventListener("drop", onDrop, true);
    return () => window.removeEventListener("drop", onDrop, true);
  }, [api, bumpRevision, embedConfig.embed, setActiveSlideId, setSettings]);

  // BroadcastChannel Dual-Screen Presenter Console Sync (in-memory IPC ONLY — never writes to localStorage!)
  const broadcastSync = useCallback(
    async (force = false) => {
      if (!api || (!presenterConnectedRef.current && !force)) {
        return;
      }
      const list = slidesRef.current;
      const syncKey = `${lastSceneSigRef.current}|${settings.title}|${list.length}|${slideIndexRef.current}|${stepRef.current}|${modeRef.current}|${stageTool}`;
      if (!force && syncKey === lastBroadcastKeyRef.current) {
        return;
      }
      lastBroadcastKeyRef.current = syncKey;

      const snapshots: PresenterSlideSnapshot[] = await Promise.all(
        list.map(async (s) => {
          let thumb: string | undefined;
          try {
            thumb = await renderSlideThumbnailDataUrl(api, s, 640);
          } catch {
            thumb = undefined;
          }
          return {
            id: s.id,
            index: s.index,
            title: s.title,
            notes: s.data.notes,
            transition: s.data.transition,
            maxStep: s.maxStep,
            skip: Boolean(s.data.skip),
            thumbnailDataUrl: thumb,
          };
        }),
      );

      const payload: PresenterSyncMessage = {
        type: "DECK_SYNC",
        sessionId,
        deckTitle: settings.title,
        slides: snapshots,
        currentSlideIndex: slideIndexRef.current,
        currentStep: stepRef.current,
        mode: modeRef.current,
        stageTool,
        timestamp: Date.now(),
      };

      channelRef.current?.postMessage(payload);
    },
    [api, sessionId, settings.title, stageTool],
  );

  useEffect(() => {
    if (!api) {
      return;
    }
    const ch = new BroadcastChannel(DECK_SYNC_CHANNEL_NAME);
    channelRef.current = ch;

    ch.onmessage = (event: MessageEvent<PresenterSyncMessage>) => {
      const msg = event.data;
      if (!msg || typeof msg !== "object") {
        return;
      }
      switch (msg.type) {
        case "REQUEST_SYNC":
          presenterConnectedRef.current = true;
          broadcastSync(true);
          break;
        case "PRESENTER_DISCONNECT":
          presenterConnectedRef.current = false;
          lastBroadcastKeyRef.current = "";
          break;
        case "CMD_NEXT":
          presenterConnectedRef.current = true;
          if (modeRef.current === "edit") {
            startPresent(slideIndexRef.current, false);
          } else {
            nextStepOrSlide();
          }
          break;
        case "CMD_PREV":
          presenterConnectedRef.current = true;
          prevStepOrSlide();
          break;
        case "CMD_GOTO":
          presenterConnectedRef.current = true;
          goToSlide(msg.slideIndex, msg.step ?? 0);
          break;
        case "CMD_SET_TOOL":
          presenterConnectedRef.current = true;
          setStageTool(msg.tool);
          break;
        case "CMD_TOGGLE_OVERVIEW":
          presenterConnectedRef.current = true;
          enterOverview();
          break;
        case "CMD_UPDATE_NOTES":
          presenterConnectedRef.current = true;
          updateSlideMetadata(api, msg.slideId, { notes: msg.notes });
          bumpRevision((n) => n + 1);
          break;
        case "CMD_CONFETTI":
          presenterConnectedRef.current = true;
          triggerConfetti((n) => n + 1);
          break;
        case "REMOTE_POINTER":
          presenterConnectedRef.current = true;
          setRemotePointer(
            msg.active
              ? { nx: msg.nx, ny: msg.ny, active: true, tool: msg.tool }
              : null,
          );
          break;
      }
    };

    return () => {
      ch.close();
      channelRef.current = null;
    };
  }, [
    api,
    broadcastSync,
    startPresent,
    nextStepOrSlide,
    prevStepOrSlide,
    goToSlide,
    setStageTool,
    enterOverview,
    bumpRevision,
    triggerConfetti,
    setRemotePointer,
  ]);

  const zoomDiveIntoSlide = useCallback(
    (targetSlideId: string) => {
      if (!api) {
        return;
      }
      const list = slidesRef.current;
      const targetIdx = list.findIndex((s) => s.id === targetSlideId);
      if (targetIdx === -1) {
        return;
      }
      const origin = list[slideIndexRef.current];
      const target = list[targetIdx];
      if (origin && origin.id !== target.id) {
        setZoomDiveStack((prev) => [
          ...prev,
          {
            fromSlideIndex: origin.index,
            fromSlideId: origin.id,
            fromSlideTitle: origin.title,
            targetSlideId: target.id,
            targetSlideTitle: target.title,
          },
        ]);
      }

      if (modeRef.current !== "present") {
        enterStageChrome();
        modeRef.current = "present";
        setMode("present");
      }

      slideIndexRef.current = targetIdx;
      stepRef.current = 0;
      activeSlideIdRef.current = target.id;
      setCurrentSlideIndex(targetIdx);
      setCurrentStep(0);
      setActiveSlideId(target.id);

      // Force a dramatic zoom-dive camera swoop straight into the target slide!
      const diveTarget: ResolvedSlide = {
        ...target,
        data: {
          ...target.data,
          transition: "zoom-dive",
          transitionDuration: 760,
          flightArc: 0.52,
          easing: "expo-out",
        },
      };
      deckAnimator.transitionToSlide({
        api,
        fromSlide: origin ?? null,
        toSlide: diveTarget,
        targetStep: 0,
        playEntryAnimations: true,
      });
    },
    [
      api,
      enterStageChrome,
      setActiveSlideId,
      setCurrentSlideIndex,
      setCurrentStep,
      setMode,
      setZoomDiveStack,
    ],
  );

  const zoomOutOfDive = useCallback(() => {
    const stack = zoomDiveStackRef.current;
    if (!stack.length || !api) {
      return;
    }
    const popped = stack[stack.length - 1];
    setZoomDiveStack((prev) => prev.slice(0, -1));
    const list = slidesRef.current;
    const backIdx = list.findIndex((s) => s.id === popped.fromSlideId);
    const resolvedBackIdx = backIdx !== -1 ? backIdx : popped.fromSlideIndex;
    const target = list[resolvedBackIdx];
    if (!target) {
      return;
    }
    const fromSlide = list[slideIndexRef.current] ?? null;

    slideIndexRef.current = resolvedBackIdx;
    stepRef.current = target.maxStep;
    activeSlideIdRef.current = target.id;
    setCurrentSlideIndex(resolvedBackIdx);
    setCurrentStep(target.maxStep);
    setActiveSlideId(target.id);

    const pullOutTarget: ResolvedSlide = {
      ...target,
      data: {
        ...target.data,
        transition: "spatial-swoop",
        transitionDuration: 700,
        flightArc: 0.45,
        easing: "expo-out",
      },
    };
    deckAnimator.transitionToSlide({
      api,
      fromSlide,
      toSlide: pullOutTarget,
      targetStep: target.maxStep,
      playEntryAnimations: false,
    });
  }, [
    api,
    setActiveSlideId,
    setCurrentSlideIndex,
    setCurrentStep,
    setZoomDiveStack,
  ]);

  const loadDeckPayload = useCallback(
    (
      raw: ExcalideckJsonPayload | string,
      opts?: { present?: boolean; slideIndex?: number; step?: number },
    ): ResolvedSlide[] => {
      if (!api) {
        return [];
      }
      deckAnimator.clearOverrides(api);
      setZoomDiveStack([]);
      const parsed = parseExcalideckJsonPayload(raw);
      const {
        slides: resolved,
        settings: nextSettings,
        editorTheme,
      } = applyDeckPayloadToApi(
        api,
        parsed,
        settingsRef.current,
        embedConfig.themeOverride,
      );

      onApplyEditorThemeRef.current?.(editorTheme);
      settingsRef.current = nextSettings;
      setSettings(nextSettings);

      lastSceneSigRef.current = computeElementsSignature(api.getSceneElements());
      slidesRef.current = resolved;
      bumpRevision((n) => n + 1);

      if (!resolved.length) {
        setEmbedStatus({
          state: "error",
          message: "Loaded file contains no slide frames.",
        });
        postEmbedEvent({
          type: "excalideck:error",
          code: "EMPTY_DECK",
          message: "Loaded deck JSON contains no slide frames.",
        });
        return [];
      }

      const targetIdx = Math.max(
        0,
        Math.min(
          resolved.length - 1,
          opts?.slideIndex ?? embedConfig.initialSlideIndex,
        ),
      );
      const targetStep = Math.max(
        0,
        Math.min(
          resolved[targetIdx].maxStep,
          opts?.step ?? embedConfig.initialStep,
        ),
      );

      setEmbedStatus({ state: "ready" });

      const shouldPresent = opts?.present ?? embedConfig.present;
      if (shouldPresent) {
        enterStageChrome();
        modeRef.current = "present";
        slideIndexRef.current = targetIdx;
        stepRef.current = targetStep;
        activeSlideIdRef.current = resolved[targetIdx].id;
        setStageTool("pointer");
        setMode("present");
        setCurrentSlideIndex(targetIdx);
        setCurrentStep(targetStep);
        setActiveSlideId(resolved[targetIdx].id);

        // Wait one animation frame so Excalidraw's canvas layout & scene commit settle
        window.requestAnimationFrame(() => {
          deckAnimator.transitionToSlide({
            api,
            fromSlide: null,
            toSlide: resolved[targetIdx],
            targetStep,
            immediate: true,
            playEntryAnimations: targetStep === 0,
          });
        });
      } else {
        window.requestAnimationFrame(() => {
          api.setViewport({
            target: resolved[targetIdx].frame,
            fit: "contain",
            offsets: { top: 40, right: 40, bottom: 40, left: 40 },
            animation: false,
          });
        });
      }

      postEmbedEvent({
        type: "excalideck:loaded",
        deckTitle: nextSettings.title,
        slideCount: resolved.length,
        slides: summarizeSlidesForEmbed(resolved),
        currentSlideIndex: targetIdx,
        currentStep: targetStep,
      });

      return resolved;
    },
    [
      api,
      bumpRevision,
      embedConfig.initialSlideIndex,
      embedConfig.initialStep,
      embedConfig.present,
      embedConfig.themeOverride,
      enterStageChrome,
      setActiveSlideId,
      setCurrentSlideIndex,
      setCurrentStep,
      setEmbedStatus,
      setMode,
      setSettings,
      setStageTool,
    ],
  );

  // Toggle body class for pure distraction-free cinema stage chrome & embed mode
  useEffect(() => {
    const isPresenting = mode !== "edit";
    document.body.classList.toggle("excalideck-presenting", isPresenting);
    return () => {
      document.body.classList.remove("excalideck-presenting");
    };
  }, [mode]);

  useEffect(() => {
    document.body.classList.toggle("excalideck-embed", embedConfig.embed);
    return () => {
      document.body.classList.remove("excalideck-embed");
    };
  }, [embedConfig.embed]);

  // Re-fit active slide cleanly when host iframe / window resizes during presentation
  useEffect(() => {
    if (!api || mode === "edit") {
      return;
    }
    let timer: number | null = null;
    const onResize = () => {
      if (timer !== null) {
        window.clearTimeout(timer);
      }
      timer = window.setTimeout(() => {
        timer = null;
        const list = slidesRef.current;
        if (!list.length) {
          return;
        }
        if (modeRef.current === "overview") {
          api.setViewport({
            target: list.map((s) => s.frame),
            fit: "contain",
            offsets: { top: 88, right: 64, bottom: 64, left: 64 },
            animation: false,
          });
        } else if (modeRef.current === "present") {
          const active = list[slideIndexRef.current];
          if (active) {
            api.setViewport({
              target: active.frame,
              fit: "contain",
              offsets: { top: 0, right: 0, bottom: 0, left: 0 },
              animation: false,
            });
          }
        }
      }, 90);
    };
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      window.removeEventListener("resize", onResize);
      if (timer !== null) {
        window.clearTimeout(timer);
      }
    };
  }, [api, mode]);

  // URL-driven ?embed=1&deckUrl=...&present=1 loader + bidirectional postMessage bridge
  useEffect(() => {
    if (!api) {
      return;
    }
    const controller = new AbortController();

    const loadFromUrl = async (
      url: string,
      opts?: { present?: boolean; slideIndex?: number; step?: number },
    ) => {
      setEmbedStatus({ state: "loading", message: "Loading Excalideck…" });
      try {
        const payload = await fetchDeckPayload(url, controller.signal);
        if (controller.signal.aborted) {
          return;
        }
        loadDeckPayload(payload, opts);
      } catch (err: any) {
        if (controller.signal.aborted) {
          return;
        }
        const msg = err?.message || "Failed to load deck URL.";
        setEmbedStatus({ state: "error", message: msg });
        postEmbedEvent({
          type: "excalideck:error",
          code: "FETCH_FAILED",
          message: msg,
        });
      }
    };

    const emitCurrentState = () => {
      const list = slidesRef.current;
      const active = list[slideIndexRef.current] ?? null;
      postEmbedEvent({
        type: "excalideck:state",
        mode: modeRef.current,
        currentSlideIndex: slideIndexRef.current,
        currentStep: stepRef.current,
        totalSlides: list.length,
        maxStep: active?.maxStep ?? 0,
        slideId: active?.id ?? null,
        slideTitle: active?.title ?? "",
        notes: active?.data.notes ?? "",
        stageTool,
      });
    };

    const onWindowMessage = (event: MessageEvent) => {
      const msg = event.data as EmbedInboundMessage | null | undefined;
      if (!msg || typeof msg !== "object" || typeof msg.type !== "string") {
        return;
      }
      switch (msg.type) {
        case "excalideck:load":
        case "EXCALIDECK_LOAD":
          try {
            loadDeckPayload(msg.deck, {
              present: msg.present ?? true,
              slideIndex: msg.slideIndex,
              step: msg.step,
            });
          } catch (err: any) {
            const message = err?.message || "Invalid deck payload.";
            setEmbedStatus({ state: "error", message });
            postEmbedEvent({
              type: "excalideck:error",
              code: "INVALID_DECK",
              message,
            });
          }
          break;
        case "excalideck:loadUrl":
        case "EXCALIDECK_LOAD_URL":
          if (typeof msg.deckUrl === "string" && msg.deckUrl.trim()) {
            loadFromUrl(msg.deckUrl.trim(), {
              present: msg.present ?? true,
              slideIndex: msg.slideIndex,
              step: msg.step,
            });
          }
          break;
        case "excalideck:next":
        case "EXCALIDECK_NEXT":
          if (modeRef.current === "edit") {
            startPresent(slideIndexRef.current, false);
          } else {
            nextStepOrSlide();
          }
          break;
        case "excalideck:prev":
        case "EXCALIDECK_PREV":
          prevStepOrSlide();
          break;
        case "excalideck:goto":
        case "EXCALIDECK_GOTO":
          if (typeof msg.slideIndex === "number") {
            goToSlide(msg.slideIndex, msg.step ?? 0, {
              playEntryAnimations: msg.animate ?? (msg.step ?? 0) === 0,
            });
          }
          break;
        case "excalideck:present":
        case "EXCALIDECK_PRESENT":
          startPresent(msg.slideIndex ?? slideIndexRef.current, false);
          break;
        case "excalideck:overview":
        case "EXCALIDECK_OVERVIEW":
          enterOverview();
          break;
        case "excalideck:setTool":
        case "EXCALIDECK_SET_TOOL":
          setStageTool(msg.tool);
          break;
        case "excalideck:confetti":
        case "EXCALIDECK_CONFETTI":
          triggerConfetti((n) => n + 1);
          break;
        case "excalideck:getState":
        case "EXCALIDECK_GET_STATE":
          emitCurrentState();
          break;
      }
    };

    window.addEventListener("message", onWindowMessage);

    // Announce readiness immediately so host apps waiting to postMessage a deck can send right away
    postEmbedEvent({
      type: "excalideck:ready",
      version: 1,
      mode: embedConfig.embed ? "embed" : "standard",
    });

    if (embedConfig.deckUrl) {
      loadFromUrl(embedConfig.deckUrl, {
        present: embedConfig.present,
        slideIndex: embedConfig.initialSlideIndex,
        step: embedConfig.initialStep,
      });
    } else if (embedConfig.embed && embedConfig.loadDemo) {
      loadShowcaseDeck(api, settingsRef.current);
      const demoSlides = resolveSlides(
        api.getSceneElements(),
        settingsRef.current,
      );
      slidesRef.current = demoSlides;
      lastSceneSigRef.current = computeElementsSignature(api.getSceneElements());
      bumpRevision((n) => n + 1);
      setEmbedStatus({ state: "ready" });
      if (embedConfig.present && demoSlides.length > 0) {
        window.requestAnimationFrame(() => {
          startPresent(embedConfig.initialSlideIndex, false);
        });
      }
    } else if (embedConfig.embed) {
      setEmbedStatus({
        state: "waiting",
        message: "Ready for Excalideck payload via postMessage or ?deckUrl=…",
      });
    } else if (embedConfig.present) {
      // Non-embed direct ?present=1 on local workspace once hydrated
      const timer = window.setTimeout(() => {
        if (slidesRef.current.length > 0) {
          startPresent(embedConfig.initialSlideIndex, false);
        }
      }, 450);
      return () => {
        controller.abort();
        window.clearTimeout(timer);
        window.removeEventListener("message", onWindowMessage);
      };
    }

    return () => {
      controller.abort();
      window.removeEventListener("message", onWindowMessage);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api, embedConfig]);

  // Notify parent iframe whenever playback state changes
  useEffect(() => {
    if (!embedConfig.embed) {
      return;
    }
    const active = slides[currentSlideIndex] ?? null;
    postEmbedEvent({
      type: "excalideck:state",
      mode,
      currentSlideIndex,
      currentStep,
      totalSlides: slides.length,
      maxStep: active?.maxStep ?? 0,
      slideId: active?.id ?? null,
      slideTitle: active?.title ?? "",
      notes: active?.data.notes ?? "",
      stageTool,
    });
  }, [embedConfig.embed, slides, currentSlideIndex, currentStep, mode, stageTool]);

  // Push fresh sync packet ONLY while a Presenter Console window is connected
  useEffect(() => {
    if (!api || !presenterConnectedRef.current) {
      return;
    }
    const t = window.setTimeout(() => {
      broadcastSync(false);
    }, 250);
    return () => window.clearTimeout(t);
  }, [api, slides, currentSlideIndex, currentStep, mode, stageTool, broadcastSync]);

  return {
    slides,
    embedConfig,
    startPresent,
    exitPresent,
    enterOverview,
    openPresenterConsole,
    nextStepOrSlide,
    prevStepOrSlide,
    goToSlide,
    zoomDiveIntoSlide,
    zoomOutOfDive,
    loadDeckPayload,
  };
};

export const ExcalideckOverlayHost: React.FC<{
  api: ExcalidrawImperativeAPI;
  actions: ExcalideckActions;
}> = ({ api, actions }) => {
  const [replayBanner, setReplayBanner] = useAtom(replayBannerAtom);
  const embedStatus = useAtomValue(embedStatusAtom);
  const isEmbed = actions.embedConfig.embed;

  return (
    <>
      {!isEmbed && (
        <>
          <CameraPathOverlay api={api} slides={actions.slides} />
          <SlideStripBar
            api={api}
            slides={actions.slides}
            onStartPresent={actions.startPresent}
          />
        </>
      )}
      {isEmbed &&
        (embedStatus.state === "loading" ||
          embedStatus.state === "waiting" ||
          embedStatus.state === "error") && (
          <div
            className={`excalideck-embed-status is-${embedStatus.state}`}
            role="status"
          >
            <div className="excalideck-embed-status-card">
              <div className="excalideck-embed-status-badge">
                {embedStatus.state === "error"
                  ? "⚠ Excalideck Embed"
                  : embedStatus.state === "loading"
                  ? "✦ Excalideck Player"
                  : "◎ Excalideck Embed Ready"}
              </div>
              <p className="excalideck-embed-status-msg">
                {embedStatus.message}
              </p>
            </div>
          </div>
        )}
      {!isEmbed && replayBanner && (
        <div
          className="excalideck-overview-header"
          style={{ top: 68, zIndex: 130 }}
        >
          <span>{replayBanner}</span>
          <button
            type="button"
            className="excalideck-btn is-subtle"
            style={{ padding: "2px 8px", fontSize: 11.5 }}
            onClick={() => {
              deckAnimator.clearOverrides(api);
              setReplayBanner(null);
            }}
          >
            Stop
          </button>
        </div>
      )}
      <PresentationStage
        api={api}
        slides={actions.slides}
        embedConfig={actions.embedConfig}
        onNext={actions.nextStepOrSlide}
        onPrev={actions.prevStepOrSlide}
        onGoToSlide={(idx) => actions.goToSlide(idx, 0)}
        onZoomDive={actions.zoomDiveIntoSlide}
        onZoomOut={actions.zoomOutOfDive}
        onToggleOverview={actions.enterOverview}
        onOpenPresenterConsole={actions.openPresenterConsole}
        onExit={actions.exitPresent}
      />
      {!isEmbed && (
        <>
          <AutoAnimateModal api={api} slides={actions.slides} />
          <ImportExcalidrawModal api={api} />
          <MarkdownGeneratorModal api={api} />
          <PRKeynoteModal api={api} onStartPresent={actions.startPresent} />
          <ExportDeckModal api={api} slides={actions.slides} />
        </>
      )}
    </>
  );
};
