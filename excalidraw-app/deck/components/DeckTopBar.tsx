import React from "react";
import { useExcalidrawStateValue } from "@excalidraw/excalidraw";

import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

import { useAtom } from "../../app-jotai";
import {
  autoAnimateModalOpenAtom,
  deckExportModalOpenAtom,
  deckGeneratorOpenAtom,
  importModalOpenAtom,
  prKeynoteModalOpenAtom,
  presentationModeAtom,
} from "../store";

import type { ResolvedSlide } from "../types";

export const DeckTopBar: React.FC<{
  api: ExcalidrawImperativeAPI;
  slides: ResolvedSlide[];
  onStartPresent: (slideIndex?: number, openConsole?: boolean) => void;
  onEnterOverview: () => void;
}> = ({ api, slides, onStartPresent, onEnterOverview }) => {
  const [mode] = useAtom(presentationModeAtom);
  const [, setAutoAnimateOpen] = useAtom(autoAnimateModalOpenAtom);
  const [, setImportOpen] = useAtom(importModalOpenAtom);
  const [, setGeneratorOpen] = useAtom(deckGeneratorOpenAtom);
  const [, setPrKeynoteOpen] = useAtom(prKeynoteModalOpenAtom);
  const [, setExportOpen] = useAtom(deckExportModalOpenAtom);
  const openSidebar = useExcalidrawStateValue("openSidebar");

  if (mode !== "edit") {
    return null;
  }

  const isDeckSidebarOpen =
    openSidebar?.name === "default" && openSidebar?.tab === "presentation";

  return (
    <div
      className="excalideck-top-island"
      role="toolbar"
      aria-label="Excalideck controls"
    >
      <button
        type="button"
        className={`excalideck-icon-btn ${isDeckSidebarOpen ? "is-active" : ""}`}
        onClick={() =>
          api.toggleSidebar({
            name: "default",
            tab: "presentation",
          })
        }
        title="Open Excalideck Slides & Animation Studio"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="2" y="4" width="20" height="14" rx="2" />
          <path d="M8 21h8M12 18v3" />
        </svg>
        <span className="excalideck-badge">{slides.length}</span>
      </button>

      <button
        type="button"
        className="excalideck-icon-btn"
        disabled={slides.length === 0}
        onClick={() => setAutoAnimateOpen(true)}
        title="Automatica: Intelligently Auto-Animate Slide or Deck (⇧⌘A)"
      >
        <span>✨ Auto</span>
      </button>

      <button
        type="button"
        className="excalideck-icon-btn"
        onClick={() => setImportOpen(true)}
        title="Import PowerPoint (.pptx) or excalidraw.com drawing (⇧⌘I)"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 15V3m0 0L8 7m4-4l4 4" />
          <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
        </svg>
      </button>

      <button
        type="button"
        className="excalideck-icon-btn"
        onClick={() => setGeneratorOpen(true)}
        title="Generate slides from Markdown & Mermaid (⇧⌘M)"
      >
        <span>✦</span>
      </button>

      <button
        type="button"
        className="excalideck-icon-btn"
        onClick={() => setPrKeynoteOpen(true)}
        title="Fly Through Any PR / GitHub Repo (Codebase-to-Spatial-Keynote)"
      >
        <span>PR</span>
      </button>

      <button
        type="button"
        className="excalideck-icon-btn"
        disabled={slides.length === 0}
        onClick={onEnterOverview}
        title="Spatial Bird's-Eye Overview Map (G)"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
        </svg>
      </button>

      <button
        type="button"
        className="excalideck-icon-btn"
        disabled={slides.length === 0}
        onClick={() => setExportOpen(true)}
        title="Export PPTX, PDF, Standalone HTML, or ZIP Packs (⇧⌘E)"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 3v12m0 0l-4-4m4 4l4-4" />
          <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
        </svg>
      </button>

      <div className="excalideck-divider-v" />

      <button
        type="button"
        className="excalideck-icon-btn is-primary"
        disabled={slides.length === 0}
        onClick={() => onStartPresent(0, false)}
        title="Present Fullscreen Spatial Deck (Shift+Enter)"
      >
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d="M7 5.5v13l11-6.5-11-6.5z" />
        </svg>
        <span>Present</span>
      </button>

      <button
        type="button"
        className="excalideck-icon-btn"
        disabled={slides.length === 0}
        onClick={() => onStartPresent(0, true)}
        title="Present + Open Dual-Screen Presenter Console (⇧⌘P)"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="2" y="4" width="13" height="10" rx="2" />
          <rect x="9" y="10" width="13" height="10" rx="2" />
        </svg>
      </button>
    </div>
  );
};
