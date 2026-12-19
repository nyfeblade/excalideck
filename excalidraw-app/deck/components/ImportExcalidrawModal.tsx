import React, { useRef, useState } from "react";

import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

import { useAtom, useAtomValue } from "../../app-jotai";
import { deckAnimator } from "../animationEngine";
import { AUTO_ANIMATE_INTENSITIES } from "../autoAnimator";
import { resolveSlides } from "../deckEngine";
import {
  fetchFromExcalidrawLink,
  insertImportedDrawingIntoDeck,
  loadFromExcalidrawFile,
  parseRawExcalidrawJson,
  type ExcalidrawImportMode,
  type ImportedExcalidrawPayload,
} from "../excalidrawImporter";
import {
  insertImportedPptxIntoDeck,
  loadFromPptxFile,
} from "../pptxImporter";
import {
  activeSlideIdAtom,
  autoAnimateIntensityAtom,
  autoAnimatePacingAtom,
  autoAnimateStyleAtom,
  deckSceneRevisionAtom,
  deckSettingsAtom,
  importModalInitialTabAtom,
  importModalOpenAtom,
  persistDeckSettings,
  replayBannerAtom,
} from "../store";

export const ImportExcalidrawModal: React.FC<{
  api: ExcalidrawImperativeAPI;
}> = ({ api }) => {
  const [open, setOpen] = useAtom(importModalOpenAtom);
  const [sourceTab, setSourceTab] = useAtom(importModalInitialTabAtom);
  const [settings, setSettings] = useAtom(deckSettingsAtom);
  const style = useAtomValue(autoAnimateStyleAtom);
  const [intensity, setIntensity] = useAtom(autoAnimateIntensityAtom);
  const pacing = useAtomValue(autoAnimatePacingAtom);
  const [, setActiveSlideId] = useAtom(activeSlideIdAtom);
  const [, bumpRevision] = useAtom(deckSceneRevisionAtom);
  const [, setReplayBanner] = useAtom(replayBannerAtom);

  const [linkInput, setLinkInput] = useState("");
  const [jsonInput, setJsonInput] = useState("");
  const [importMode, setImportMode] =
    useState<ExcalidrawImportMode>("new-slide-fit");
  const [pptxPlacement, setPptxPlacement] = useState<"replace" | "append">(
    "replace",
  );
  const [autoAnimateOnImport, setAutoAnimateOnImport] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pptxInputRef = useRef<HTMLInputElement | null>(null);

  if (!open) {
    return null;
  }

  const commitPayload = (payload: ImportedExcalidrawPayload) => {
    const result = insertImportedDrawingIntoDeck(api, payload, settings, {
      mode: importMode,
      autoAnimate: autoAnimateOnImport,
      autoAnimateOptions: { style, intensity, pacing },
    });
    bumpRevision((n) => n + 1);
    if (result.firstSlideId) {
      setActiveSlideId(result.firstSlideId);
    }
    setOpen(false);
    setLinkInput("");
    setJsonInput("");
    api.setToast({
      message: `Imported ${result.elementsImported} elements into ${result.slidesCreated} slide${
        result.slidesCreated === 1 ? "" : "s"
      }${autoAnimateOnImport ? " & choreographed with Automatica ✨" : ""}!`,
      duration: 3400,
    });

    // Live-replay the imported slide if Auto-Animate was checked!
    if (autoAnimateOnImport && result.firstSlideId) {
      window.setTimeout(() => {
        const slides = resolveSlides(api.getSceneElements(), settings);
        const importedSlide = slides.find((s) => s.id === result.firstSlideId);
        if (importedSlide) {
          deckAnimator.playSlideChoreography({
            api,
            slide: importedSlide,
            onStepChange: (step, max) =>
              setReplayBanner(
                `✨ Automatica replaying imported slide · Step ${step} / ${max}`,
              ),
            onComplete: () => setReplayBanner(null),
          });
        }
      }, 540);
    }
  };

  const handleImportLink = async () => {
    setError(null);
    setBusy("Fetching & decrypting drawing from excalidraw.com…");
    try {
      const payload = await fetchFromExcalidrawLink(linkInput);
      commitPayload(payload);
    } catch (err: any) {
      setError(err?.message || "Failed to import link.");
    } finally {
      setBusy(null);
    }
  };

  const handleImportPptxFile = async (file: File) => {
    setError(null);
    setBusy(`Unpacking PowerPoint slides from ${file.name}…`);
    try {
      const parsed = await loadFromPptxFile(file);
      const nextSettings =
        pptxPlacement === "replace"
          ? {
              ...settings,
              title: parsed.title || settings.title,
              author: parsed.author || settings.author,
              aspectRatio: parsed.aspectRatio,
            }
          : settings;

      if (pptxPlacement === "replace") {
        setSettings(nextSettings);
        persistDeckSettings(nextSettings);
      }

      const result = insertImportedPptxIntoDeck(api, parsed, nextSettings, {
        mode: pptxPlacement,
        autoAnimate: autoAnimateOnImport,
        autoAnimateOptions: { style, intensity, pacing },
      });

      bumpRevision((n) => n + 1);
      if (result.firstSlideId) {
        setActiveSlideId(result.firstSlideId);
        const slides = resolveSlides(api.getSceneElements(), nextSettings);
        const firstSlide = slides.find((s) => s.id === result.firstSlideId);
        if (firstSlide) {
          window.setTimeout(() => {
            api.setViewport({
              target: firstSlide.frame,
              fit: "contain",
              offsets: { top: 76, right: 320, bottom: 72, left: 32 },
              animation: { duration: 480, easing: "expo-out" },
            });
          }, 40);
        }
      }

      setOpen(false);
      const notesNote =
        result.notesImported > 0
          ? `, ${result.notesImported} speaker note${
              result.notesImported === 1 ? "" : "s"
            }`
          : "";
      api.setToast({
        message: `Imported ${result.slidesImported} PowerPoint slide${
          result.slidesImported === 1 ? "" : "s"
        } (${result.elementsImported} elements${notesNote})${
          autoAnimateOnImport ? " & choreographed with Automatica ✨" : ""
        }!`,
        duration: 4000,
      });
    } catch (err: any) {
      setError(
        err?.message ||
          "Could not decode this .pptx file. Ensure it is a valid PowerPoint (.pptx) presentation.",
      );
    } finally {
      setBusy(null);
    }
  };

  const handleImportFile = async (file: File) => {
    if (file.name.toLowerCase().endsWith(".pptx")) {
      await handleImportPptxFile(file);
      return;
    }
    setError(null);
    setBusy(`Reading ${file.name}…`);
    try {
      const payload = await loadFromExcalidrawFile(file);
      commitPayload(payload);
    } catch (err: any) {
      setError(
        err?.message ||
          "Could not decode Excalidraw scene from this file. Make sure PNG/SVG files were exported with 'Embed scene' enabled.",
      );
    } finally {
      setBusy(null);
    }
  };

  const handleImportJson = () => {
    setError(null);
    try {
      const payload = parseRawExcalidrawJson(jsonInput);
      commitPayload(payload);
    } catch (err: any) {
      setError(err?.message || "Invalid Excalidraw JSON.");
    }
  };

  return (
    <div
      className="excalideck-modal-backdrop"
      onClick={() => !busy && setOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Import PowerPoint or Excalidraw"
    >
      <div
        className="excalideck-modal"
        style={{ width: "min(720px, 94vw)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="excalideck-modal-header">
          <h2>⤴ Import PPTX &amp; Excalidraw</h2>
          <button
            type="button"
            className="excalideck-icon-btn"
            disabled={Boolean(busy)}
            onClick={() => setOpen(false)}
          >
            ✕
          </button>
        </div>

        <div className="excalideck-modal-body">
          {/* Source Selector Tabs */}
          <div className="excalideck-action-row">
            {(
              [
                ["pptx", "📊 PowerPoint (.pptx)"],
                ["link", "🔗 excalidraw.com Link"],
                ["file", "📂 Upload File"],
                ["json", "📋 Paste JSON"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={`excalideck-btn ${
                  sourceTab === id ? "is-active" : "is-subtle"
                }`}
                style={{ flex: 1, whiteSpace: "nowrap" }}
                onClick={() => {
                  setSourceTab(id);
                  setError(null);
                }}
              >
                {label}
              </button>
            ))}
          </div>

          {error && (
            <div
              style={{
                padding: "9px 12px",
                borderRadius: 8,
                background: "var(--color-danger-background)",
                color: "var(--color-danger-color)",
                fontSize: 12.5,
              }}
            >
              {error}
            </div>
          )}

          {busy && (
            <div
              style={{
                padding: "10px 12px",
                borderRadius: 8,
                background: "var(--color-surface-primary-container)",
                color: "var(--color-on-primary-container)",
                fontWeight: 600,
                fontSize: 13,
              }}
            >
              ⏳ {busy}
            </div>
          )}

          {sourceTab === "pptx" && (
            <div
              className="excalideck-section"
              style={{
                alignItems: "center",
                justifyContent: "center",
                textAlign: "center",
                padding: "28px 18px",
                borderStyle: "dashed",
                borderWidth: 2,
                borderColor: dragOver
                  ? "var(--color-primary)"
                  : "var(--default-border-color)",
                background: dragOver
                  ? "var(--color-surface-primary-container)"
                  : "var(--color-surface-mid)",
                cursor: "pointer",
              }}
              onClick={() => pptxInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                const file = e.dataTransfer.files?.[0];
                if (file) {
                  handleImportPptxFile(file);
                }
              }}
            >
              <div style={{ fontSize: 30 }}>📊</div>
              <div style={{ fontWeight: 700, fontSize: 14 }}>
                Drop a PowerPoint (.pptx) deck here
              </div>
              <div
                style={{
                  fontSize: 12,
                  color: "var(--color-muted-darker)",
                  maxWidth: 460,
                  lineHeight: 1.45,
                }}
              >
                Imports slides in exact order with editable shapes, text,
                bullets, tables, arrows, embedded images, theme colors, and
                speaker notes — 100% locally offline.
              </div>
              <button
                type="button"
                className="excalideck-btn is-primary"
                style={{ marginTop: 6 }}
                onClick={(e) => {
                  e.stopPropagation();
                  pptxInputRef.current?.click();
                }}
              >
                Choose .pptx File…
              </button>
              <input
                ref={pptxInputRef}
                type="file"
                accept=".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation"
                style={{ display: "none" }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) {
                    handleImportPptxFile(file);
                  }
                }}
              />
            </div>
          )}

          {sourceTab === "link" && (
            <div className="excalideck-section">
              <div className="excalideck-field">
                <label>Paste Shareable Link from excalidraw.com</label>
                <input
                  type="text"
                  placeholder="https://excalidraw.com/#json=5645858175483904,..."
                  value={linkInput}
                  onChange={(e) => setLinkInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && linkInput.trim()) {
                      handleImportLink();
                    }
                  }}
                />
              </div>
              <div
                style={{
                  fontSize: 11.5,
                  color: "var(--color-muted-darker)",
                  lineHeight: 1.45,
                }}
              >
                On <strong>excalidraw.com</strong>, click{" "}
                <strong>Share → Export to link</strong> and paste the URL here.
                Excalideck fetches, AES-decrypts locally, pulls embedded images,
                and turns it straight into editable slide(s).
              </div>
            </div>
          )}

          {sourceTab === "file" && (
            <div
              className="excalideck-section"
              style={{
                alignItems: "center",
                justifyContent: "center",
                textAlign: "center",
                padding: "28px 18px",
                borderStyle: "dashed",
                borderWidth: 2,
                borderColor: dragOver
                  ? "var(--color-primary)"
                  : "var(--default-border-color)",
                background: dragOver
                  ? "var(--color-surface-primary-container)"
                  : "var(--color-surface-mid)",
                cursor: "pointer",
              }}
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                const file = e.dataTransfer.files?.[0];
                if (file) {
                  handleImportFile(file);
                }
              }}
            >
              <div style={{ fontSize: 30 }}>📂</div>
              <div style={{ fontWeight: 700, fontSize: 14 }}>
                Drop a .pptx, .excalidraw, .png, or .svg file here
              </div>
              <div
                style={{
                  fontSize: 12,
                  color: "var(--color-muted-darker)",
                }}
              >
                Works with PowerPoint (.pptx) decks and any file saved from
                excalidraw.com (including PNGs &amp; SVGs with &quot;Embed
                scene&quot;)
              </div>
              <button
                type="button"
                className="excalideck-btn is-primary"
                style={{ marginTop: 6 }}
                onClick={(e) => {
                  e.stopPropagation();
                  fileInputRef.current?.click();
                }}
              >
                Choose File…
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pptx,.excalidraw,.json,.png,.svg"
                style={{ display: "none" }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) {
                    handleImportFile(file);
                  }
                }}
              />
            </div>
          )}

          {sourceTab === "json" && (
            <div className="excalideck-field">
              <label>Paste Excalidraw JSON or Copied Elements</label>
              <textarea
                className="excalideck-md-editor"
                style={{ minHeight: 165 }}
                placeholder='{"type": "excalidraw", "elements": [...]}'
                value={jsonInput}
                onChange={(e) => setJsonInput(e.target.value)}
              />
            </div>
          )}

          {/* Smart Placement & Automatica Hook */}
          <div className="excalideck-section">
            <div className="excalideck-section-title">
              <span>Slide Placement</span>
            </div>
            {sourceTab === "pptx" ? (
              <div className="excalideck-action-row">
                {(
                  [
                    ["replace", "Replace Current Deck"],
                    ["append", "Append After Existing Slides"],
                  ] as const
                ).map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    className={`excalideck-btn is-subtle ${
                      pptxPlacement === m ? "is-active" : ""
                    }`}
                    style={{ flex: 1 }}
                    onClick={() => setPptxPlacement(m)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="excalideck-action-row">
                {(
                  [
                    ["new-slide-fit", "Auto-Fit New Slide"],
                    ["auto-split-slides", "Smart Multi-Slide Split"],
                    ["replace-deck", "Replace Whole Deck"],
                  ] as [ExcalidrawImportMode, string][]
                ).map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    className={`excalideck-btn is-subtle ${
                      importMode === m ? "is-active" : ""
                    }`}
                    style={{ flex: 1 }}
                    onClick={() => setImportMode(m)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                fontSize: 12.5,
                fontWeight: 600,
                cursor: "pointer",
                marginTop: 4,
              }}
            >
              <input
                type="checkbox"
                checked={autoAnimateOnImport}
                onChange={(e) => setAutoAnimateOnImport(e.target.checked)}
              />
              ✨ Run Automatica Animator immediately on imported slide(s)
            </label>
            {autoAnimateOnImport && (
              <div className="excalideck-action-row" style={{ marginTop: 2 }}>
                {AUTO_ANIMATE_INTENSITIES.map((lvl) => (
                  <button
                    key={lvl.id}
                    type="button"
                    className={`excalideck-btn is-subtle ${
                      intensity === lvl.id ? "is-active" : ""
                    }`}
                    style={{ flex: 1, fontSize: 11, padding: "4px 6px", whiteSpace: "nowrap" }}
                    onClick={() => setIntensity(lvl.id)}
                    title={lvl.description}
                  >
                    {lvl.badge} {lvl.shortLabel}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="excalideck-modal-footer">
          <button
            type="button"
            className="excalideck-btn"
            disabled={Boolean(busy)}
            onClick={() => setOpen(false)}
          >
            Cancel
          </button>
          {sourceTab === "pptx" && (
            <div
              className="excalideck-section"
              style={{
                alignItems: "center",
                justifyContent: "center",
                textAlign: "center",
                padding: "28px 18px",
                borderStyle: "dashed",
                borderWidth: 2,
                borderColor: dragOver
                  ? "var(--color-primary)"
                  : "var(--default-border-color)",
                background: dragOver
                  ? "var(--color-surface-primary-container)"
                  : "var(--color-surface-mid)",
                cursor: "pointer",
              }}
              onClick={() => pptxInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                const file = e.dataTransfer.files?.[0];
                if (file) {
                  handleImportPptxFile(file);
                }
              }}
            >
              <div style={{ fontSize: 30 }}>📊</div>
              <div style={{ fontWeight: 700, fontSize: 14 }}>
                Drop a PowerPoint (.pptx) deck here
              </div>
              <div
                style={{
                  fontSize: 12,
                  color: "var(--color-muted-darker)",
                  maxWidth: 460,
                  lineHeight: 1.45,
                }}
              >
                Imports slides in exact order with editable shapes, text,
                bullets, tables, arrows, embedded images, theme colors, and
                speaker notes — 100% locally offline.
              </div>
              <button
                type="button"
                className="excalideck-btn is-primary"
                style={{ marginTop: 6 }}
                onClick={(e) => {
                  e.stopPropagation();
                  pptxInputRef.current?.click();
                }}
              >
                Choose .pptx File…
              </button>
              <input
                ref={pptxInputRef}
                type="file"
                accept=".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation"
                style={{ display: "none" }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) {
                    handleImportPptxFile(file);
                  }
                }}
              />
            </div>
          )}

          {sourceTab === "link" && (
            <button
              type="button"
              className="excalideck-btn is-primary"
              disabled={Boolean(busy) || !linkInput.trim()}
              onClick={handleImportLink}
            >
              ⤴ Import from Link
            </button>
          )}
          {sourceTab === "json" && (
            <button
              type="button"
              className="excalideck-btn is-primary"
              disabled={Boolean(busy) || !jsonInput.trim()}
              onClick={handleImportJson}
            >
              ⤴ Import JSON
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
