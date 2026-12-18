import React, { useCallback, useEffect, useRef } from "react";
import { useExcalidrawStateValue } from "@excalidraw/excalidraw";

import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

import { useAtomValue } from "../../app-jotai";
import {
  buildBadgesVisibleAtom,
  cameraPathsVisibleAtom,
  presentationModeAtom,
} from "../store";
import {
  getElementDeckData,
  type ResolvedSlide,
  type SlideTransitionType,
} from "../types";

const TRANSITION_LABELS: Record<SlideTransitionType, string> = {
  "spatial-swoop": "↗ Swoop",
  "spatial-glide": "→ Glide",
  "magic-move": "✦ Magic Move",
  "zoom-dive": "◎ Zoom Dive",
  dissolve: "◌ Dissolve",
  cut: "⚡ Cut",
};

/**
 * Renders two sleek pointer-events-none authoring layers on top of the Excalidraw canvas:
 * 1. Numbered spatial camera flight curves connecting Slide 1 → Slide 2 → Slide N
 *    with transition badges (✦ Magic Move, ↗ Swoop, ◎ Zoom Dive).
 * 2. Crisp mini step & Magic Move badges (①, ②, ✦) on animated elements in Edit mode.
 */
export const CameraPathOverlay: React.FC<{
  api: ExcalidrawImperativeAPI;
  slides: ResolvedSlide[];
}> = ({ api, slides }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mode = useAtomValue(presentationModeAtom);
  const showPaths = useAtomValue(cameraPathsVisibleAtom);
  const showBadges = useAtomValue(buildBadgesVisibleAtom);
  const theme = useExcalidrawStateValue("theme");
  const scrollXVal = useExcalidrawStateValue("scrollX");
  const scrollYVal = useExcalidrawStateValue("scrollY");
  const zoomVal = useExcalidrawStateValue("zoom");

  const drawOverlay = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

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
    if (!ctx) {
      return;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    if (mode === "present" || !slides.length) {
      return;
    }

    const appState = api.getAppState();
    const zoom = appState.zoom.value;
    const scrollX = appState.scrollX;
    const scrollY = appState.scrollY;
    const offsetLeft = appState.offsetLeft;
    const offsetTop = appState.offsetTop;

    const toScreen = (sx: number, sy: number) => ({
      x: (sx + scrollX) * zoom + offsetLeft,
      y: (sy + scrollY) * zoom + offsetTop,
    });

    const isDark = (theme ?? appState.theme) === "dark";
    const accent = isDark ? "#a8a5ff" : "#6965db";
    const magicAccent = isDark ? "#ffd43b" : "#d9480f";

    // 1. Spatial Camera Flight Paths between consecutive slides
    if ((showPaths || mode === "overview") && slides.length > 1) {
      for (let i = 0; i < slides.length - 1; i++) {
        const fromSlide = slides[i];
        const toSlide = slides[i + 1];
        if (toSlide.data.skip) {
          continue;
        }

        const fA = fromSlide.frame;
        const fB = toSlide.frame;

        const cAx = fA.x + fA.width / 2;
        const cAy = fA.y + fA.height / 2;
        const cBx = fB.x + fB.width / 2;
        const cBy = fB.y + fB.height / 2;
        const dx = cBx - cAx;
        const dy = cBy - cAy;
        const dist = Math.hypot(dx, dy);
        if (dist < 10) {
          continue;
        }

        const edgePoint = (frame: typeof fA, dirX: number, dirY: number) => {
          const halfW = frame.width / 2;
          const halfH = frame.height / 2;
          const scaleX = Math.abs(dirX) > 1e-4 ? halfW / Math.abs(dirX) : 1e9;
          const scaleY = Math.abs(dirY) > 1e-4 ? halfH / Math.abs(dirY) : 1e9;
          const t = Math.min(scaleX, scaleY);
          return {
            x: frame.x + halfW + dirX * t,
            y: frame.y + halfH + dirY * t,
          };
        };

        const startScene = edgePoint(fA, dx, dy);
        const endScene = edgePoint(fB, -dx, -dy);
        const p0 = toScreen(startScene.x, startScene.y);
        const p2 = toScreen(endScene.x, endScene.y);

        const screenDist = Math.hypot(p2.x - p0.x, p2.y - p0.y);
        if (screenDist < 12) {
          continue;
        }
        const bow = Math.min(46, screenDist * 0.14);
        const nx = -(p2.y - p0.y) / screenDist;
        const ny = (p2.x - p0.x) / screenDist;
        const ctrl = {
          x: (p0.x + p2.x) / 2 + nx * bow,
          y: (p0.y + p2.y) / 2 + ny * bow,
        };

        const isMagic = toSlide.data.transition === "magic-move";
        const stroke = isMagic ? magicAccent : accent;

        ctx.save();
        ctx.strokeStyle = stroke;
        ctx.globalAlpha = mode === "overview" ? 0.82 : 0.62;
        ctx.lineWidth = isMagic ? 2.5 : 2;
        ctx.setLineDash([7, 6]);
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.quadraticCurveTo(ctrl.x, ctrl.y, p2.x, p2.y);
        ctx.stroke();

        // Arrowhead at p2
        const tangentAngle = Math.atan2(p2.y - ctrl.y, p2.x - ctrl.x);
        const headLen = 10;
        ctx.setLineDash([]);
        ctx.fillStyle = stroke;
        ctx.beginPath();
        ctx.moveTo(p2.x, p2.y);
        ctx.lineTo(
          p2.x - headLen * Math.cos(tangentAngle - 0.42),
          p2.y - headLen * Math.sin(tangentAngle - 0.42),
        );
        ctx.lineTo(
          p2.x - headLen * Math.cos(tangentAngle + 0.42),
          p2.y - headLen * Math.sin(tangentAngle + 0.42),
        );
        ctx.closePath();
        ctx.fill();

        // Midpoint transition label pill
        if (screenDist > 44) {
          const midX = 0.25 * p0.x + 0.5 * ctrl.x + 0.25 * p2.x;
          const midY = 0.25 * p0.y + 0.5 * ctrl.y + 0.25 * p2.y;
          const label = `${i + 1}→${i + 2} ${TRANSITION_LABELS[toSlide.data.transition]}`;
          ctx.font = "600 11px Assistant, system-ui, sans-serif";
          const tw = ctx.measureText(label).width;
          const pw = tw + 14;
          const ph = 20;
          ctx.globalAlpha = 0.94;
          ctx.fillStyle = isDark ? "#23232e" : "#ffffff";
          ctx.strokeStyle = stroke;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          if (ctx.roundRect) {
            ctx.roundRect(midX - pw / 2, midY - ph / 2, pw, ph, 99);
          } else {
            ctx.rect(midX - pw / 2, midY - ph / 2, pw, ph);
          }
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = stroke;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(label, midX, midY + 0.5);
        }
        ctx.restore();
      }
    }

    // 2. Slide Order Badges & Element Build-Step / Magic Move Badges (Edit Mode only)
    if (mode === "edit" && showBadges) {
      for (const slide of slides) {
        const topRight = toScreen(slide.frame.x + slide.frame.width, slide.frame.y);
        if (
          topRight.x > -120 &&
          topRight.x < w + 120 &&
          topRight.y > -60 &&
          topRight.y < h + 60
        ) {
          const badgeText = slide.data.skip
            ? `Slide ${slide.index + 1} (Hidden)`
            : `Slide ${slide.index + 1}${slide.maxStep > 0 ? ` · ${slide.maxStep} steps` : ""}`;
          ctx.save();
          ctx.font = "700 11px Assistant, system-ui, sans-serif";
          const tw = ctx.measureText(badgeText).width;
          const bw = tw + 14;
          const bh = 20;
          const bx = topRight.x - bw;
          const by = topRight.y - bh - 6;
          ctx.fillStyle = slide.data.skip
            ? "rgba(120,120,130,0.85)"
            : accent;
          ctx.beginPath();
          if (ctx.roundRect) {
            ctx.roundRect(bx, by, bw, bh, 6);
          } else {
            ctx.rect(bx, by, bw, bh);
          }
          ctx.fill();
          ctx.fillStyle = isDark && !slide.data.skip ? "#14141c" : "#ffffff";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(badgeText, bx + bw / 2, by + bh / 2 + 0.5);
          ctx.restore();
        }

        if (zoom < 0.28) {
          continue;
        }
        for (const el of slide.elements) {
          if (el.type === "text" && el.containerId) {
            continue;
          }
          const d = getElementDeckData(el);
          const step = Math.floor(d.step ?? 0);
          const hasMagic = Boolean(d.magicId);
          if (step <= 0 && !hasMagic) {
            continue;
          }
          const pt = toScreen(el.x, el.y);
          if (pt.x < -40 || pt.x > w + 40 || pt.y < -40 || pt.y > h + 40) {
            continue;
          }
          const tag = `${step > 0 ? step : ""}${step > 0 && hasMagic ? "·" : ""}${hasMagic ? "✦" : ""}`;
          ctx.save();
          ctx.font = "700 10.5px Assistant, system-ui, sans-serif";
          const tw = ctx.measureText(tag).width;
          const bw = Math.max(18, tw + 9);
          const bh = 18;
          ctx.fillStyle = hasMagic && step === 0 ? magicAccent : accent;
          ctx.beginPath();
          if (ctx.roundRect) {
            ctx.roundRect(pt.x - 4, pt.y - bh - 3, bw, bh, 99);
          } else {
            ctx.rect(pt.x - 4, pt.y - bh - 3, bw, bh);
          }
          ctx.fill();
          ctx.fillStyle = isDark ? "#121218" : "#ffffff";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(tag, pt.x - 4 + bw / 2, pt.y - bh / 2 - 2.5);
          ctx.restore();
        }
      }
    }
  }, [api, slides, mode, showPaths, showBadges, theme, scrollXVal, scrollYVal, zoomVal]);

  // Repaint on scroll/zoom, scene updates, window resize, and mode changes — coalesced via rAF!
  useEffect(() => {
    let rafId: number | null = null;
    const scheduleDraw = () => {
      if (rafId !== null) {
        return;
      }
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        drawOverlay();
      });
    };

    drawOverlay();
    const unsubScroll = api.onScrollChange(scheduleDraw);
    const unsubChange = api.onChange(scheduleDraw);
    const onResize = () => scheduleDraw();
    window.addEventListener("resize", onResize);
    return () => {
      unsubScroll();
      unsubChange();
      window.removeEventListener("resize", onResize);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [api, drawOverlay]);

  return (
    <canvas
      ref={canvasRef}
      className={`excalideck-canvas-overlay ${
        mode === "overview" ? "is-overview" : ""
      }`}
      aria-hidden="true"
    />
  );
};
