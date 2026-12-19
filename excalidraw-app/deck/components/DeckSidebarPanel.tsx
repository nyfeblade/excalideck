import React, { useMemo, useState } from "react";
import { useExcalidrawStateValue } from "@excalidraw/excalidraw";
import { getBoundTextElement } from "@excalidraw/element";

import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

import { useAtom, useAtomValue } from "../../app-jotai";
import { deckAnimator } from "../animationEngine";
import {
  AUTO_ANIMATE_INTENSITIES,
  AUTO_ANIMATE_STYLES,
  clearSlideAnimations,
  runAutomaticaAnimator,
} from "../autoAnimator";
import {
  applyThemeAndMasterToDeck,
  arrangeSlidesSpatially,
  autoLinkMagicMovePair,
  deleteSlide,
  duplicateSlideForMagicMove,
  reorderSlides,
  resolveSlides,
  updateElementsDeckMetadata,
  updateSlideMetadata,
} from "../deckEngine";
import { loadShowcaseDeck } from "../showcaseDeck";
import {
  activeSlideIdAtom,
  autoAnimateIntensityAtom,
  autoAnimateModalOpenAtom,
  autoAnimatePacingAtom,
  autoAnimateStyleAtom,
  buildBadgesVisibleAtom,
  cameraPathsVisibleAtom,
  deckExportModalOpenAtom,
  deckGeneratorOpenAtom,
  deckSceneRevisionAtom,
  deckSettingsAtom,
  deckSidebarTabAtom,
  importModalOpenAtom,
  persistDeckSettings,
  replayBannerAtom,
  slideStripVisibleAtom,
} from "../store";
import { SLIDE_TEMPLATES, createSlideFromTemplate } from "../templates";
import { DECK_THEME_LIST, getDeckTheme } from "../themes";
import {
  getElementDeckData,
  type ElementEntranceEffect,
  type ResolvedSlide,
  type SlidePattern,
  type SlideTemplateId,
  type SlideTransitionType,
  type SpatialLayoutPreset,
} from "../types";

import { SlideThumbnail } from "./SlideThumbnail";

const ENTRANCE_EFFECTS: { id: ElementEntranceEffect; label: string }[] = [
  { id: "draw-on", label: "✎ Draw-On" },
  { id: "fade", label: "◌ Fade" },
  { id: "pop", label: "✦ Pop" },
  { id: "slide-up", label: "↑ Slide Up" },
  { id: "slide-right", label: "→ Slide R" },
  { id: "slide-left", label: "← Slide L" },
  { id: "zoom", label: "⊕ Zoom" },
  { id: "wipe-right", label: "▸ Wipe" },
  { id: "spin-in", label: "↻ Spin" },
  { id: "none", label: "— None" },
];

const TRANSITIONS: { id: SlideTransitionType; label: string }[] = [
  { id: "spatial-swoop", label: "↗ Spatial Swoop" },
  { id: "magic-move", label: "✦ Magic Move" },
  { id: "spatial-glide", label: "→ Spatial Glide" },
  { id: "zoom-dive", label: "◎ Zoom Dive" },
  { id: "dissolve", label: "◌ Dissolve" },
  { id: "cut", label: "⚡ Cut" },
];

const PATTERNS: { id: SlidePattern; label: string }[] = [
  { id: "none", label: "Plain" },
  { id: "dots", label: "Dots" },
  { id: "grid", label: "Grid" },
  { id: "paper", label: "Ruled" },
];

