import React from "react";

import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

import { useAtom, useAtomValue } from "../../app-jotai";
import { applyThemeAndMasterToDeck } from "../deckEngine";
import {
  activeSlideIdAtom,
  deckSceneRevisionAtom,
  deckSettingsAtom,
  presentationModeAtom,
  slideStripVisibleAtom,
} from "../store";
import { createSlideFromTemplate } from "../templates";

import type { ResolvedSlide } from "../types";

export const SlideStripBar: React.FC<{
  api: ExcalidrawImperativeAPI;
  slides: ResolvedSlide[];
  onStartPresent: (slideIndex?: number, openConsole?: boolean) => void;
}> = ({ api, slides, onStartPresent }) => {
  const mode = useAtomValue(presentationModeAtom);
  const visible = useAtomValue(slideStripVisibleAtom);
  const settings = useAtomValue(deckSettingsAtom);
  const [activeSlideId, setActiveSlideId] = useAtom(activeSlideIdAtom);
  const [, bumpRevision] = useAtom(deckSceneRevisionAtom);

  if (mode !== "edit" || !visible || slides.length === 0) {
    return null;
  }

  const activeIdx = Math.max(
    0,
    slides.findIndex((s) => s.id === activeSlideId),
  );
  const activeSlide = slides[activeIdx] ?? slides[0];

  const focusSlide = (slide: ResolvedSlide) => {
    setActiveSlideId(slide.id);
    api.setViewport({
      target: slide.frame,
      fit: "contain",
      offsets: { top: 76, right: 320, bottom: 72, left: 32 },
      animation: { duration: 420, easing: "expo-out" },
    });
  };

  const handleQuickAdd = () => {
    const newId = createSlideFromTemplate(api, "two-column", settings, activeIdx);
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
        offsets: { top: 76, right: 320, bottom: 72, left: 32 },
        animation: { duration: 420, easing: "expo-out" },
      });
    }
  };

  return (
    <div className="excalideck-bottom-strip" role="navigation" aria-label="Slide strip">
      <button
        type="button"
        className="excalideck-icon-btn"
        style={{ height: 26, padding: "0 6px" }}
        disabled={activeIdx <= 0}
        onClick={() => focusSlide(slides[activeIdx - 1])}
        title="Focus previous slide"
      >
        ‹
      </button>

      <div className="excalideck-strip-chips">
        {slides.map((s, idx) => (
          <button
            key={s.id}
            type="button"
            className={`excalideck-strip-chip ${
              activeSlide?.id === s.id ? "is-active" : ""
            }`}
            onClick={() => focusSlide(s)}
            title={s.title}
          >
            {idx + 1}
            {s.data.transition === "magic-move" ? "✦" : ""}
          </button>
        ))}
      </div>

      <button
        type="button"
        className="excalideck-icon-btn"
        style={{ height: 26, padding: "0 6px" }}
        disabled={activeIdx >= slides.length - 1}
        onClick={() => focusSlide(slides[activeIdx + 1])}
        title="Focus next slide"
      >
        ›
      </button>

      <div className="excalideck-divider-v" />

      <button
        type="button"
        className="excalideck-icon-btn"
        style={{ height: 26, padding: "0 7px" }}
        onClick={handleQuickAdd}
        title="Add a new slide after current"
      >
        +
      </button>

      <button
        type="button"
        className="excalideck-icon-btn"
        style={{ height: 26, padding: "0 8px", color: "var(--color-primary)" }}
        onClick={() => onStartPresent(activeIdx, false)}
        title={`Present from Slide ${activeIdx + 1}`}
      >
        ▶
      </button>
    </div>
  );
};
