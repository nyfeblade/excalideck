import React, { useMemo, useState } from "react";

import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

import { useAtom, useAtomValue } from "../../app-jotai";
import { resolveSlides } from "../deckEngine";
import {
  MARKDOWN_STARTER_PRESETS,
  generateDeckFromMarkdown,
  parseMarkdownToSlides,
} from "../markdownDeckGenerator";
import {
  deckGeneratorOpenAtom,
  deckSceneRevisionAtom,
  deckSettingsAtom,
} from "../store";

export const MarkdownGeneratorModal: React.FC<{
  api: ExcalidrawImperativeAPI;
}> = ({ api }) => {
  const [open, setOpen] = useAtom(deckGeneratorOpenAtom);
  const settings = useAtomValue(deckSettingsAtom);
  const [, bumpRevision] = useAtom(deckSceneRevisionAtom);

  const [markdown, setMarkdown] = useState(
    MARKDOWN_STARTER_PRESETS[0].markdown,
  );

  const parsedPreview = useMemo(
    () => parseMarkdownToSlides(markdown),
    [markdown],
  );

  if (!open) {
    return null;
  }

  const handleGenerate = (mode: "replace" | "append") => {
    const count = generateDeckFromMarkdown(api, markdown, settings, mode);
    if (count > 0) {
      bumpRevision((n) => n + 1);
      const slides = resolveSlides(api.getSceneElements(), settings);
      const target =
        mode === "replace" ? slides[0] : slides[slides.length - count];
      if (target) {
        api.setViewport({
          target: target.frame,
          fit: "contain",
          offsets: { top: 76, right: 320, bottom: 72, left: 32 },
          animation: { duration: 520, easing: "expo-out" },
        });
      }
      api.setToast({
        message: `Generated ${count} hand-drawn Excalideck slides!`,
        duration: 2800,
      });
      setOpen(false);
    }
  };

  return (
    <div
      className="excalideck-modal-backdrop"
      onClick={() => setOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Markdown and Mermaid Deck Generator"
    >
      <div
        className="excalideck-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="excalideck-modal-header">
          <h2>
            <span>✦</span> Markdown &amp; Mermaid → Excalideck
          </h2>
          <button
            type="button"
            className="excalideck-icon-btn"
            onClick={() => setOpen(false)}
          >
            ✕
          </button>
        </div>

        <div className="excalideck-modal-body">
          <div className="excalideck-action-row">
            <span
              style={{
                fontSize: 12,
                fontWeight: 600,
                color: "var(--color-muted-darker)",
              }}
            >
              Starter Scripts:
            </span>
            {MARKDOWN_STARTER_PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                className="excalideck-btn is-subtle"
                onClick={() => setMarkdown(preset.markdown)}
                title={preset.description}
              >
                {preset.name}
              </button>
            ))}
          </div>

          <div className="excalideck-md-grid">
            <textarea
              className="excalideck-md-editor"
              value={markdown}
              onChange={(e) => setMarkdown(e.target.value)}
              spellCheck={false}
              placeholder="Separate slides with ---, use ```mermaid for diagrams, ||| for 2 columns, and Note: for speaker notes..."
            />

            <div
              className="excalideck-section"
              style={{ overflowY: "auto", maxHeight: 375 }}
            >
              <div className="excalideck-section-title">
                <span>Detected Outline</span>
                <span className="excalideck-badge">{parsedPreview.length}</span>
              </div>

              {parsedPreview.map((s, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: "8px 10px",
                    borderRadius: 8,
                    background: "var(--island-bg-color)",
                    border: "1px solid var(--default-border-color)",
                    display: "flex",
                    flexDirection: "column",
                    gap: 4,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 6,
                    }}
                  >
                    <strong style={{ fontSize: 12.5 }}>
                      {idx + 1}. {s.title}
                    </strong>
                    <span
                      style={{
                        fontSize: 10.5,
                        padding: "1px 6px",
                        borderRadius: 99,
                        background: "var(--color-surface-primary-container)",
                        color: "var(--color-on-primary-container)",
                        fontWeight: 600,
                      }}
                    >
                      {s.isCover
                        ? "Cover"
                        : s.mermaidGraph
                        ? `Mermaid (${s.mermaidGraph.nodes.length})`
                        : s.codeBlock
                        ? `Code (${s.codeBlock.lang})`
                        : s.quote
                        ? "Quote"
                        : s.rightBullets
                        ? "2-Col"
                        : `${s.bullets.length} Steps`}
                    </span>
                  </div>
                  {s.notes && (
                    <div
                      style={{
                        fontSize: 11,
                        color: "var(--color-muted-darker)",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      Note: {s.notes}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div
            style={{
              fontSize: 11.5,
              color: "var(--color-muted-darker)",
              lineHeight: 1.45,
            }}
          >
            Syntax tips: separate slides with <code>---</code> · two columns
            with <code>|||</code> · flowcharts with{" "}
            <code>```mermaid</code> · quotes with <code>&gt;</code> · speaker
            notes with <code>Note:</code> · transitions with{" "}
            <code>&lt;!-- transition: magic-move --&gt;</code>
          </div>
        </div>

        <div className="excalideck-modal-footer">
          <button
            type="button"
            className="excalideck-btn"
            onClick={() => setOpen(false)}
          >
            Cancel
          </button>
          <div className="excalideck-action-row">
            <button
              type="button"
              className="excalideck-btn"
              disabled={!parsedPreview.length}
              onClick={() => handleGenerate("append")}
            >
              Append {parsedPreview.length} Slides
            </button>
            <button
              type="button"
              className="excalideck-btn is-primary"
              disabled={!parsedPreview.length}
              onClick={() => handleGenerate("replace")}
            >
              ✦ Generate New Deck ({parsedPreview.length})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