export const DeckSidebarPanel: React.FC<{
  api: ExcalidrawImperativeAPI;
  slides: ResolvedSlide[];
  onStartPresent: (slideIndex?: number, openConsole?: boolean) => void;
  onEnterOverview: () => void;
}> = ({ api, slides, onStartPresent, onEnterOverview }) => {
  const [tab, setTab] = useAtom(deckSidebarTabAtom);
  const [settings, setSettings] = useAtom(deckSettingsAtom);
  const [activeSlideId, setActiveSlideId] = useAtom(activeSlideIdAtom);
  const [showPaths, setShowPaths] = useAtom(cameraPathsVisibleAtom);
  const [showBadges, setShowBadges] = useAtom(buildBadgesVisibleAtom);
  const [showStrip, setShowStrip] = useAtom(slideStripVisibleAtom);
  const [, setGeneratorOpen] = useAtom(deckGeneratorOpenAtom);
  const [, setExportOpen] = useAtom(deckExportModalOpenAtom);
  const [, setImportOpen] = useAtom(importModalOpenAtom);
  const [, setAutoAnimateOpen] = useAtom(autoAnimateModalOpenAtom);
  const [autoStyle, setAutoStyle] = useAtom(autoAnimateStyleAtom);
  const [autoIntensity, setAutoIntensity] = useAtom(autoAnimateIntensityAtom);
  const [autoPacing, setAutoPacing] = useAtom(autoAnimatePacingAtom);
  const [, setReplayBanner] = useAtom(replayBannerAtom);
  const [, bumpRevision] = useAtom(deckSceneRevisionAtom);

  const [templatePickerOpen, setTemplatePickerOpen] = useState(false);
  const [layoutMenuOpen, setLayoutMenuOpen] = useState(false);
  const [dragFromIdx, setDragFromIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);

  const editorState = useExcalidrawStateValue((state) => ({
    theme: state.theme,
    selectedElementIds: state.selectedElementIds,
  }));

  const currentTheme = getDeckTheme(settings.themeId);

  const activeSlide = useMemo(() => {
    if (!slides.length) {
      return null;
    }
    return slides.find((s) => s.id === activeSlideId) ?? slides[0];
  }, [slides, activeSlideId]);

  const selectedElements = useMemo(() => {
    const ids = editorState?.selectedElementIds ?? {};
    const all = api.getSceneElements();
    return all.filter((el) => !el.isDeleted && ids[el.id] && el.type !== "frame");
  }, [api, editorState?.selectedElementIds, slides]);

  const primarySelected = selectedElements[0] ?? null;
  const primaryDeckData = primarySelected
    ? getElementDeckData(primarySelected)
    : null;

  const focusSlide = (slide: ResolvedSlide) => {
    setActiveSlideId(slide.id);
    api.setViewport({
      target: slide.frame,
      fit: "contain",
      offsets: { top: 76, right: 330, bottom: 76, left: 32 },
      animation: { duration: 480, easing: "expo-out" },
    });
  };

  const handleAddTemplate = (templateId: SlideTemplateId) => {
    const insertIdx = activeSlide ? activeSlide.index : undefined;
    const newId = createSlideFromTemplate(api, templateId, settings, insertIdx);
    applyThemeAndMasterToDeck(api, settings, {
      updateSlideSurfaces: false,
      syncMasterOverlays: true,
    });
    bumpRevision((n) => n + 1);
    setActiveSlideId(newId);
    setTemplatePickerOpen(false);
    const frame = api.getSceneElements().find((el) => el.id === newId);
    if (frame) {
      api.setViewport({
        target: frame,
        fit: "contain",
        offsets: { top: 76, right: 330, bottom: 76, left: 32 },
        animation: { duration: 460, easing: "expo-out" },
      });
    }
  };

  const handleDuplicateMagic = (slide: ResolvedSlide) => {
    const newId = duplicateSlideForMagicMove(api, slide.id, settings);
    if (!newId) {
      return;
    }
    applyThemeAndMasterToDeck(api, settings, {
      updateSlideSurfaces: false,
      syncMasterOverlays: true,
    });
    bumpRevision((n) => n + 1);
    setActiveSlideId(newId);
    const frame = api.getSceneElements().find((el) => el.id === newId);
    if (frame) {
      api.setViewport({
        target: frame,
        fit: "contain",
        offsets: { top: 76, right: 330, bottom: 76, left: 32 },
        animation: { duration: 460, easing: "expo-out" },
      });
    }
    api.setToast({
      message:
        "Magic Move slide cloned! Reposition/resize shapes here — they will morph live.",
      duration: 3600,
    });
  };

  const handleArrange = (preset: SpatialLayoutPreset) => {
    arrangeSlidesSpatially(api, preset, settings);
    bumpRevision((n) => n + 1);
    setLayoutMenuOpen(false);
    const frames = api
      .getSceneElements()
      .filter((e) => !e.isDeleted && e.type === "frame");
    if (frames.length) {
      api.setViewport({
        target: frames,
        fit: "contain",
        offsets: { top: 76, right: 330, bottom: 76, left: 32 },
        animation: { duration: 540, easing: "expo-out" },
      });
    }
  };

  const updateSettings = (patch: Partial<typeof settings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    persistDeckSettings(next);
    return next;
  };

  const handleRunAutomatica = (scope: "slide" | "deck") => {
    const targetId = scope === "slide" ? activeSlide?.id : undefined;
    const report = runAutomaticaAnimator(
      api,
      settings,
      {
        style: autoStyle,
        intensity: autoIntensity,
        pacing: autoPacing,
        choreographTransitions: scope === "deck",
      },
      targetId,
    );
    bumpRevision((n) => n + 1);
    api.setToast({
      message:
        scope === "deck"
          ? `✨ Automatica animated ${report.slidesAnimated} slides (${report.elementsAnimated} elements, ${report.drawOnCount} draw-ons, ${report.magicMovePairs} Magic Moves)!`
          : `✨ Automatica animated "${activeSlide?.title}" (${report.elementsAnimated} elements, ${report.maxStepOnFirstSlide} beats)!`,
      duration: 3400,
    });
    if (activeSlide) {
      const freshSlides = resolveSlides(api.getSceneElements(), settings);
      const target = freshSlides.find((s) => s.id === activeSlide.id);
      if (target) {
        deckAnimator.playSlideChoreography({
          api,
          slide: target,
          onStepChange: (step, max) =>
            setReplayBanner(
              `✨ Automatica replaying "${target.title}" · Step ${step} / ${max}`,
            ),
          onComplete: () => setReplayBanner(null),
        });
      }
    }
  };

  const handleLoadShowcase = () => {
    loadShowcaseDeck(api, settings);
    bumpRevision((n) => n + 1);
    api.setToast({
      message: "Loaded 7-slide Excalideck Showcase! Hit Present to fly through it.",
      duration: 3200,
    });
  };

  const allElementsMap = useMemo(
    () => new Map(api.getSceneElements().map((e) => [e.id, e])),
    [api, slides],
  );

  const buildItemsForActiveSlide = useMemo(() => {
    if (!activeSlide) {
      return [];
    }
    return activeSlide.elements
      .filter(
        (el) =>
          !(el.type === "text" && el.containerId) &&
          !getElementDeckData(el).isMasterElement,
      )
      .map((el) => {
        const d = getElementDeckData(el);
        const bound = getBoundTextElement(el, allElementsMap as any);
        const rawText =
          el.type === "text" ? el.text : bound?.text ?? "";
        const label =
          rawText.trim().split("\n")[0]?.slice(0, 26) ||
          `${el.type[0].toUpperCase()}${el.type.slice(1)}`;
        return {
          element: el,
          label,
          step: Math.max(0, Math.floor(d.step ?? 0)),
          entrance: d.entrance ?? "none",
          magicId: d.magicId,
        };
      })
      .filter((item) => item.step > 0 || item.entrance !== "none" || item.magicId)
      .sort((a, b) => a.step - b.step);
  }, [activeSlide, allElementsMap]);

  return (
    <div className="excalideck-sidebar">
      <div className="excalideck-sidebar-tabs">
        <button
          type="button"
          className={tab === "slides" ? "is-active" : ""}
          onClick={() => setTab("slides")}
        >
          Slides ({slides.length})
        </button>
        <button
          type="button"
          className={tab === "animate" ? "is-active" : ""}
          onClick={() => setTab("animate")}
        >
          Animate
        </button>
        <button
          type="button"
          className={tab === "theme" ? "is-active" : ""}
          onClick={() => setTab("theme")}
        >
          Theme
        </button>
      </div>

      {/* ================================================================== */}
      {/* TAB 1: SLIDES FILMSTRIP & SPATIAL DECK CONTROLS                    */}
      {/* ================================================================== */}
      {tab === "slides" && (
        <div className="excalideck-sidebar-body">
          <div className="excalideck-action-row" style={{ flexWrap: "nowrap" }}>
            <button
              type="button"
              className="excalideck-btn is-primary"
              style={{ flex: 1, whiteSpace: "nowrap" }}
              onClick={() => setTemplatePickerOpen((v) => !v)}
            >
              {templatePickerOpen ? "Close" : "+ Slide"}
            </button>
            <button
              type="button"
              className="excalideck-btn"
              style={{ whiteSpace: "nowrap" }}
              onClick={() => setImportOpen(true)}
              title="Import drawing from excalidraw.com link or file"
            >
              ⤴ Import
            </button>
            <button
              type="button"
              className="excalideck-btn"
              style={{ whiteSpace: "nowrap" }}
              onClick={() => setGeneratorOpen(true)}
              title="Generate slides from Markdown + Mermaid"
            >
              ✦ MD
            </button>
            <button
              type="button"
              className="excalideck-btn"
              onClick={() => setLayoutMenuOpen((v) => !v)}
              title="Auto-arrange slides spatially on the infinite canvas"
            >
              ⊞
            </button>
          </div>

          {slides.length > 0 && (
            <button
              type="button"
              className="excalideck-btn is-subtle"
              style={{ width: "100%", borderColor: "var(--color-primary)" }}
              onClick={() => setAutoAnimateOpen(true)}
            >
              ✨ Automatica Auto-Animate Deck…
            </button>
          )}

          {layoutMenuOpen && (
            <div className="excalideck-section">
              <div className="excalideck-section-title">
                <span>Spatial Canvas Formation</span>
              </div>
              <div className="excalideck-action-row">
                {(
                  [
                    ["strip", "Linear Strip"],
                    ["grid", "Storyboard Grid"],
                    ["spiral", "Spatial Spiral"],
                    ["diagonal", "Diagonal Arc"],
                  ] as [SpatialLayoutPreset, string][]
                ).map(([preset, label]) => (
                  <button
                    key={preset}
                    type="button"
                    className="excalideck-btn is-subtle"
                    style={{ flex: "1 1 44%" }}
                    onClick={() => handleArrange(preset)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {templatePickerOpen && (
            <div className="excalideck-section">
              <div className="excalideck-section-title">
                <span>Choose Slide Template</span>
              </div>
              <div className="excalideck-template-grid">
                {SLIDE_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    className="excalideck-template-card"
                    onClick={() => handleAddTemplate(tpl.id)}
                  >
                    <span className="tpl-icon">{tpl.accentIcon}</span>
                    <span className="tpl-name">{tpl.name}</span>
                    <span className="tpl-desc">{tpl.tagline}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Overlay visibility toggles */}
          <div className="excalideck-action-row">
            <button
              type="button"
              className={`excalideck-btn is-subtle ${showPaths ? "is-active" : ""}`}
              style={{ flex: 1, fontSize: 11 }}
              onClick={() => setShowPaths((v) => !v)}
            >
              ↗ Paths
            </button>
            <button
              type="button"
              className={`excalideck-btn is-subtle ${showBadges ? "is-active" : ""}`}
              style={{ flex: 1, fontSize: 11 }}
              onClick={() => setShowBadges((v) => !v)}
            >
              ① Steps
            </button>
            <button
              type="button"
              className={`excalideck-btn is-subtle ${showStrip ? "is-active" : ""}`}
              style={{ flex: 1, fontSize: 11 }}
              onClick={() => setShowStrip((v) => !v)}
            >
              ▬ Strip
            </button>
          </div>

          {slides.length === 0 ? (
            <div className="excalideck-section" style={{ alignItems: "center", textAlign: "center", padding: "18px 12px" }}>
              <div style={{ fontSize: 28 }}>✦</div>
              <div style={{ fontWeight: 700, fontSize: 14 }}>
                Turn Excalidraw into a Spatial Deck
              </div>
              <div style={{ fontSize: 12, color: "var(--color-muted-darker)", lineHeight: 1.45 }}>
                Every Frame becomes a slide. Fly spatially across the infinite canvas, morph shapes with Magic Move, and present with a dual-screen console.
              </div>
              <button
                type="button"
                className="excalideck-btn is-primary"
                style={{ width: "100%", marginTop: 4 }}
                onClick={handleLoadShowcase}
              >
                ✦ Load 7-Slide Interactive Showcase
              </button>
              <button
                type="button"
                className="excalideck-btn"
                style={{ width: "100%" }}
                onClick={() => handleAddTemplate("hero-title")}
              >
                + Start with Hero Cover Slide
              </button>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {slides.map((slide, idx) => {
                const isActive = activeSlide?.id === slide.id;
                return (
                  <div
                    key={slide.id}
                    draggable
                    onDragStart={() => setDragFromIdx(idx)}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOverIdx(idx);
                    }}
                    onDragLeave={() => setDragOverIdx(null)}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (dragFromIdx !== null && dragFromIdx !== idx) {
                        reorderSlides(api, dragFromIdx, idx, settings);
                        applyThemeAndMasterToDeck(api, settings, {
                          updateSlideSurfaces: false,
                          syncMasterOverlays: true,
                        });
                        bumpRevision((n) => n + 1);
                      }
                      setDragFromIdx(null);
                      setDragOverIdx(null);
                    }}
                    onDragEnd={() => {
                      setDragFromIdx(null);
                      setDragOverIdx(null);
                    }}
                    onClick={() => focusSlide(slide)}
                    className={`excalideck-slide-card ${
                      isActive ? "is-active" : ""
                    } ${slide.data.skip ? "is-skipped" : ""} ${
                      dragOverIdx === idx ? "is-drag-over" : ""
                    }`}
                  >
                    <div className="excalideck-slide-thumb-wrap">
                      <SlideThumbnail
                        api={api}
                        slide={slide}
                        theme={editorState?.theme ?? "light"}
                      />
                      <span className="excalideck-slide-num-pill">
                        {idx + 1}
                        {slide.maxStep > 0 ? ` · ${slide.maxStep}▸` : ""}
                      </span>
                      {slide.data.transition === "magic-move" && (
                        <span className="excalideck-slide-tr-pill">
                          ✦ Magic Move
                        </span>
                      )}
                    </div>

                    <div className="excalideck-slide-card-footer">
                      <span className="excalideck-slide-title" title={slide.title}>
                        {slide.title}
                      </span>
                      <div
                        className="excalideck-slide-card-actions"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          title="Play from this slide"
                          onClick={() => onStartPresent(idx, false)}
                        >
                          ▶
                        </button>
                        <button
                          type="button"
                          title="Duplicate for Magic Move morph"
                          onClick={() => handleDuplicateMagic(slide)}
                        >
                          ✦
                        </button>
                        <button
                          type="button"
                          title={slide.data.skip ? "Unskip slide" : "Skip slide"}
                          onClick={() => {
                            updateSlideMetadata(api, slide.id, {
                              skip: !slide.data.skip,
                            });
                            bumpRevision((n) => n + 1);
                          }}
                        >
                          {slide.data.skip ? "👁" : "⊘"}
                        </button>
                        <button
                          type="button"
                          className="is-delete"
                          title="Delete slide"
                          onClick={() => {
                            deleteSlide(api, slide.id);
                            bumpRevision((n) => n + 1);
                          }}
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {slides.length > 0 && (
            <div className="excalideck-action-row" style={{ marginTop: 4 }}>
              <button
                type="button"
                className="excalideck-btn is-primary"
                style={{ flex: 1 }}
                onClick={() =>
                  onStartPresent(activeSlide ? activeSlide.index : 0, false)
                }
              >
                ▶ Present
              </button>
              <button
                type="button"
                className="excalideck-btn"
                onClick={() =>
                  onStartPresent(activeSlide ? activeSlide.index : 0, true)
                }
                title="Present + Open Dual-Screen Presenter Console"
              >
                ◫ Console
              </button>
              <button
                type="button"
                className="excalideck-btn"
                onClick={onEnterOverview}
                title="Bird's-Eye Spatial Overview Map (G)"
              >
                ◎
              </button>
            </div>
          )}
        </div>
      )}

      {/* ================================================================== */}
      {/* TAB 2: SLIDE TRANSITION, SPEAKER NOTES & ELEMENT BUILD INSPECTOR   */}
      {/* ================================================================== */}
      {tab === "animate" && (
        <div className="excalideck-sidebar-body">
          {!activeSlide ? (
            <div className="excalideck-section">
              <div style={{ fontSize: 12.5, color: "var(--color-muted-darker)" }}>
                Add a slide frame first to configure transitions, speaker notes, and element build animations.
              </div>
            </div>
          ) : (
            <>
              {/* Automatica Intelligent Auto-Animator Studio */}
              <div
                className="excalideck-section"
                style={{
                  borderColor: "var(--color-primary)",
                  background: "var(--color-surface-high)",
                }}
              >
                <div className="excalideck-section-title">
                  <span style={{ color: "var(--color-primary)" }}>
                    ✨ Automatica Animator
                  </span>
                  <button
                    type="button"
                    className="excalideck-btn is-subtle"
                    style={{ padding: "2px 7px", fontSize: 10.5 }}
                    onClick={() => {
                      const fresh = resolveSlides(
                        api.getSceneElements(),
                        settings,
                      ).find((s) => s.id === activeSlide.id);
                      if (fresh) {
                        deckAnimator.playSlideChoreography({
                          api,
                          slide: fresh,
                          onStepChange: (step, max) =>
                            setReplayBanner(
                              `✨ Replaying "${fresh.title}" · Step ${step} / ${max}`,
                            ),
                          onComplete: () => setReplayBanner(null),
                        });
                      }
                    }}
                  >
                    ▶ Replay
                  </button>
                </div>

                <div className="excalideck-field" style={{ gap: 4 }}>
                  <label style={{ fontSize: 10.5 }}>Animation Weight</label>
                  <div className="excalideck-action-row" style={{ gap: 4 }}>
                    {AUTO_ANIMATE_INTENSITIES.map((lvl) => (
                      <button
                        key={lvl.id}
                        type="button"
                        className={`excalideck-btn is-subtle ${
                          autoIntensity === lvl.id ? "is-active" : ""
                        }`}
                        style={{
                          flex: "1 1 44%",
                          fontSize: 11,
                          padding: "4px 6px",
                        }}
                        onClick={() => setAutoIntensity(lvl.id)}
                        title={lvl.description}
                      >
                        {lvl.badge} {lvl.shortLabel}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="excalideck-action-row">
                  {AUTO_ANIMATE_STYLES.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      className={`excalideck-btn is-subtle ${
                        autoStyle === st.id ? "is-active" : ""
                      }`}
                      style={{ flex: "1 1 44%", fontSize: 11, padding: "4px 6px" }}
                      onClick={() => setAutoStyle(st.id)}
                      title={st.description}
                    >
                      {st.badge} {st.name.split(" ")[0]}
                    </button>
                  ))}
                </div>

                <div className="excalideck-action-row">
                  <button
                    type="button"
                    className={`excalideck-btn is-subtle ${
                      autoPacing === "click-beats" ? "is-active" : ""
                    }`}
                    style={{ flex: 1, fontSize: 11, padding: "4px 6px" }}
                    onClick={() => setAutoPacing("click-beats")}
                  >
                    ▸ Click Beats
                  </button>
                  <button
                    type="button"
                    className={`excalideck-btn is-subtle ${
                      autoPacing === "auto-cascade" ? "is-active" : ""
                    }`}
                    style={{ flex: 1, fontSize: 11, padding: "4px 6px" }}
                    onClick={() => setAutoPacing("auto-cascade")}
                  >
                    ≈ Cascade
                  </button>
                </div>

                <div className="excalideck-action-row">
                  <button
                    type="button"
                    className="excalideck-btn is-primary"
                    style={{ flex: 1 }}
                    onClick={() => handleRunAutomatica("slide")}
                  >
                    ✨ Animate Slide
                  </button>
                  <button
                    type="button"
                    className="excalideck-btn"
                    onClick={() => handleRunAutomatica("deck")}
                    title="Auto-animate every slide + link Magic Moves + optimize camera arcs"
                  >
                    ✨ Deck
                  </button>
                  <button
                    type="button"
                    className="excalideck-btn is-danger"
                    style={{ padding: "6px 8px" }}
                    title="Clear animations on this slide"
                    onClick={() => {
                      clearSlideAnimations(api, activeSlide.id);
                      bumpRevision((n) => n + 1);
                    }}
                  >
                    ↺
                  </button>
                </div>
              </div>

              {/* Active Slide Transition & Surface */}
              <div className="excalideck-section">
                <div className="excalideck-section-title">
                  <span>Slide {activeSlide.index + 1} Transition</span>
                  <button
                    type="button"
                    className="excalideck-btn is-subtle"
                    style={{ padding: "2px 7px", fontSize: 11 }}
                    onClick={() => handleDuplicateMagic(activeSlide)}
                    title="Clone slide linked for Magic Move"
                  >
                    ✦ Magic Clone
                  </button>
                </div>

                <div className="excalideck-field">
                  <label>Slide Title</label>
                  <input
                    type="text"
                    value={activeSlide.title}
                    onChange={(e) => {
                      updateSlideMetadata(api, activeSlide.id, {
                        title: e.target.value,
                      });
                      bumpRevision((n) => n + 1);
                    }}
                  />
                </div>

                <div className="excalideck-field">
                  <label>Camera Transition</label>
                  <select
                    value={activeSlide.data.transition}
                    onChange={(e) => {
                      const tr = e.target.value as SlideTransitionType;
                      updateSlideMetadata(api, activeSlide.id, {
                        transition: tr,
                        flightArc:
                          tr === "zoom-dive"
                            ? 0.6
                            : tr === "spatial-glide"
                            ? 0
                            : tr === "magic-move"
                            ? 0.16
                            : 0.38,
                      });
                      bumpRevision((n) => n + 1);
                    }}
                  >
                    {TRANSITIONS.map((tr) => (
                      <option key={tr.id} value={tr.id}>
                        {tr.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="excalideck-field">
                  <label>
                    <span>Duration</span>
                    <span>{activeSlide.data.transitionDuration} ms</span>
                  </label>
                  <input
                    type="range"
                    min={200}
                    max={1600}
                    step={40}
                    value={activeSlide.data.transitionDuration}
                    onChange={(e) => {
                      updateSlideMetadata(api, activeSlide.id, {
                        transitionDuration: Number(e.target.value),
                      });
                      bumpRevision((n) => n + 1);
                    }}
                  />
                </div>

                {(activeSlide.data.transition === "spatial-swoop" ||
                  activeSlide.data.transition === "zoom-dive" ||
                  activeSlide.data.transition === "magic-move") && (
                  <div className="excalideck-field">
                    <label>
                      <span>Spatial Flight Arc</span>
                      <span>{Math.round(activeSlide.data.flightArc * 100)}%</span>
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={0.85}
                      step={0.05}
                      value={activeSlide.data.flightArc}
                      onChange={(e) => {
                        updateSlideMetadata(api, activeSlide.id, {
                          flightArc: Number(e.target.value),
                        });
                        bumpRevision((n) => n + 1);
                      }}
                    />
                  </div>
                )}

                <div className="excalideck-field">
                  <label>Slide Surface &amp; Pattern</label>
                  <div className="excalideck-swatch-row">
                    {currentTheme.swatches.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        className={`excalideck-swatch ${
                          activeSlide.data.backgroundColor === hex
                            ? "is-active"
                            : ""
                        }`}
                        style={{ backgroundColor: hex }}
                        onClick={() => {
                          updateSlideMetadata(api, activeSlide.id, {
                            backgroundColor: hex,
                          });
                          bumpRevision((n) => n + 1);
                        }}
                      />
                    ))}
                  </div>
                  <div
                    className="excalideck-action-row"
                    style={{ marginTop: 4 }}
                  >
                    {PATTERNS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        className={`excalideck-btn is-subtle ${
                          (activeSlide.data.pattern || "none") === p.id
                            ? "is-active"
                            : ""
                        }`}
                        style={{ flex: 1, padding: "4px 6px", fontSize: 11 }}
                        onClick={() => {
                          updateSlideMetadata(api, activeSlide.id, {
                            pattern: p.id,
                          });
                          bumpRevision((n) => n + 1);
                        }}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Selected Element Build & Magic Move Inspector */}
              <div className="excalideck-section">
                <div className="excalideck-section-title">
                  <span>
                    Selected Element{" "}
                    {selectedElements.length > 1
                      ? `(${selectedElements.length})`
                      : ""}
                  </span>
                  {primarySelected && (
                    <button
                      type="button"
                      className="excalideck-btn is-primary"
                      style={{ padding: "2px 8px", fontSize: 11 }}
                      onClick={() =>
                        deckAnimator.previewElements(
                          api,
                          activeSlide,
                          selectedElements.map((e) => e.id),
                        )
                      }
                    >
                      ▶ Preview
                    </button>
                  )}
                </div>

                {!primarySelected ? (
                  <div
                    style={{
                      fontSize: 12,
                      color: "var(--color-muted-darker)",
                      lineHeight: 1.4,
                    }}
                  >
                    Select any shape, arrow, text, or doodle on the canvas to
                    set its click-to-reveal build step, draw-on animation, or
                    Magic Move link.
                  </div>
                ) : (
                  <>
                    <div className="excalideck-field">
                      <label>
                        <span>Build Step (Click Order)</span>
                        <strong>
                          {(primaryDeckData?.step ?? 0) === 0
                            ? "On Entry"
                            : `Click #${primaryDeckData?.step}`}
                        </strong>
                      </label>
                      <div className="excalideck-action-row">
                        {[0, 1, 2, 3, 4, 5].map((st) => (
                          <button
                            key={st}
                            type="button"
                            className={`excalideck-btn is-subtle ${
                              (primaryDeckData?.step ?? 0) === st
                                ? "is-active"
                                : ""
                            }`}
                            style={{ flex: 1, padding: "4px 4px", fontSize: 11.5 }}
                            onClick={() => {
                              updateElementsDeckMetadata(
                                api,
                                selectedElements.map((e) => e.id),
                                {
                                  step: st,
                                  ...(st > 0 &&
                                  (!primaryDeckData?.entrance ||
                                    primaryDeckData.entrance === "none")
                                    ? { entrance: "draw-on" }
                                    : {}),
                                },
                              );
                              bumpRevision((n) => n + 1);
                            }}
                          >
                            {st === 0 ? "0" : st}
                          </button>
                        ))}
                        <button
                          type="button"
                          className="excalideck-btn is-subtle"
                          style={{ padding: "4px 8px", fontSize: 11.5 }}
                          onClick={() => {
                            const nextStep = (primaryDeckData?.step ?? 0) + 1;
                            updateElementsDeckMetadata(
                              api,
                              selectedElements.map((e) => e.id),
                              {
                                step: nextStep,
                                entrance:
                                  primaryDeckData?.entrance &&
                                  primaryDeckData.entrance !== "none"
                                    ? primaryDeckData.entrance
                                    : "draw-on",
                              },
                            );
                            bumpRevision((n) => n + 1);
                          }}
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <div className="excalideck-field">
                      <label>Entrance Effect</label>
                      <div className="excalideck-pill-grid">
                        {ENTRANCE_EFFECTS.map((fx) => (
                          <button
                            key={fx.id}
                            type="button"
                            className={`excalideck-btn is-subtle ${
                              (primaryDeckData?.entrance ?? "none") === fx.id
                                ? "is-active"
                                : ""
                            }`}
                            style={{ padding: "5px 4px", fontSize: 11 }}
                            onClick={() => {
                              updateElementsDeckMetadata(
                                api,
                                selectedElements.map((e) => e.id),
                                { entrance: fx.id },
                              );
                              bumpRevision((n) => n + 1);
                            }}
                          >
                            {fx.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="excalideck-field">
                      <label>
                        <span>Magic Move Link ID</span>
                        {activeSlide.index > 0 && (
                          <button
                            type="button"
                            className="excalideck-btn is-subtle"
                            style={{ padding: "1px 6px", fontSize: 10.5 }}
                            onClick={() => {
                              const prev = slides[activeSlide.index - 1];
                              const count = autoLinkMagicMovePair(
                                api,
                                prev.id,
                                activeSlide.id,
                                settings,
                              );
                              bumpRevision((n) => n + 1);
                              api.setToast({
                                message:
                                  count > 0
                                    ? `Auto-linked ${count} Magic Move elements with Slide ${prev.index + 1}!`
                                    : "No matching elements found on previous slide.",
                                duration: 2600,
                              });
                            }}
                          >
                            Auto-Link Prev
                          </button>
                        )}
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. mm-hero-box (matches same ID on next slide)"
                        value={primaryDeckData?.magicId ?? ""}
                        onChange={(e) => {
                          updateElementsDeckMetadata(
                            api,
                            selectedElements.map((el) => el.id),
                            { magicId: e.target.value.trim() },
                          );
                          bumpRevision((n) => n + 1);
                        }}
                      />
                    </div>

                    <div className="excalideck-field">
                      <label>
                        <span>Nested Zoom-Dive Portal</span>
                        <span style={{ opacity: 0.65 }}>Click box on stage</span>
                      </label>
                      <select
                        value={primaryDeckData?.zoomTargetSlideId ?? ""}
                        onChange={(e) => {
                          updateElementsDeckMetadata(
                            api,
                            selectedElements.map((el) => el.id),
                            { zoomTargetSlideId: e.target.value },
                          );
                          bumpRevision((n) => n + 1);
                        }}
                      >
                        <option value="">None (regular element)</option>
                        {slides
                          .filter((s) => s.id !== activeSlide.id)
                          .map((s) => (
                            <option key={s.id} value={s.id}>
                              ↵ Dive into Slide {s.index + 1}: {s.title}
                            </option>
                          ))}
                      </select>
                    </div>
                  </>
                )}
              </div>

              {/* Build Timeline Summary for Active Slide */}
              {buildItemsForActiveSlide.length > 0 && (
                <div className="excalideck-section">
                  <div className="excalideck-section-title">
                    <span>Slide Build Order</span>
                    <span className="excalideck-badge">
                      {buildItemsForActiveSlide.length}
                    </span>
                  </div>
                  <div
                    style={{ display: "flex", flexDirection: "column", gap: 4 }}
                  >
                    {buildItemsForActiveSlide.map((item) => (
                      <button
                        key={item.element.id}
                        type="button"
                        className="excalideck-btn is-subtle"
                        style={{
                          justifyContent: "space-between",
                          padding: "5px 8px",
                          fontSize: 11.5,
                        }}
                        onClick={() => {
                          api.updateScene({
                            appState: {
                              selectedElementIds: { [item.element.id]: true },
                            },
                          });
                        }}
                      >
                        <span
                          style={{
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          <strong>
                            {item.step === 0 ? "0" : `#${item.step}`}
                          </strong>{" "}
                          · {item.label}
                        </span>
                        <span style={{ opacity: 0.7, fontSize: 10.5 }}>
                          {item.magicId ? "✦ " : ""}
                          {item.entrance}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Markdown Speaker Notes */}
              <div className="excalideck-section">
                <div className="excalideck-section-title">
                  <span>Speaker Notes (Markdown)</span>
                </div>
                <div className="excalideck-field">
                  <textarea
                    placeholder="Write cues, talking points, or timing reminders visible in your Dual-Screen Presenter Console..."
                    value={activeSlide.data.notes}
                    onChange={(e) => {
                      updateSlideMetadata(api, activeSlide.id, {
                        notes: e.target.value,
                      });
                      bumpRevision((n) => n + 1);
                    }}
                  />
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* ================================================================== */}
      {/* TAB 3: DECK THEMES, MASTER OVERLAYS & EXPORT                       */}
      {/* ================================================================== */}
      {tab === "theme" && (
        <div className="excalideck-sidebar-body">
          <div className="excalideck-section">
            <div className="excalideck-section-title">
              <span>Curated Sketch Themes</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {DECK_THEME_LIST.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`excalideck-theme-card ${
                    settings.themeId === t.id ? "is-active" : ""
                  }`}
                  onClick={() => {
                    const next = updateSettings({ themeId: t.id });
                    applyThemeAndMasterToDeck(api, next, {
                      updateSlideSurfaces: true,
                      syncMasterOverlays: true,
                    });
                    bumpRevision((n) => n + 1);
                  }}
                >
                  <div
                    className="theme-preview"
                    style={{ background: t.slideBg }}
                  >
                    <span style={{ background: t.accent }} />
                    <span style={{ background: t.secondary }} />
                    <span style={{ background: t.highlight }} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 12.5 }}>
                      {t.name}
                    </div>
                    <div
                      style={{
                        fontSize: 11,
                        color: "var(--color-muted-darker)",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {t.description}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="excalideck-section">
            <div className="excalideck-section-title">
              <span>Master Slide Chrome</span>
            </div>
            <div className="excalideck-field">
              <label>Deck Title</label>
              <input
                type="text"
                value={settings.title}
                onChange={(e) => updateSettings({ title: e.target.value })}
              />
            </div>
            <div className="excalideck-field">
              <label>Master Footer Text</label>
              <input
                type="text"
                placeholder="e.g. Acme Engineering · Q4"
                value={settings.footerText}
                onChange={(e) => updateSettings({ footerText: e.target.value })}
              />
            </div>
            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                fontSize: 12.5,
                cursor: "pointer",
              }}
            >
              <input
                type="checkbox"
                checked={settings.showSlideNumbers}
                onChange={(e) => {
                  const next = updateSettings({
                    showSlideNumbers: e.target.checked,
                  });
                  applyThemeAndMasterToDeck(api, next, {
                    updateSlideSurfaces: false,
                    syncMasterOverlays: true,
                  });
                  bumpRevision((n) => n + 1);
                }}
              />
              Show slide numbers (01 / 07)
            </label>
            <div className="excalideck-action-row">
              <button
                type="button"
                className={`excalideck-btn is-subtle ${
                  settings.aspectRatio === "16:9" ? "is-active" : ""
                }`}
                style={{ flex: 1 }}
                onClick={() => updateSettings({ aspectRatio: "16:9" })}
              >
                16:9 Wide
              </button>
              <button
                type="button"
                className={`excalideck-btn is-subtle ${
                  settings.aspectRatio === "4:3" ? "is-active" : ""
                }`}
                style={{ flex: 1 }}
                onClick={() => updateSettings({ aspectRatio: "4:3" })}
              >
                4:3 Classic
              </button>
            </div>
            <button
              type="button"
              className="excalideck-btn"
              onClick={() => {
                applyThemeAndMasterToDeck(api, settings, {
                  updateSlideSurfaces: false,
                  syncMasterOverlays: true,
                });
                bumpRevision((n) => n + 1);
                api.setToast({
                  message: "Synced master footers & slide numbers across all slides.",
                  duration: 2200,
                });
              }}
            >
              ↻ Sync Master to All Slides
            </button>
          </div>

          <div className="excalideck-section">
            <div className="excalideck-section-title">
              <span>Export &amp; Starter Decks</span>
            </div>
            <button
              type="button"
              className="excalideck-btn is-primary"
              onClick={() => setExportOpen(true)}
            >
              ↓ Export Deck (PPTX / PDF / HTML / ZIP)
            </button>
            <button
              type="button"
              className="excalideck-btn"
              onClick={() => setImportOpen(true)}
            >
              ⤴ Import from excalidraw.com (Link / File)
            </button>
            <button
              type="button"
              className="excalideck-btn"
              onClick={() => setGeneratorOpen(true)}
            >
              ✦ Generate Deck from Markdown / Mermaid
            </button>
            <button
              type="button"
              className="excalideck-btn is-subtle"
              onClick={handleLoadShowcase}
            >
              ★ Reload 7-Slide Interactive Showcase
            </button>
          </div>

          <div
            style={{
              fontSize: 11,
              color: "var(--color-muted-darker)",
              lineHeight: 1.45,
              padding: "4px 6px",
              textAlign: "center",
            }}
          >
            Excalideck is built on{" "}
            <a
              href="https://github.com/excalidraw/excalidraw"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: "var(--color-primary)", fontWeight: 600 }}
            >
              Excalidraw
            </a>{" "}
            (MIT License).{" "}
            <a
              href="https://github.com/nyfeblade/excalideck"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: "var(--color-primary)", fontWeight: 600 }}
            >
              Source on GitHub
            </a>
          </div>
        </div>
      )}
    </div>
  );
};
