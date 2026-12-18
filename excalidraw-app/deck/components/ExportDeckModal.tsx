import React, { useRef, useState } from "react";

import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

import { useAtom } from "../../app-jotai";
import {
  exportDeckToJson,
  exportDeckToPdf,
  exportDeckToPngZip,
  exportDeckToPptx,
  exportDeckToStandaloneHtml,
  exportDeckToSvgZip,
  exportSlideToPng,
  exportSpeakerNotesMarkdown,
  importDeckFromJsonFile,
} from "../exportEngine";
import {
  activeSlideIdAtom,
  deckExportModalOpenAtom,
  deckSceneRevisionAtom,
  deckSettingsAtom,
  persistDeckSettings,
} from "../store";

import type { ResolvedSlide } from "../types";

export const ExportDeckModal: React.FC<{
  api: ExcalidrawImperativeAPI;
  slides: ResolvedSlide[];
}> = ({ api, slides }) => {
  const [open, setOpen] = useAtom(deckExportModalOpenAtom);
  const [settings, setSettings] = useAtom(deckSettingsAtom);
  const [activeSlideId] = useAtom(activeSlideIdAtom);
  const [, bumpRevision] = useAtom(deckSceneRevisionAtom);

  const [busyLabel, setBusyLabel] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!open) {
    return null;
  }

  const visibleCount = slides.filter((s) => !s.data.skip).length;
  const activeSlide =
    slides.find((s) => s.id === activeSlideId) ?? slides[0] ?? null;

  const runTask = async (label: string, fn: () => Promise<void>) => {
    setError(null);
    setBusyLabel(label);
    try {
      await fn();
      api.setToast({ message: `${label} complete!`, duration: 2600 });
    } catch (err: any) {
      setError(err?.message || "Export failed.");
    } finally {
      setBusyLabel(null);
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      return;
    }
    e.target.value = "";
    await runTask("Importing deck", async () => {
      const importedSettings = await importDeckFromJsonFile(api, file);
      if (importedSettings) {
        const merged = { ...settings, ...importedSettings };
        setSettings(merged);
        persistDeckSettings(merged);
      }
      bumpRevision((n) => n + 1);
      setOpen(false);
    });
  };

  return (
    <div
      className="excalideck-modal-backdrop"
      onClick={() => !busyLabel && setOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Export Excalideck"
    >
      <div
        className="excalideck-modal"
        style={{ width: "min(760px, 95vw)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="excalideck-modal-header">
          <h2>↓ Export Studio ({visibleCount} slides)</h2>
          <button
            type="button"
            className="excalideck-icon-btn"
            disabled={Boolean(busyLabel)}
            onClick={() => setOpen(false)}
          >
            ✕
          </button>
        </div>

        <div className="excalideck-modal-body">
          {error && (
            <div
              style={{
                padding: "8px 12px",
                borderRadius: 8,
                background: "var(--color-danger-background)",
                color: "var(--color-danger-color)",
                fontSize: 12.5,
              }}
            >
              {error}
            </div>
          )}

          {busyLabel && (
            <div
              style={{
                padding: "10px 14px",
                borderRadius: 8,
                background: "var(--color-surface-primary-container)",
                color: "var(--color-on-primary-container)",
                fontWeight: 600,
                fontSize: 13,
              }}
            >
              ⏳ {busyLabel}...
            </div>
          )}

          <div className="excalideck-export-grid">
            <div className="excalideck-export-card">
              <h3>📊 PowerPoint (.pptx)</h3>
              <p>
                Native widescreen PowerPoint presentation with crisp 1920px
                slides <strong>and embedded speaker notes</strong>. Opens in
                PowerPoint, Keynote &amp; Google Slides.
              </p>
              <button
                type="button"
                className="excalideck-btn is-primary"
                disabled={Boolean(busyLabel) || visibleCount === 0}
                onClick={() =>
                  runTask("PowerPoint (.pptx) Export", () =>
                    exportDeckToPptx(api, slides, settings, (done, total) =>
                      setBusyLabel(`Building PPTX slide ${done} / ${total}`),
                    ),
                  )
                }
              >
                Download .pptx
              </button>
            </div>

            <div className="excalideck-export-card">
              <h3>📄 Multi-Page PDF (.pdf)</h3>
              <p>
                High-DPI landscape PDF deck with exact slide aspect ratio —
                ready for Slack, email, printouts, or investor memos.
              </p>
              <button
                type="button"
                className="excalideck-btn is-primary"
                disabled={Boolean(busyLabel) || visibleCount === 0}
                onClick={() =>
                  runTask("PDF Export", () =>
                    exportDeckToPdf(api, slides, settings, (done, total) =>
                      setBusyLabel(`Rendering PDF slide ${done} / ${total}`),
                    ),
                  )
                }
              >
                Download .pdf
              </button>
            </div>

            <div className="excalideck-export-card">
              <h3>🌐 Standalone HTML Deck</h3>
              <p>
                Single self-contained offline HTML5 presentation with crisp SVG
                vector slides, overview grid, live laser &amp; speaker notes.
              </p>
              <button
                type="button"
                className="excalideck-btn"
                disabled={Boolean(busyLabel) || visibleCount === 0}
                onClick={() =>
                  runTask("Standalone HTML Export", () =>
                    exportDeckToStandaloneHtml(
                      api,
                      slides,
                      settings,
                      (done, total) =>
                        setBusyLabel(`Vectorizing SVG slide ${done} / ${total}`),
                    ),
                  )
                }
              >
                Download .html
              </button>
            </div>

            <div className="excalideck-export-card">
              <h3>🗂 Batch Slide Packs (.zip)</h3>
              <p>
                Export every slide at once as numbered 2× PNGs or scalable
                vector SVGs packaged into a clean ZIP archive.
              </p>
              <div className="excalideck-action-row">
                <button
                  type="button"
                  className="excalideck-btn"
                  style={{ flex: 1 }}
                  disabled={Boolean(busyLabel) || visibleCount === 0}
                  onClick={() =>
                    runTask("PNG Pack Export", () =>
                      exportDeckToPngZip(api, slides, settings, (done, total) =>
                        setBusyLabel(`Rendering PNG ${done} / ${total}`),
                      ),
                    )
                  }
                >
                  PNG Pack .zip
                </button>
                <button
                  type="button"
                  className="excalideck-btn"
                  style={{ flex: 1 }}
                  disabled={Boolean(busyLabel) || visibleCount === 0}
                  onClick={() =>
                    runTask("SVG Pack Export", () =>
                      exportDeckToSvgZip(api, slides, settings, (done, total) =>
                        setBusyLabel(`Vectorizing SVG ${done} / ${total}`),
                      ),
                    )
                  }
                >
                  SVG Pack .zip
                </button>
              </div>
            </div>

            <div className="excalideck-export-card">
              <h3>✦ Native .excalideck.json</h3>
              <p>
                Full editable archive preserving frames, build steps, Magic Move
                IDs, speaker notes &amp; themes. 100% Excalidraw-compatible.
              </p>
              <div className="excalideck-action-row">
                <button
                  type="button"
                  className="excalideck-btn"
                  style={{ flex: 1 }}
                  disabled={Boolean(busyLabel)}
                  onClick={() => {
                    exportDeckToJson(api, settings);
                    api.setToast({
                      message: "Saved .excalideck.json!",
                      duration: 2400,
                    });
                  }}
                >
                  Save Deck
                </button>
                <button
                  type="button"
                  className="excalideck-btn is-subtle"
                  disabled={Boolean(busyLabel)}
                  onClick={() => fileInputRef.current?.click()}
                >
                  Open…
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,.excalidraw"
                  style={{ display: "none" }}
                  onChange={handleImport}
                />
              </div>
            </div>

            <div className="excalideck-export-card">
              <h3>🖼 Single Slide &amp; Notes</h3>
              <p>
                Grab the active slide ({activeSlide?.title || "none"}) as a 2×
                PNG, or export all speaker notes as a clean Markdown script.
              </p>
              <div className="excalideck-action-row">
                <button
                  type="button"
                  className="excalideck-btn"
                  style={{ flex: 1 }}
                  disabled={Boolean(busyLabel) || !activeSlide}
                  onClick={() =>
                    activeSlide &&
                    runTask("Slide PNG Export", () =>
                      exportSlideToPng(api, activeSlide),
                    )
                  }
                >
                  Active .png
                </button>
                <button
                  type="button"
                  className="excalideck-btn is-subtle"
                  style={{ flex: 1 }}
                  disabled={Boolean(busyLabel) || visibleCount === 0}
                  onClick={() => {
                    exportSpeakerNotesMarkdown(slides, settings);
                    api.setToast({
                      message: "Exported speaker notes .md!",
                      duration: 2200,
                    });
                  }}
                >
                  Notes .md
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="excalideck-modal-footer">
          <span style={{ fontSize: 12, color: "var(--color-muted-darker)" }}>
            100% local offline export — zero cloud uploads required.
          </span>
          <button
            type="button"
            className="excalideck-btn"
            disabled={Boolean(busyLabel)}
            onClick={() => setOpen(false)}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
