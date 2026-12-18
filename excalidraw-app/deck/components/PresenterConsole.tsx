import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  DECK_SYNC_CHANNEL_NAME,
  getOrCreateDeckSessionId,
} from "../store";

import type {
  PresenterSlideSnapshot,
  PresenterSyncMessage,
  StageTool,
} from "../types";

import "../deck.scss";

const formatClock = (totalSec: number) => {
  const neg = totalSec < 0;
  const abs = Math.abs(Math.floor(totalSec));
  const mins = Math.floor(abs / 60);
  const secs = abs % 60;
  return `${neg ? "-" : ""}${String(mins).padStart(2, "0")}:${String(
    secs,
  ).padStart(2, "0")}`;
};

const renderMarkdownNotes = (raw: string): React.ReactNode => {
  if (!raw.trim()) {
    return (
      <p style={{ opacity: 0.45, fontStyle: "italic", margin: 0 }}>
        No speaker notes for this slide yet. Click Edit to add cues or talking
        points.
      </p>
    );
  }
  const lines = raw.replace(/\r\n/g, "\n").split("\n");
  return lines.map((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed) {
      return <div key={idx} style={{ height: 8 }} />;
    }
    const formatInline = (text: string) => {
      const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
      return parts.map((part, pIdx) => {
        if (part.startsWith("**") && part.endsWith("**")) {
          return (
            <strong key={pIdx} style={{ color: "#ffffff" }}>
              {part.slice(2, -2)}
            </strong>
          );
        }
        if (part.startsWith("`") && part.endsWith("`")) {
          return (
            <code
              key={pIdx}
              style={{
                background: "rgba(168,165,255,0.18)",
                color: "#c8c5ff",
                padding: "1px 5px",
                borderRadius: 4,
                fontSize: "0.9em",
              }}
            >
              {part.slice(1, -1)}
            </code>
          );
        }
        return <React.Fragment key={pIdx}>{part}</React.Fragment>;
      });
    };

    if (trimmed.startsWith("# ")) {
      return (
        <h3
          key={idx}
          style={{
            margin: "0 0 8px",
            color: "#a8a5ff",
            fontSize: "1.15em",
            fontWeight: 700,
          }}
        >
          {formatInline(trimmed.slice(2))}
        </h3>
      );
    }
    if (trimmed.startsWith("## ")) {
      return (
        <h4
          key={idx}
          style={{
            margin: "8px 0 6px",
            color: "#d0ccff",
            fontSize: "1.05em",
            fontWeight: 700,
          }}
        >
          {formatInline(trimmed.slice(3))}
        </h4>
      );
    }
    if (/^[-*+]\s+/.test(trimmed)) {
      return (
        <div
          key={idx}
          style={{ display: "flex", gap: 8, marginBottom: 6, lineHeight: 1.45 }}
        >
          <span style={{ color: "#a8a5ff", fontWeight: 700 }}>•</span>
          <span>{formatInline(trimmed.replace(/^[-*+]\s+/, ""))}</span>
        </div>
      );
    }
    return (
      <p key={idx} style={{ margin: "0 0 8px", lineHeight: 1.5 }}>
        {formatInline(trimmed)}
      </p>
    );
  });
};

