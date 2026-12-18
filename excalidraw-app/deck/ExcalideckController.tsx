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
import { PresentationStage } from "./components/PresentationStage";
import { renderSlideThumbnailDataUrl } from "./components/SlideThumbnail";
import { SlideStripBar } from "./components/SlideStripBar";
import { resolveSlides, updateSlideMetadata } from "./deckEngine";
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
  getOrCreateDeckSessionId,
  presentationModeAtom,
  remotePointerAtom,
  replayBannerAtom,
  stageToolAtom,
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
  startPresent: (slideIndex?: number, openConsole?: boolean) => void;
  exitPresent: () => void;
  enterOverview: () => void;
  openPresenterConsole: () => void;
  nextStepOrSlide: () => void;
  prevStepOrSlide: () => void;
  goToSlide: (index: number, step?: number) => void;
}

/**
 * Custom hook owning all Excalideck runtime orchestration:
 * - Reactive slide resolution from Excalidraw scene
 * - Cinema Presentation Mode lifecycle + spatial camera + Magic Move + build steps
 * - Bidirectional BroadcastChannel sync with Dual-Screen Presenter Console
 * - First-visit Showcase Deck onboarding
 */
export const useExcalideckController = (
  api: ExcalidrawImperativeAPI | null,
): ExcalideckActions => {
  const [mode, setMode] = useAtom(presentationModeAtom);
  const [currentSlideIndex, setCurrentSlideIndex] = useAtom(
    currentSlideIndexAtom,
  );
  const [currentStep, setCurrentStep] = useAtom(currentBuildStepAtom);
  const [activeSlideId, setActiveSlideId] = useAtom(activeSlideIdAtom);
  const [stageTool, setStageTool] = useAtom(stageToolAtom);
  const settings = useAtomValue(deckSettingsAtom);
  const [sceneRevision, bumpRevision] = useAtom(deckSceneRevisionAtom);
  const [, setRemotePointer] = useAtom(remotePointerAtom);
  const [, triggerConfetti] = useAtom(confettiBurstAtom);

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
  useEffect(() => {
    if (!api) {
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
  }, [api]);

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
    restoreEditorChrome();
    modeRef.current = "edit";
    setMode("edit");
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
  }, [api, restoreEditorChrome, setMode]);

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

  // Toggle body class for pure distraction-free cinema stage chrome
  useEffect(() => {
    const isPresenting = mode !== "edit";
    document.body.classList.toggle("excalideck-presenting", isPresenting);
    return () => {
      document.body.classList.remove("excalideck-presenting");
    };
  }, [mode]);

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
    startPresent,
    exitPresent,
    enterOverview,
    openPresenterConsole,
    nextStepOrSlide,
    prevStepOrSlide,
    goToSlide,
  };
};

export const ExcalideckOverlayHost: React.FC<{
  api: ExcalidrawImperativeAPI;
  actions: ExcalideckActions;
}> = ({ api, actions }) => {
  const [replayBanner, setReplayBanner] = useAtom(replayBannerAtom);

  return (
    <>
      <CameraPathOverlay api={api} slides={actions.slides} />
      <SlideStripBar
        api={api}
        slides={actions.slides}
        onStartPresent={actions.startPresent}
      />
      {replayBanner && (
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
        onNext={actions.nextStepOrSlide}
        onPrev={actions.prevStepOrSlide}
        onGoToSlide={(idx) => actions.goToSlide(idx, 0)}
        onToggleOverview={actions.enterOverview}
        onOpenPresenterConsole={actions.openPresenterConsole}
        onExit={actions.exitPresent}
      />
      <AutoAnimateModal api={api} slides={actions.slides} />
      <ImportExcalidrawModal api={api} />
      <MarkdownGeneratorModal api={api} />
      <ExportDeckModal api={api} slides={actions.slides} />
    </>
  );
};
