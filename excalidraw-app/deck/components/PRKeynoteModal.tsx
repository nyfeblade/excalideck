import React, { useState } from "react";

import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

import { useAtom, useAtomValue } from "../../app-jotai";
import {
  SAMPLE_12_FILE_PR,
  fetchGitHubPRData,
  fetchGitHubRepoData,
  generatePRSpatialKeynote,
  parseGitHubTarget,
  parseUnifiedDiff,
  type PRKeynoteInput,
} from "../prKeynoteGenerator";
import {
  deckSceneRevisionAtom,
  deckSettingsAtom,
  prKeynoteModalOpenAtom,
} from "../store";

export const PRKeynoteModal: React.FC<{
  api: ExcalidrawImperativeAPI;
  onStartPresent: (slideIndex?: number, openConsole?: boolean) => void;
}> = ({ api, onStartPresent }) => {
  const [isOpen, setIsOpen] = useAtom(prKeynoteModalOpenAtom);
  const settings = useAtomValue(deckSettingsAtom);
  const [, setSettings] = useAtom(deckSettingsAtom);
  const [, bumpRevision] = useAtom(deckSceneRevisionAtom);

  const [tab, setTab] = useState<"github" | "diff">("github");
  const [repoInput, setRepoInput] = useState("");
  const [githubToken, setGithubToken] = useState("");
  const [diffText, setDiffText] = useState("");
  const [diffTitle, setDiffTitle] = useState("");
  const [autoPresent, setAutoPresent] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) {
    return null;
  }

  const commitKeynote = (input: PRKeynoteInput) => {
    const nextSettings = {
      ...settings,
      title: input.title,
    };
    setSettings(nextSettings);
    const result = generatePRSpatialKeynote(api, input, nextSettings, "replace");
    bumpRevision((n) => n + 1);
    setIsOpen(false);
    setError(null);

    api.setToast({
      message: `Built ${result.slideCount}-slide PR flight (${result.fileCount} files, +${result.additions}/-${result.deletions}, ${result.zoomDivePortals} Zoom-Dive portals, ${result.magicMovePairs} Magic Move links)!`,
      duration: 4200,
    });

    if (autoPresent) {
      window.setTimeout(() => {
        onStartPresent(0, false);
      }, 120);
    }
  };

  const handleGenerate = async () => {
    setError(null);
    if (tab === "diff") {
      if (!diffText.trim()) {
        setError("Paste output from `git diff` or `git diff --stat` first.");
        return;
      }
      try {
        const parsed = parseUnifiedDiff(diffText, {
          title: diffTitle.trim() || undefined,
        });
        if (!parsed.files.length) {
          setError(
            "Could not find any changed files in the pasted diff. Try `git diff main..HEAD` or `git diff --stat`.",
          );
          return;
        }
        commitKeynote(parsed);
      } catch (err: any) {
        setError(err?.message || "Failed to parse diff.");
      }
      return;
    }

    const parsedTarget = parseGitHubTarget(repoInput);
    if (!parsedTarget) {
      setError(
        "Enter a GitHub PR URL (e.g. https://github.com/owner/repo/pull/123), shorthand (owner/repo#123), or repo URL.",
      );
      return;
    }

    setBusy(true);
    try {
      const data =
        parsedTarget.kind === "pr"
          ? await fetchGitHubPRData(
              parsedTarget.owner,
              parsedTarget.repo,
              parsedTarget.pullNumber,
              githubToken || undefined,
            )
          : await fetchGitHubRepoData(
              parsedTarget.owner,
              parsedTarget.repo,
              parsedTarget.branch,
              githubToken || undefined,
            );
      commitKeynote(data);
    } catch (err: any) {
      setError(err?.message || "GitHub fetch failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="excalideck-modal-backdrop"
      onClick={() => !busy && setIsOpen(false)}
    >
      <div className="excalideck-modal" onClick={(e) => e.stopPropagation()}>
        <div className="excalideck-modal-header">
          <div>
            <h3>🚀 Fly Through Any PR — Codebase-to-Spatial-Keynote</h3>
            <p className="sub">
              Turn any GitHub PR, repo, or <code>git diff</code> into an
              animated spatial flight with Zoom-Dive module portals, live
              pen-nib request flows, and Before → After Magic Move.
            </p>
          </div>
          <button
            type="button"
            className="excalideck-btn is-subtle"
            disabled={busy}
            onClick={() => setIsOpen(false)}
          >
            ✕
          </button>
        </div>

        <div className="excalideck-modal-body" style={{ gap: 12 }}>
          <div className="excalideck-action-row">
            <button
              type="button"
              className={`excalideck-btn ${tab === "github" ? "is-active" : ""}`}
              onClick={() => {
                setTab("github");
                setError(null);
              }}
            >
              GitHub PR / Repo URL
            </button>
            <button
              type="button"
              className={`excalideck-btn ${tab === "diff" ? "is-active" : ""}`}
              onClick={() => {
                setTab("diff");
                setError(null);
              }}
            >
              Paste Local <code>git diff</code>
            </button>
            <button
              type="button"
              className="excalideck-btn is-subtle"
              style={{ marginLeft: "auto" }}
              disabled={busy}
              onClick={() => commitKeynote(SAMPLE_12_FILE_PR)}
              title="Instant 12-file PR spatial keynote demo (no network required)"
            >
              ✦ Try 12-File PR Demo
            </button>
          </div>

          {tab === "github" ? (
            <>
              <div className="excalideck-field">
                <label>
                  <span>GitHub PR or Repository URL</span>
                  <span style={{ opacity: 0.65 }}>
                    Supports PR URL, owner/repo#123, or repo URL
                  </span>
                </label>
                <input
                  type="text"
                  placeholder="https://github.com/nyfeblade/excalideck/pull/1  or  owner/repo#42"
                  value={repoInput}
                  onChange={(e) => setRepoInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !busy) {
                      handleGenerate();
                    }
                  }}
                />
              </div>

              <div className="excalideck-field">
                <label>
                  <span>GitHub Personal Access Token (optional)</span>
                  <span style={{ opacity: 0.65 }}>
                    Only needed for private repos or higher rate limits — never
                    stored
                  </span>
                </label>
                <input
                  type="password"
                  placeholder="ghp_... (leave blank for public repos)"
                  value={githubToken}
                  onChange={(e) => setGithubToken(e.target.value)}
                />
              </div>
            </>
          ) : (
            <>
              <div className="excalideck-field">
                <label>
                  <span>PR / Walkthrough Title (optional)</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. feat(sync): zero-copy CRDT edge pipeline"
                  value={diffTitle}
                  onChange={(e) => setDiffTitle(e.target.value)}
                />
              </div>
              <div className="excalideck-field">
                <label>
                  <span>Unified Diff (`git diff main..HEAD` or `git diff --stat`)</span>
                </label>
                <textarea
                  rows={10}
                  style={{ fontFamily: "ui-monospace, monospace", fontSize: 12 }}
                  placeholder={`diff --git a/src/api/sync.ts b/src/api/sync.ts\n@@ -12,4 +12,9 @@ export function pushDelta() {\n-  await fetch('/snapshot');\n+  await ws.send(encodeDelta(patch));`}
                  value={diffText}
                  onChange={(e) => setDiffText(e.target.value)}
                />
              </div>
            </>
          )}

          <label
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              fontSize: 12.5,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <input
              type="checkbox"
              checked={autoPresent}
              onChange={(e) => setAutoPresent(e.target.checked)}
            />
            <span>
              Launch Spatial Presentation Flight immediately (click any module
              box to Zoom-Dive!)
            </span>
          </label>

          {error && (
            <div
              style={{
                padding: "9px 12px",
                borderRadius: 8,
                background: "rgba(224, 49, 49, 0.12)",
                border: "1px solid rgba(224, 49, 49, 0.35)",
                color: "#c92a2a",
                fontSize: 12.5,
                fontWeight: 600,
              }}
            >
              {error}
            </div>
          )}
        </div>

        <div className="excalideck-modal-footer">
          <button
            type="button"
            className="excalideck-btn"
            disabled={busy}
            onClick={() => setIsOpen(false)}
          >
            Cancel
          </button>
          <button
            type="button"
            className="excalideck-btn is-primary"
            disabled={busy}
            onClick={handleGenerate}
          >
            {busy ? "Fetching PR Diff…" : "🚀 Build Spatial PR Keynote"}
          </button>
        </div>
      </div>
    </div>
  );
};