export const PresenterConsole: React.FC = () => {
  const sessionId = useMemo(() => getOrCreateDeckSessionId(), []);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const monitorImgRef = useRef<HTMLImageElement | null>(null);

  const [deckTitle, setDeckTitle] = useState("Excalideck Presenter Console");
  const [slides, setSlides] = useState<PresenterSlideSnapshot[]>([]);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [currentStep, setCurrentStep] = useState(0);
  const [stageTool, setStageTool] = useState<StageTool>("pointer");
  const [connected, setConnected] = useState(false);

  // Speaker Notes UI
  const [notesFontSize, setNotesFontSize] = useState(18);
  const [editingNotes, setEditingNotes] = useState(false);
  const [draftNotes, setDraftNotes] = useState("");

  // Remote pointer pad mode
  const [remotePadMode, setRemotePadMode] = useState<
    "off" | "laser" | "spotlight"
  >("laser");

  // Stopwatch & Pacer Timer
  const [elapsedSec, setElapsedSec] = useState(0);
  const [timerRunning, setTimerRunning] = useState(true);
  const [budgetMin, setBudgetMin] = useState(10);
  const [wallTime, setWallTime] = useState(() =>
    new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
  );

  const send = useCallback((msg: PresenterSyncMessage) => {
    channelRef.current?.postMessage(msg);
  }, []);

  // Connect live BroadcastChannel to main Excalideck stage (zero localStorage bloat!)
  useEffect(() => {
    const ch = new BroadcastChannel(DECK_SYNC_CHANNEL_NAME);
    channelRef.current = ch;
    let receivedSync = false;

    ch.onmessage = (event: MessageEvent<PresenterSyncMessage>) => {
      const msg = event.data;
      if (!msg || typeof msg !== "object") {
        return;
      }
      if (msg.type === "DECK_SYNC") {
        receivedSync = true;
        setDeckTitle(msg.deckTitle);
        setSlides(msg.slides);
        setCurrentSlideIndex(msg.currentSlideIndex);
        setCurrentStep(msg.currentStep);
        setStageTool(msg.stageTool);
        setConnected(true);
      }
    };

    const requestSync = () => {
      ch.postMessage({
        type: "REQUEST_SYNC",
        sessionId,
      } satisfies PresenterSyncMessage);
    };
    requestSync();

    // Retry briefly only until initial sync arrives (handles popup opening before main listener settles)
    const retryId = window.setInterval(() => {
      if (receivedSync) {
        window.clearInterval(retryId);
        return;
      }
      requestSync();
    }, 900);

    const notifyDisconnect = () => {
      try {
        ch.postMessage({
          type: "PRESENTER_DISCONNECT",
          sessionId,
        } satisfies PresenterSyncMessage);
      } catch {
        // ignore if channel already closed
      }
    };
    window.addEventListener("beforeunload", notifyDisconnect);

    return () => {
      window.clearInterval(retryId);
      window.removeEventListener("beforeunload", notifyDisconnect);
      notifyDisconnect();
      ch.close();
      channelRef.current = null;
    };
  }, [sessionId]);

  // Timer & clock loop
  useEffect(() => {
    const id = window.setInterval(() => {
      if (timerRunning) {
        setElapsedSec((s) => s + 1);
      }
      setWallTime(
        new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      );
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const currentSlide = slides[currentSlideIndex] ?? null;
  const nextSlide = slides[currentSlideIndex + 1] ?? null;

  useEffect(() => {
    if (currentSlide && !editingNotes) {
      setDraftNotes(currentSlide.notes || "");
    }
  }, [currentSlide?.id, currentSlide?.notes, editingNotes]);

  // Keyboard shortcuts right from the Presenter Console window!
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLInputElement
      ) {
        return;
      }
      if (
        e.key === "ArrowRight" ||
        e.key === " " ||
        e.key === "Enter" ||
        e.key === "PageDown"
      ) {
        e.preventDefault();
        send({ type: "CMD_NEXT", sessionId });
      } else if (
        e.key === "ArrowLeft" ||
        e.key === "Backspace" ||
        e.key === "PageUp"
      ) {
        e.preventDefault();
        send({ type: "CMD_PREV", sessionId });
      } else if (e.key.toLowerCase() === "b") {
        e.preventDefault();
        send({
          type: "CMD_SET_TOOL",
          sessionId,
          tool: stageTool === "blackout" ? "pointer" : "blackout",
        });
      } else if (e.key.toLowerCase() === "w") {
        e.preventDefault();
        send({
          type: "CMD_SET_TOOL",
          sessionId,
          tool: stageTool === "whiteout" ? "pointer" : "whiteout",
        });
      } else if (e.key.toLowerCase() === "g") {
        e.preventDefault();
        send({ type: "CMD_TOGGLE_OVERVIEW", sessionId });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [send, sessionId, stageTool]);

  const handleMonitorMove = (e: React.PointerEvent<HTMLImageElement>) => {
    if (remotePadMode === "off" || !monitorImgRef.current) {
      return;
    }
    const rect = monitorImgRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) {
      return;
    }
    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    send({
      type: "REMOTE_POINTER",
      sessionId,
      nx,
      ny,
      active: true,
      tool: remotePadMode,
    });
  };

  const handleMonitorLeave = () => {
    if (remotePadMode === "off") {
      return;
    }
    send({
      type: "REMOTE_POINTER",
      sessionId,
      nx: 0,
      ny: 0,
      active: false,
      tool: remotePadMode,
    });
  };

  const remainingSec = budgetMin * 60 - elapsedSec;
  const isOvertime = remainingSec < 0;
  const isWarning = !isOvertime && remainingSec <= 120;

  return (
    <div className="excalideck-presenter-page">
      {/* Top Telemetry Bar */}
      <div className="excalideck-presenter-topbar">
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span
            style={{
              fontWeight: 800,
              fontSize: 15,
              letterSpacing: "-0.01em",
              color: "#a8a5ff",
            }}
          >
            ✦ Excalideck Console
          </span>
          <span style={{ opacity: 0.7, fontSize: 13 }}>{deckTitle}</span>
          <span
            style={{
              fontSize: 11.5,
              padding: "2px 8px",
              borderRadius: 99,
              background: connected
                ? "rgba(81, 207, 102, 0.16)"
                : "rgba(255, 212, 59, 0.16)",
              color: connected ? "#69db7c" : "#ffd43b",
              fontWeight: 600,
            }}
          >
            {connected ? "● Synced Live" : "◌ Waiting for Stage..."}
          </span>
        </div>

        {/* Live Stopwatch + Countdown Pacer */}
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "4px 12px",
              borderRadius: 8,
              background: "#12131b",
              border: "1px solid rgba(255,255,255,0.09)",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            <div>
              <div style={{ fontSize: 9.5, opacity: 0.55, textTransform: "uppercase" }}>
                Elapsed
              </div>
              <div style={{ fontSize: 18, fontWeight: 800 }}>
                {formatClock(elapsedSec)}
              </div>
            </div>
            <div style={{ width: 1, height: 24, background: "rgba(255,255,255,0.12)" }} />
            <div>
              <div style={{ fontSize: 9.5, opacity: 0.55, textTransform: "uppercase" }}>
                Remaining ({budgetMin}m)
              </div>
              <div
                style={{
                  fontSize: 18,
                  fontWeight: 800,
                  color: isOvertime
                    ? "#ff6b6b"
                    : isWarning
                    ? "#ffd43b"
                    : "#69db7c",
                }}
              >
                {formatClock(remainingSec)}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setTimerRunning((r) => !r)}
              style={{
                border: "none",
                borderRadius: 6,
                padding: "5px 9px",
                background: "#2a2b3d",
                color: "#fff",
                cursor: "pointer",
                fontWeight: 600,
                fontSize: 12,
              }}
            >
              {timerRunning ? "Pause" : "Resume"}
            </button>
            <button
              type="button"
              onClick={() => setElapsedSec(0)}
              style={{
                border: "none",
                borderRadius: 6,
                padding: "5px 8px",
                background: "#2a2b3d",
                color: "#cfd0e6",
                cursor: "pointer",
                fontSize: 12,
              }}
            >
              Reset
            </button>
            <select
              value={budgetMin}
              onChange={(e) => setBudgetMin(Number(e.target.value))}
              style={{
                background: "#232433",
                color: "#e2e3f0",
                border: "1px solid rgba(255,255,255,0.12)",
                borderRadius: 5,
                padding: "4px 6px",
                fontSize: 12,
              }}
            >
              {[5, 10, 15, 20, 30, 45, 60].map((m) => (
                <option key={m} value={m}>
                  {m}m
                </option>
              ))}
            </select>
          </div>
          <span
            style={{
              fontSize: 14,
              fontWeight: 700,
              opacity: 0.75,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {wallTime}
          </span>
        </div>
      </div>

      {/* Main Split Studio */}
      <div className="excalideck-presenter-grid">
        {/* Left: Live Audience Monitor + Remote Laser/Spotlight Pad + Stage Controls */}
        <div className="excalideck-presenter-panel">
          <div className="excalideck-presenter-panel-head">
            <span>
              Live on Audience Screen — Slide {currentSlideIndex + 1} /{" "}
              {slides.length || 1}
              {currentSlide && currentSlide.maxStep > 0
                ? ` · Step ${currentStep}/${currentSlide.maxStep}`
                : ""}
            </span>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ fontSize: 10.5, opacity: 0.7 }}>
                Hover Pad → Audience:
              </span>
              {(["laser", "spotlight", "off"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setRemotePadMode(m)}
                  style={{
                    border: "none",
                    borderRadius: 5,
                    padding: "2px 8px",
                    fontSize: 11,
                    fontWeight: 700,
                    cursor: "pointer",
                    background:
                      remotePadMode === m ? "#6965db" : "rgba(255,255,255,0.08)",
                    color: "#ffffff",
                  }}
                >
                  {m === "laser"
                    ? "● Laser"
                    : m === "spotlight"
                    ? "◉ Spot"
                    : "Off"}
                </button>
              ))}
            </div>
          </div>

          <div className="excalideck-presenter-monitor">
            {currentSlide?.thumbnailDataUrl ? (
              <img
                ref={monitorImgRef}
                src={currentSlide.thumbnailDataUrl}
                alt={currentSlide.title}
                onPointerMove={handleMonitorMove}
                onPointerLeave={handleMonitorLeave}
                style={{
                  cursor: remotePadMode !== "off" ? "crosshair" : "default",
                }}
              />
            ) : (
              <div style={{ opacity: 0.5, textAlign: "center" }}>
                <div style={{ fontSize: 24, marginBottom: 8 }}>◫</div>
                <div>Waiting for live slide stream from main Excalideck tab...</div>
              </div>
            )}
          </div>

          {/* Big Tactile Stage Control Bar */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
              padding: "10px 14px",
              borderTop: "1px solid rgba(255,255,255,0.08)",
              background: "#181922",
              flexWrap: "wrap",
            }}
          >
            <div style={{ display: "flex", gap: 8 }}>
              <button
                type="button"
                onClick={() => send({ type: "CMD_PREV", sessionId })}
                style={{
                  border: "1px solid rgba(255,255,255,0.14)",
                  borderRadius: 8,
                  padding: "9px 18px",
                  background: "#262738",
                  color: "#fff",
                  fontWeight: 700,
                  fontSize: 13.5,
                  cursor: "pointer",
                }}
              >
                ◀ Prev
              </button>
              <button
                type="button"
                onClick={() => send({ type: "CMD_NEXT", sessionId })}
                style={{
                  border: "none",
                  borderRadius: 8,
                  padding: "9px 24px",
                  background: "#6965db",
                  color: "#fff",
                  fontWeight: 700,
                  fontSize: 13.5,
                  cursor: "pointer",
                }}
              >
                Next ▶
              </button>
            </div>

            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={() => send({ type: "CMD_TOGGLE_OVERVIEW", sessionId })}
                style={{
                  border: "none",
                  borderRadius: 7,
                  padding: "7px 11px",
                  background: "#262738",
                  color: "#e2e3f0",
                  fontWeight: 600,
                  fontSize: 12,
                  cursor: "pointer",
                }}
              >
                ◎ Map
              </button>
              <button
                type="button"
                onClick={() =>
                  send({
                    type: "CMD_SET_TOOL",
                    sessionId,
                    tool: stageTool === "blackout" ? "pointer" : "blackout",
                  })
                }
                style={{
                  border: "none",
                  borderRadius: 7,
                  padding: "7px 11px",
                  background: stageTool === "blackout" ? "#e03131" : "#262738",
                  color: "#fff",
                  fontWeight: 600,
                  fontSize: 12,
                  cursor: "pointer",
                }}
              >
                ■ Blackout
              </button>
              <button
                type="button"
                onClick={() =>
                  send({
                    type: "CMD_SET_TOOL",
                    sessionId,
                    tool: stageTool === "whiteout" ? "pointer" : "whiteout",
                  })
                }
                style={{
                  border: "none",
                  borderRadius: 7,
                  padding: "7px 11px",
                  background: stageTool === "whiteout" ? "#e9ecef" : "#262738",
                  color: stageTool === "whiteout" ? "#111" : "#fff",
                  fontWeight: 600,
                  fontSize: 12,
                  cursor: "pointer",
                }}
              >
                □ Whiteout
              </button>
              <button
                type="button"
                onClick={() => send({ type: "CMD_CONFETTI", sessionId })}
                style={{
                  border: "none",
                  borderRadius: 7,
                  padding: "7px 11px",
                  background: "#262738",
                  color: "#fff",
                  fontWeight: 600,
                  fontSize: 12,
                  cursor: "pointer",
                }}
              >
                🎉 Confetti
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Next Up Preview + Markdown Speaker Notes */}
        <div
          style={{
            display: "grid",
            gridTemplateRows: "0.78fr 1.22fr",
            gap: 14,
            minHeight: 0,
          }}
        >
          {/* Next Slide / Next Build Preview */}
          <div className="excalideck-presenter-panel">
            <div className="excalideck-presenter-panel-head">
              <span>
                {currentSlide && currentStep < currentSlide.maxStep
                  ? `Next Click → Reveal Step ${currentStep + 1} of ${currentSlide.maxStep}`
                  : nextSlide
                  ? `Up Next — Slide ${nextSlide.index + 1}: ${nextSlide.title}`
                  : "End of Presentation"}
              </span>
              {nextSlide?.transition === "magic-move" && (
                <span style={{ color: "#ffd43b" }}>✦ Magic Move</span>
              )}
            </div>
            <div className="excalideck-presenter-monitor">
              {nextSlide?.thumbnailDataUrl ? (
                <img src={nextSlide.thumbnailDataUrl} alt={nextSlide.title} />
              ) : (
                <div style={{ opacity: 0.45, fontSize: 13 }}>
                  {nextSlide ? nextSlide.title : "Final slide reached 🎉"}
                </div>
              )}
            </div>
          </div>

          {/* Live Markdown Speaker Notes */}
          <div className="excalideck-presenter-panel">
            <div className="excalideck-presenter-panel-head">
              <span>Speaker Notes</span>
              <div style={{ display: "flex", gap: 6 }}>
                <button
                  type="button"
                  onClick={() => setNotesFontSize((s) => Math.max(13, s - 2))}
                  style={{
                    border: "none",
                    borderRadius: 5,
                    padding: "2px 7px",
                    background: "rgba(255,255,255,0.08)",
                    color: "#fff",
                    cursor: "pointer",
                    fontSize: 11,
                  }}
                >
                  A-
                </button>
                <button
                  type="button"
                  onClick={() => setNotesFontSize((s) => Math.min(30, s + 2))}
                  style={{
                    border: "none",
                    borderRadius: 5,
                    padding: "2px 7px",
                    background: "rgba(255,255,255,0.08)",
                    color: "#fff",
                    cursor: "pointer",
                    fontSize: 11,
                  }}
                >
                  A+
                </button>
                {currentSlide && (
                  <button
                    type="button"
                    onClick={() => {
                      if (editingNotes) {
                        send({
                          type: "CMD_UPDATE_NOTES",
                          sessionId,
                          slideId: currentSlide.id,
                          notes: draftNotes,
                        });
                        setEditingNotes(false);
                      } else {
                        setDraftNotes(currentSlide.notes || "");
                        setEditingNotes(true);
                      }
                    }}
                    style={{
                      border: "none",
                      borderRadius: 5,
                      padding: "2px 8px",
                      background: editingNotes
                        ? "#51cf66"
                        : "rgba(255,255,255,0.08)",
                      color: editingNotes ? "#111" : "#fff",
                      fontWeight: 700,
                      cursor: "pointer",
                      fontSize: 11,
                    }}
                  >
                    {editingNotes ? "Save" : "Edit"}
                  </button>
                )}
              </div>
            </div>

            <div
              style={{
                flex: 1,
                overflowY: "auto",
                padding: "14px 16px",
                fontSize: notesFontSize,
                color: "#e6e7f2",
              }}
            >
              {editingNotes ? (
                <textarea
                  value={draftNotes}
                  onChange={(e) => setDraftNotes(e.target.value)}
                  style={{
                    width: "100%",
                    height: "100%",
                    minHeight: 160,
                    boxSizing: "border-box",
                    background: "#12131b",
                    color: "#f1f2f8",
                    border: "1px solid #6965db",
                    borderRadius: 8,
                    padding: 10,
                    fontFamily: "inherit",
                    fontSize: 15,
                    lineHeight: 1.5,
                    resize: "none",
                    outline: "none",
                  }}
                />
              ) : (
                renderMarkdownNotes(currentSlide?.notes || "")
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Quick-Jump Filmstrip */}
      {slides.length > 0 && (
        <div className="excalideck-presenter-filmstrip">
          {slides.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              className={`excalideck-presenter-thumb ${
                idx === currentSlideIndex ? "is-active" : ""
              }`}
              onClick={() =>
                send({ type: "CMD_GOTO", sessionId, slideIndex: idx })
              }
            >
              {s.thumbnailDataUrl ? (
                <img src={s.thumbnailDataUrl} alt={s.title} />
              ) : (
                <div
                  style={{
                    width: "100%",
                    aspectRatio: "16 / 9",
                    background: "#14141d",
                    borderRadius: 4,
                  }}
                />
              )}
              <div className="label">
                {idx + 1}. {s.title}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
