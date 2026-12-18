import React, { useState } from "react";

import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

import { useAtom, useAtomValue } from "../../app-jotai";
import { deckAnimator } from "../animationEngine";
import {
  AUTO_ANIMATE_INTENSITIES,
  AUTO_ANIMATE_STYLES,
  clearSlideAnimations,
  runAutomaticaAnimator,
  type AutoAnimateReport,
} from "../autoAnimator";
import { resolveSlides } from "../deckEngine";
import {
  activeSlideIdAtom,
  autoAnimateIntensityAtom,
  autoAnimateModalOpenAtom,
  autoAnimatePacingAtom,
  autoAnimateStyleAtom,
  deckSceneRevisionAtom,
  deckSettingsAtom,
  replayBannerAtom,
} from "../store";

import type { ResolvedSlide } from "../types";

export const AutoAnimateModal: React.FC<{
  api: ExcalidrawImperativeAPI;
  slides: ResolvedSlide[];
}> = ({ api, slides }) => {
  const [open, setOpen] = useAtom(autoAnimateModalOpenAtom);
  const [style, setStyle] = useAtom(autoAnimateStyleAtom);
  const [intensity, setIntensity] = useAtom(autoAnimateIntensityAtom);
  const [pacing, setPacing] = useAtom(autoAnimatePacingAtom);
  const settings = useAtomValue(deckSettingsAtom);
  const activeSlideId = useAtomValue(activeSlideIdAtom);
  const [, bumpRevision] = useAtom(deckSceneRevisionAtom);
  const [, setReplayBanner] = useAtom(replayBannerAtom);

  const [lastReport, setLastReport] = useState<AutoAnimateReport | null>(null);

  if (!open) {
    return null;
  }

  const activeSlide =
    slides.find((s) => s.id === activeSlideId) ?? slides[0] ?? null;

  const triggerReplay = (slideId: string) => {
    const freshSlides = resolveSlides(api.getSceneElements(), settings);
    const target = freshSlides.find((s) => s.id === slideId);
    if (!target) {
      return;
    }
    api.setViewport({
      target: target.frame,
      fit: "contain",
      offsets: { top: 76, right: 320, bottom: 72, left: 32 },
      animation: { duration: 360, easing: "expo-out" },
    });
    window.setTimeout(() => {
      deckAnimator.playSlideChoreography({
        api,
        slide: target,
        onStepChange: (step, max) =>
          setReplayBanner(
            `✨ Automatica replaying "${target.title}" · Step ${step} / ${max}`,
          ),
        onComplete: () => setReplayBanner(null),
      });
    }, 390);
  };

  const handleAnimate = (scope: "slide" | "deck", autoPlay = true) => {
    const targetId = scope === "slide" ? activeSlide?.id : undefined;
    const report = runAutomaticaAnimator(
      api,
      settings,
      {
        style,
        intensity,
        pacing,
        choreographTransitions: scope === "deck",
      },
      targetId,
    );
    setLastReport(report);
    bumpRevision((n) => n + 1);

    const summary =
      scope === "deck"
        ? `✨ Automatica choreographed ${report.slidesAnimated} slides · ${report.elementsAnimated} elements · ${report.drawOnCount} draw-on inks${
            report.magicMovePairs > 0
              ? ` · ${report.magicMovePairs} Magic Move links!`
              : "!"
          }`
        : `✨ Automatica choreographed "${activeSlide?.title}" (${report.elementsAnimated} elements · ${report.maxStepOnFirstSlide} beats)!`;

    api.setToast({ message: summary, duration: 3800 });

    if (autoPlay && activeSlide) {
      setOpen(false);
      triggerReplay(activeSlide.id);
    }
  };

  return (
    <div
      className="excalideck-modal-backdrop"
      onClick={() => setOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Automatica Animator"
    >
      <div
        className="excalideck-modal"
        style={{ width: "min(680px, 94vw)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="excalideck-modal-header">
          <h2>✨ Automatica — Intelligent Auto-Animator</h2>
          <button
            type="button"
            className="excalideck-icon-btn"
            onClick={() => setOpen(false)}
          >
            ✕
          </button>
        </div>

        <div className="excalideck-modal-body">
          <p
            style={{
              margin: 0,
              fontSize: 13,
              color: "var(--color-muted-darker)",
              lineHeight: 1.5,
            }}
          >
            Automatica analyzes your slide&apos;s visual hierarchy, directed
            arrow graphs, containment groups, and doodles — then choreographs
            draw-on strokes, build steps, micro-staggers, spatial camera arcs,
            and cross-slide Magic Move links automatically. (Fully undoable with{" "}
            <code>Cmd+Z</code>!)
          </p>

          <div className="excalideck-section">
            <div className="excalideck-section-title">
              <span>Animation Weight / Intensity</span>
              <span style={{ fontWeight: 500, textTransform: "none", letterSpacing: 0 }}>
                {AUTO_ANIMATE_INTENSITIES.find((i) => i.id === intensity)?.name}
              </span>
            </div>
            <div className="excalideck-template-grid">
              {AUTO_ANIMATE_INTENSITIES.map((lvl) => (
                <button
                  key={lvl.id}
                  type="button"
                  className="excalideck-template-card"
                  style={
                    intensity === lvl.id
                      ? {
                          borderColor: "var(--color-primary)",
                          background:
                            "var(--color-surface-primary-container)",
                        }
                      : undefined
                  }
                  onClick={() => setIntensity(lvl.id)}
                >
                  <span className="tpl-name">
                    {lvl.badge} {lvl.name}
                  </span>
                  <span className="tpl-desc">{lvl.description}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="excalideck-section">
            <div className="excalideck-section-title">
              <span>Director Motion Style</span>
            </div>
            <div className="excalideck-template-grid">
              {AUTO_ANIMATE_STYLES.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className="excalideck-template-card"
                  style={
                    style === preset.id
                      ? {
                          borderColor: "var(--color-primary)",
                          background:
                            "var(--color-surface-primary-container)",
                        }
                      : undefined
                  }
                  onClick={() => setStyle(preset.id)}
                >
                  <span className="tpl-icon">{preset.badge}</span>
                  <span className="tpl-name">{preset.name}</span>
                  <span className="tpl-desc">{preset.description}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="excalideck-section">
            <div className="excalideck-section-title">
              <span>Pacing Mode</span>
            </div>
            <div className="excalideck-action-row">
              <button
                type="button"
                className={`excalideck-btn is-subtle ${
                  pacing === "click-beats" ? "is-active" : ""
                }`}
                style={{ flex: 1 }}
                onClick={() => setPacing("click-beats")}
              >
                ▸ Click-by-Click Beats (Keynote)
              </button>
              <button
                type="button"
                className={`excalideck-btn is-subtle ${
                  pacing === "auto-cascade" ? "is-active" : ""
                }`}
                style={{ flex: 1 }}
                onClick={() => setPacing("auto-cascade")}
              >
                ≈ Auto-Cascade Flow (Zero Clicks)
              </button>
            </div>
          </div>

          {lastReport && (
            <div
              style={{
                padding: "9px 12px",
                borderRadius: 8,
                background: "var(--color-surface-primary-container)",
                color: "var(--color-on-primary-container)",
                fontSize: 12.5,
                fontWeight: 600,
              }}
            >
              Last Run: {lastReport.slidesAnimated} slide(s) ·{" "}
              {lastReport.elementsAnimated} elements · {lastReport.drawOnCount}{" "}
              draw-on strokes · {lastReport.magicMovePairs} Magic Move links
            </div>
          )}
        </div>

        <div className="excalideck-modal-footer">
          <div
            className="excalideck-action-row"
            style={{ flexWrap: "nowrap", gap: 6 }}
          >
            <button
              type="button"
              className="excalideck-btn is-danger"
              style={{ whiteSpace: "nowrap" }}
              disabled={!slides.length}
              onClick={() => {
                clearSlideAnimations(api, activeSlide?.id);
                bumpRevision((n) => n + 1);
                api.setToast({
                  message: "Cleared animations on active slide.",
                  duration: 2000,
                });
              }}
            >
              ↺ Clear
            </button>
            {activeSlide && (
              <button
                type="button"
                className="excalideck-btn"
                style={{ whiteSpace: "nowrap" }}
                onClick={() => {
                  setOpen(false);
                  triggerReplay(activeSlide.id);
                }}
              >
                ▶ Replay
              </button>
            )}
          </div>

          <div
            className="excalideck-action-row"
            style={{ flexWrap: "nowrap", gap: 6 }}
          >
            <button
              type="button"
              className="excalideck-btn"
              style={{ whiteSpace: "nowrap" }}
              disabled={!activeSlide}
              onClick={() => handleAnimate("slide", true)}
            >
              ✨ Animate Slide
            </button>
            <button
              type="button"
              className="excalideck-btn is-primary"
              style={{ whiteSpace: "nowrap" }}
              disabled={!slides.length}
              onClick={() => handleAnimate("deck", true)}
            >
              ✨ Auto-Animate Whole Deck ({slides.length})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
