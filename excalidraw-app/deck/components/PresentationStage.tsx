import React, { useCallback, useEffect, useRef, useState } from "react";
import { useExcalidrawStateValue } from "@excalidraw/excalidraw";

import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

import { useAtom, useAtomValue } from "../../app-jotai";
import {
  confettiBurstAtom,
  currentBuildStepAtom,
  currentSlideIndexAtom,
  inkColorAtom,
  laserColorAtom,
  presentationModeAtom,
  remotePointerAtom,
  stageToolAtom,
  zoomDiveStackAtom,
} from "../store";

import type { EmbedPlayerConfig } from "../embedPlayer";
import {
  getElementDeckData,
  type ResolvedSlide,
  type StageTool,
} from "../types";

interface TrailPoint {
  x: number;
  y: number;
  t: number;
}

interface InkStroke {
  color: string;
  points: { x: number; y: number }[];
}

interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rot: number;
  vrot: number;
  life: number;
}

const INK_PALETTE = ["#ff4d6d", "#6965db", "#00b4d8", "#f59f00", "#2f9e44"];
const LASER_PALETTE = ["#ff3b5c", "#7c74ff", "#22d3ee", "#f59f00"];

export const PresentationStage: React.FC<{
  api: ExcalidrawImperativeAPI;
  slides: ResolvedSlide[];
  embedConfig?: EmbedPlayerConfig;
  onNext: () => void;
  onPrev: () => void;
  onGoToSlide: (index: number) => void;
  onZoomDive?: (targetSlideId: string) => void;
  onZoomOut?: () => void;
  onToggleOverview: () => void;
  onOpenPresenterConsole: () => void;
  onExit: () => void;
}> = ({
  slides,
  embedConfig,
  onNext,
  onPrev,
  onGoToSlide,
  onZoomDive,
  onZoomOut,
  onToggleOverview,
  onOpenPresenterConsole,
  onExit,
}) => {
  const isEmbed = Boolean(embedConfig?.embed);
  const showControls = embedConfig ? embedConfig.showControls : true;
  const showProgress = embedConfig ? embedConfig.showProgress : true;
  const zoomDiveStack = useAtomValue(zoomDiveStackAtom);
  const mode = useAtomValue(presentationModeAtom);
  const currentSlideIndex = useAtomValue(currentSlideIndexAtom);
  const currentStep = useAtomValue(currentBuildStepAtom);
  const [stageTool, setStageTool] = useAtom(stageToolAtom);
  const [inkColor, setInkColor] = useAtom(inkColorAtom);
  const [laserColor, setLaserColor] = useAtom(laserColorAtom);
  const remotePointer = useAtomValue(remotePointerAtom);
  const confettiTick = useAtomValue(confettiBurstAtom);

  const [hudVisible, setHudVisible] = useState(true);
  const [spotlightRadius, setSpotlightRadius] = useState(145);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const stageCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const trailRef = useRef<TrailPoint[]>([]);
  const pointerPosRef = useRef<{ x: number; y: number; inside: boolean }>({
    x: -999,
    y: -999,
    inside: false,
  });
  const inkStrokesRef = useRef<InkStroke[]>([]);
  const drawingInkRef = useRef(false);
  const confettiRef = useRef<ConfettiParticle[]>([]);
  const hudTimerRef = useRef<number | null>(null);

  const viewport = useExcalidrawStateValue((state) => ({
    scrollX: state.scrollX,
    scrollY: state.scrollY,
    zoom: state.zoom.value,
    offsetLeft: state.offsetLeft,
    offsetTop: state.offsetTop,
  }));

  const currentSlide = slides[currentSlideIndex] ?? null;

  // Clear temporary ink on slide change
  useEffect(() => {
    inkStrokesRef.current = [];
  }, [currentSlideIndex]);

  // Spawn confetti burst when triggered from stage or Presenter Console
  const spawnConfetti = useCallback(() => {
    const colors = [
      "#6965db",
      "#ff4d6d",
      "#ffd43b",
      "#22d3ee",
      "#51cf66",
      "#ff922b",
    ];
    const w = window.innerWidth;
    const h = window.innerHeight;
    const burst: ConfettiParticle[] = [];
    for (let i = 0; i < 110; i++) {
      const fromLeft = i % 2 === 0;
      burst.push({
        x: fromLeft ? w * 0.15 : w * 0.85,
        y: h * 0.85,
        vx: (fromLeft ? 1 : -1) * (3 + Math.random() * 9) + (Math.random() - 0.5) * 6,
        vy: -(11 + Math.random() * 12),
        size: 5 + Math.random() * 7,
        color: colors[i % colors.length],
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.25,
        life: 1,
      });
    }
    confettiRef.current.push(...burst);
  }, []);

  useEffect(() => {
    if (confettiTick > 0 && mode === "present") {
      spawnConfetti();
    }
  }, [confettiTick, mode, spawnConfetti]);

  // Track fullscreen status
  useEffect(() => {
    const onFsChange = () =>
      setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  // Auto-hide HUD after pointer idle
  const pokeHud = useCallback(() => {
    setHudVisible(true);
    if (hudTimerRef.current !== null) {
      window.clearTimeout(hudTimerRef.current);
    }
    hudTimerRef.current = window.setTimeout(() => {
      setHudVisible(false);
    }, 2800);
  }, []);

  useEffect(() => {
    if (mode === "edit") {
      return;
    }
    pokeHud();
    const onMove = () => pokeHud();
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => {
      window.removeEventListener("mousemove", onMove);
      if (hudTimerRef.current !== null) {
        window.clearTimeout(hudTimerRef.current);
      }
    };
  }, [mode, pokeHud]);

  // Keyboard shortcuts during Presentation & Overview modes
  useEffect(() => {
    if (mode === "edit") {
      return;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        if (stageTool === "blackout" || stageTool === "whiteout") {
          setStageTool("pointer");
          return;
        }
        if (mode === "overview") {
          onToggleOverview();
          return;
        }
        onExit();
        return;
      }

      if (
        e.key === "ArrowRight" ||
        e.key === "ArrowDown" ||
        e.key === " " ||
        e.key === "Enter" ||
        e.key === "PageDown"
      ) {
        e.preventDefault();
        e.stopPropagation();
        if (mode === "overview") {
          onToggleOverview();
          return;
        }
        if (stageTool === "blackout" || stageTool === "whiteout") {
          setStageTool("pointer");
        }
        onNext();
        return;
      }

      if (
        e.key === "ArrowLeft" ||
        e.key === "ArrowUp" ||
        e.key === "Backspace" ||
        e.key === "PageUp"
      ) {
        e.preventDefault();
        e.stopPropagation();
        if (mode === "overview") {
          onToggleOverview();
          return;
        }
        onPrev();
        return;
      }

      if (e.key === "Home") {
        e.preventDefault();
        e.stopPropagation();
        onGoToSlide(0);
        return;
      }
      if (e.key === "End" && slides.length > 0) {
        e.preventDefault();
        e.stopPropagation();
        onGoToSlide(slides.length - 1);
        return;
      }

      const lower = e.key.toLowerCase();
      if (lower === "g" || e.key === "Tab") {
        e.preventDefault();
        e.stopPropagation();
        onToggleOverview();
      } else if (lower === "l") {
        e.preventDefault();
        e.stopPropagation();
        setStageTool((t) => (t === "laser" ? "pointer" : "laser"));
      } else if (lower === "s") {
        e.preventDefault();
        e.stopPropagation();
        setStageTool((t) => (t === "spotlight" ? "pointer" : "spotlight"));
      } else if (lower === "d") {
        e.preventDefault();
        e.stopPropagation();
        setStageTool((t) => (t === "ink" ? "pointer" : "ink"));
      } else if (lower === "c") {
        e.preventDefault();
        e.stopPropagation();
        inkStrokesRef.current = [];
      } else if (lower === "b") {
        e.preventDefault();
        e.stopPropagation();
        setStageTool((t) => (t === "blackout" ? "pointer" : "blackout"));
      } else if (lower === "w") {
        e.preventDefault();
        e.stopPropagation();
        setStageTool((t) => (t === "whiteout" ? "pointer" : "whiteout"));
      } else if (lower === "u" && zoomDiveStack.length > 0 && onZoomOut) {
        e.preventDefault();
        e.stopPropagation();
        onZoomOut();
      } else if (lower === "p" && !isEmbed) {
        e.preventDefault();
        e.stopPropagation();
        onOpenPresenterConsole();
      } else if (lower === "f") {
        e.preventDefault();
        e.stopPropagation();
        toggleFullscreen();
      } else if (e.key === "*") {
        e.preventDefault();
        spawnConfetti();
      }
    };

    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [
    mode,
    stageTool,
    slides.length,
    onNext,
    onPrev,
    onGoToSlide,
    onToggleOverview,
    onOpenPresenterConsole,
    onExit,
    onZoomOut,
    zoomDiveStack.length,
    isEmbed,
    setStageTool,
    toggleFullscreen,
    spawnConfetti,
  ]);

  // Map remote pointer normalized slide coordinates -> live screen coordinates
  const getRemoteScreenPoint = useCallback(() => {
    if (!remotePointer?.active || !currentSlide || !viewport) {
      return null;
    }
    const f = currentSlide.frame;
    const sx = f.x + remotePointer.nx * f.width;
    const sy = f.y + remotePointer.ny * f.height;
    return {
      x: (sx + viewport.scrollX) * viewport.zoom + viewport.offsetLeft,
      y: (sy + viewport.scrollY) * viewport.zoom + viewport.offsetTop,
      tool: remotePointer.tool,
    };
  }, [remotePointer, currentSlide, viewport]);

  // Record remote laser trail points
  useEffect(() => {
    const pt = getRemoteScreenPoint();
    if (pt && pt.tool === "laser") {
      trailRef.current.push({ x: pt.x, y: pt.y, t: performance.now() });
    }
  }, [getRemoteScreenPoint]);

  // 60fps Live Stage Canvas Render Loop (Laser Comet, Spotlight, Live Ink, Confetti)
  useEffect(() => {
    if (mode !== "present") {
      return;
    }

    let rafId = 0;
    const render = (now: number) => {
      const canvas = stageCanvasRef.current;
      if (canvas) {
        const dpr = window.devicePixelRatio || 1;
        const w = window.innerWidth;
        const h = window.innerHeight;
        if (
          canvas.width !== Math.round(w * dpr) ||
          canvas.height !== Math.round(h * dpr)
        ) {
          canvas.width = Math.round(w * dpr);
          canvas.height = Math.round(h * dpr);
        }
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, w, h);

          // 1. Live Audience Ink Strokes
          for (const stroke of inkStrokesRef.current) {
            if (stroke.points.length < 2) {
              continue;
            }
            ctx.save();
            ctx.strokeStyle = stroke.color;
            ctx.lineWidth = 4.5;
            ctx.lineCap = "round";
            ctx.lineJoin = "round";
            ctx.shadowColor = stroke.color;
            ctx.shadowBlur = 4;
            ctx.beginPath();
            ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
            for (let i = 1; i < stroke.points.length; i++) {
              const prev = stroke.points[i - 1];
              const curr = stroke.points[i];
              const mx = (prev.x + curr.x) / 2;
              const my = (prev.y + curr.y) / 2;
              ctx.quadraticCurveTo(prev.x, prev.y, mx, my);
            }
            const last = stroke.points[stroke.points.length - 1];
            ctx.lineTo(last.x, last.y);
            ctx.stroke();
            ctx.restore();
          }

          // 2. Spotlight Scrim (local or remote from Presenter Console)
          const remotePt = getRemoteScreenPoint();
          const spotPt =
            remotePt?.tool === "spotlight"
              ? { x: remotePt.x, y: remotePt.y }
              : stageTool === "spotlight" && pointerPosRef.current.inside
              ? { x: pointerPosRef.current.x, y: pointerPosRef.current.y }
              : null;

          if (spotPt) {
            ctx.save();
            const grad = ctx.createRadialGradient(
              spotPt.x,
              spotPt.y,
              spotlightRadius * 0.65,
              spotPt.x,
              spotPt.y,
              spotlightRadius * 1.35,
            );
            grad.addColorStop(0, "rgba(8, 8, 14, 0)");
            grad.addColorStop(0.65, "rgba(8, 8, 14, 0.35)");
            grad.addColorStop(1, "rgba(8, 8, 14, 0.76)");
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, w, h);

            ctx.strokeStyle = "rgba(168, 165, 255, 0.55)";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(spotPt.x, spotPt.y, spotlightRadius * 0.92, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          // 3. Laser Comet Trail (local or remote)
          const TTL = 480;
          trailRef.current = trailRef.current.filter((p) => now - p.t < TTL);
          const pts = trailRef.current;
          if (pts.length > 1) {
            for (let i = 1; i < pts.length; i++) {
              const a = pts[i - 1];
              const b = pts[i];
              const age = 1 - (now - b.t) / TTL;
              if (age <= 0) {
                continue;
              }
              ctx.save();
              ctx.strokeStyle = laserColor;
              ctx.globalAlpha = age * 0.85;
              ctx.lineWidth = Math.max(1.5, age * 7);
              ctx.lineCap = "round";
              ctx.shadowColor = laserColor;
              ctx.shadowBlur = 14;
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.stroke();
              ctx.restore();
            }
          }

          const laserDot =
            remotePt?.tool === "laser"
              ? { x: remotePt.x, y: remotePt.y }
              : stageTool === "laser" && pointerPosRef.current.inside
              ? { x: pointerPosRef.current.x, y: pointerPosRef.current.y }
              : null;

          if (laserDot) {
            ctx.save();
            ctx.shadowColor = laserColor;
            ctx.shadowBlur = 22;
            ctx.fillStyle = laserColor;
            ctx.beginPath();
            ctx.arc(laserDot.x, laserDot.y, 7.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.arc(laserDot.x, laserDot.y, 3.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // 4. Confetti particles
          if (confettiRef.current.length > 0) {
            const alive: ConfettiParticle[] = [];
            for (const p of confettiRef.current) {
              p.x += p.vx;
              p.y += p.vy;
              p.vy += 0.36;
              p.vx *= 0.99;
              p.rot += p.vrot;
              p.life -= 0.009;
              if (p.life > 0 && p.y < h + 40) {
                alive.push(p);
                ctx.save();
                ctx.globalAlpha = Math.min(1, p.life * 1.4);
                ctx.translate(p.x, p.y);
                ctx.rotate(p.rot);
                ctx.fillStyle = p.color;
                ctx.fillRect(-p.size / 2, -p.size * 0.35, p.size, p.size * 0.7);
                ctx.restore();
              }
            }
            confettiRef.current = alive;
          }
        }
      }
      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, [mode, stageTool, laserColor, spotlightRadius, getRemoteScreenPoint]);

  if (mode === "edit") {
    return null;
  }

  const interactiveStage =
    mode === "present" &&
    (stageTool === "pointer" ||
      stageTool === "laser" ||
      stageTool === "spotlight" ||
      stageTool === "ink");

  const handleStagePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0) {
      return;
    }
    if (stageTool === "ink") {
      drawingInkRef.current = true;
      inkStrokesRef.current.push({
        color: inkColor,
        points: [{ x: e.clientX, y: e.clientY }],
      });
      return;
    }
    if (stageTool === "pointer") {
      // Left-click advances slide/step like Keynote!
      onNext();
    }
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    pointerPosRef.current = { x: e.clientX, y: e.clientY, inside: true };
    if (stageTool === "laser") {
      trailRef.current.push({
        x: e.clientX,
        y: e.clientY,
        t: performance.now(),
      });
    } else if (stageTool === "ink" && drawingInkRef.current) {
      const current = inkStrokesRef.current[inkStrokesRef.current.length - 1];
      if (current) {
        current.points.push({ x: e.clientX, y: e.clientY });
      }
    }
  };

  const handleStagePointerUp = () => {
    drawingInkRef.current = false;
  };

  const handleStageWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (stageTool === "spotlight") {
      setSpotlightRadius((r) =>
        Math.max(60, Math.min(340, r - Math.sign(e.deltaY) * 18)),
      );
    }
  };

  const totalSlides = Math.max(1, slides.length);
  const progressPct = ((currentSlideIndex + 1) / totalSlides) * 100;

  // Discover interactive Nested Zoom-Dive portal boxes on the current slide!
  const zoomPortals =
    mode === "present" &&
    stageTool === "pointer" &&
    currentSlide &&
    viewport &&
    onZoomDive
      ? currentSlide.elements
          .map((el) => {
            if (el.type === "text" && el.containerId) {
              return null;
            }
            const meta = getElementDeckData(el);
            if (!meta.zoomTargetSlideId) {
              return null;
            }
            if ((meta.step ?? 0) > currentStep) {
              return null;
            }
            const targetSlide = slides.find(
              (s) => s.id === meta.zoomTargetSlideId,
            );
            if (!targetSlide || targetSlide.id === currentSlide.id) {
              return null;
            }
            const left =
              (el.x + viewport.scrollX) * viewport.zoom + viewport.offsetLeft;
            const top =
              (el.y + viewport.scrollY) * viewport.zoom + viewport.offsetTop;
            const width = Math.max(24, el.width * viewport.zoom);
            const height = Math.max(24, el.height * viewport.zoom);
            return {
              id: el.id,
              targetSlide,
              left,
              top,
              width,
              height,
            };
          })
          .filter((x): x is NonNullable<typeof x> => x !== null)
      : [];

  const activeDiveFrame = zoomDiveStack[zoomDiveStack.length - 1] ?? null;

  return (
    <div className="excalideck-stage-root">
      {/* Live Stage Interaction & Visual FX Canvas */}
      {mode === "present" && (
        <canvas
          ref={stageCanvasRef}
          className="excalideck-stage-canvas"
          style={{
            pointerEvents: interactiveStage ? "auto" : "none",
            cursor:
              stageTool === "laser" || stageTool === "spotlight"
                ? "none"
                : stageTool === "ink"
                ? "crosshair"
                : "default",
          }}
          onPointerDown={handleStagePointerDown}
          onPointerMove={handleStagePointerMove}
          onPointerUp={handleStagePointerUp}
          onPointerLeave={() => {
            pointerPosRef.current.inside = false;
            drawingInkRef.current = false;
          }}
          onWheel={handleStageWheel}
          onContextMenu={(e) => {
            e.preventDefault();
            onPrev();
          }}
        />
      )}

      {/* Nested Zoom-Dive Interactive Portals on Active Slide */}
      {zoomPortals.length > 0 && (
        <div className="excalideck-zoom-portals-layer">
          {zoomPortals.map((portal) => (
            <button
              key={portal.id}
              type="button"
              className="excalideck-zoom-portal"
              style={{
                left: portal.left,
                top: portal.top,
                width: portal.width,
                height: portal.height,
              }}
              onClick={(e) => {
                e.stopPropagation();
                onZoomDive?.(portal.targetSlide.id);
              }}
              title={`Zoom-Dive into "${portal.targetSlide.title}"`}
            >
              <span className="portal-pill">
                ↵ Dive · {portal.targetSlide.title}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Nested Zoom-Dive Breadcrumb Return Pill */}
      {mode === "present" && activeDiveFrame && onZoomOut && (
        <div className="excalideck-dive-breadcrumb">
          <button
            type="button"
            className="excalideck-btn is-primary"
            style={{ padding: "4px 10px", fontSize: 12 }}
            onClick={onZoomOut}
            title="Zoom back out to parent map (U)"
          >
            ↑ Back to {activeDiveFrame.fromSlideTitle}
          </button>
          <span className="dive-crumb-hint">
            Depth {zoomDiveStack.length} · press U
          </span>
        </div>
      )}

      {/* Blackout / Whiteout Curtain */}
      {(stageTool === "blackout" || stageTool === "whiteout") && (
        <div
          className={`excalideck-stage-curtain ${
            stageTool === "blackout" ? "is-blackout" : "is-whiteout"
          }`}
          onClick={() => setStageTool("pointer")}
        >
          <span>
            {stageTool === "blackout" ? "Stage Blackout" : "Stage Whiteout"} ·
            Click or press Esc to resume
          </span>
        </div>
      )}

      {/* Spatial Bird's-Eye Overview Map Hotspots */}
      {mode === "overview" && viewport && (
        <div className="excalideck-overview-overlay">
          <div className="excalideck-overview-header">
            <span>◎ Spatial Overview Map</span>
            <span style={{ opacity: 0.65, fontWeight: 500 }}>
              Click any slide to swoop right in · Esc to return
            </span>
            <button
              type="button"
              className="excalideck-btn is-primary"
              style={{ padding: "3px 10px" }}
              onClick={onToggleOverview}
            >
              Resume Slide {currentSlideIndex + 1}
            </button>
            {!isEmbed && (
              <button
                type="button"
                className="excalideck-btn"
                style={{ padding: "3px 9px" }}
                onClick={onExit}
              >
                Exit to Edit
              </button>
            )}
          </div>

          {slides.map((slide, idx) => {
            const left =
              (slide.frame.x + viewport.scrollX) * viewport.zoom +
              viewport.offsetLeft;
            const top =
              (slide.frame.y + viewport.scrollY) * viewport.zoom +
              viewport.offsetTop;
            const width = slide.frame.width * viewport.zoom;
            const height = slide.frame.height * viewport.zoom;
            return (
              <div
                key={slide.id}
                className={`excalideck-overview-hotspot ${
                  idx === currentSlideIndex ? "is-current" : ""
                }`}
                style={{ left, top, width, height }}
                onClick={() => onGoToSlide(idx)}
                title={`Jump to Slide ${idx + 1}: ${slide.title}`}
              >
                <span className="hotspot-pill">
                  {idx + 1} · {slide.title}
                  {slide.data.transition === "magic-move" ? " ✦" : ""}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Auto-Hiding Floating Cinema Stage HUD */}
      {mode === "present" && showControls && (
        <div
          className={`excalideck-stage-hud ${hudVisible ? "" : "is-hidden"}`}
          onMouseEnter={pokeHud}
        >
          <button type="button" onClick={onPrev} title="Previous (←)">
            ‹
          </button>
          <span
            style={{
              fontSize: 12,
              fontWeight: 700,
              padding: "0 6px",
              minWidth: 74,
              textAlign: "center",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {currentSlideIndex + 1} / {slides.length}
            {currentSlide && currentSlide.maxStep > 0
              ? ` · ${currentStep}/${currentSlide.maxStep}`
              : ""}
          </span>
          <button type="button" onClick={onNext} title="Next (→ / Space)">
            ›
          </button>

          <div
            style={{
              width: 1,
              height: 18,
              background: "rgba(255,255,255,0.16)",
              margin: "0 2px",
            }}
          />

          <button
            type="button"
            onClick={onToggleOverview}
            title="Spatial Overview Map (G)"
          >
            ◎ Map
          </button>

          {(
            [
              ["laser", "● Laser", "Laser Comet (L)"],
              ["spotlight", "◉ Spot", "Spotlight Dimmer (S) — Scroll to resize"],
              ["ink", "✎ Ink", "Live Audience Ink (D)"],
            ] as [StageTool, string, string][]
          ).map(([toolId, label, title]) => (
            <button
              key={toolId}
              type="button"
              className={stageTool === toolId ? "is-active" : ""}
              onClick={() =>
                setStageTool((t) => (t === toolId ? "pointer" : toolId))
              }
              title={title}
            >
              {label}
            </button>
          ))}

          {stageTool === "ink" && (
            <>
              <div style={{ display: "inline-flex", gap: 4, padding: "0 4px" }}>
                {INK_PALETTE.map((c) => (
                  <button
                    key={c}
                    type="button"
                    style={{
                      width: 16,
                      height: 16,
                      padding: 0,
                      borderRadius: 99,
                      background: c,
                      border:
                        inkColor === c
                          ? "2px solid #ffffff"
                          : "1px solid rgba(255,255,255,0.4)",
                    }}
                    onClick={() => setInkColor(c)}
                    title="Ink color"
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  inkStrokesRef.current = [];
                }}
                title="Clear Live Ink (C)"
              >
                Clear
              </button>
            </>
          )}

          {stageTool === "laser" && (
            <div style={{ display: "inline-flex", gap: 4, padding: "0 4px" }}>
              {LASER_PALETTE.map((c) => (
                <button
                  key={c}
                  type="button"
                  style={{
                    width: 14,
                    height: 14,
                    padding: 0,
                    borderRadius: 99,
                    background: c,
                    border:
                      laserColor === c
                        ? "2px solid #ffffff"
                        : "1px solid rgba(255,255,255,0.4)",
                  }}
                  onClick={() => setLaserColor(c)}
                  title="Laser color"
                />
              ))}
            </div>
          )}

          <button
            type="button"
            className={stageTool === "blackout" ? "is-active" : ""}
            onClick={() =>
              setStageTool((t) => (t === "blackout" ? "pointer" : "blackout"))
            }
            title="Blackout Stage (B)"
          >
            ■
          </button>

          <button
            type="button"
            onClick={spawnConfetti}
            title="Confetti Celebration (*)"
          >
            🎉
          </button>

          {!isEmbed && (
            <button
              type="button"
              onClick={onOpenPresenterConsole}
              title="Open Dual-Screen Presenter Console (P)"
            >
              ◫ Notes
            </button>
          )}

          <button
            type="button"
            onClick={toggleFullscreen}
            title="Toggle Fullscreen (F)"
          >
            {isFullscreen ? "⤡" : "⤢"}
          </button>

          {!isEmbed && (
            <button
              type="button"
              className="is-danger"
              onClick={onExit}
              title="Exit Presentation (Esc)"
            >
              ✕ Exit
            </button>
          )}
        </div>
      )}

      {/* Sleek bottom progress rail */}
      {showProgress && (
        <div className="excalideck-stage-progress">
          <div className="bar" style={{ width: `${progressPct}%` }} />
        </div>
      )}
    </div>
  );
};
