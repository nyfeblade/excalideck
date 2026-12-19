import {
  isArrowElement,
  isFreeDrawElement,
  isLinearElement,
  isTextElement,
} from "@excalidraw/element";

import type { NonDeletedExcalidrawElement } from "@excalidraw/element/types";
import type { BinaryFileData } from "@excalidraw/excalidraw/types";

import { getDeckTheme } from "./themes";
import type { DeckSettings, ResolvedSlide, SlidePattern } from "./types";

const escapeXml = (s: string): string =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

const fontFamilyCss = (fontFamily: number | string): string => {
  switch (fontFamily) {
    case 1:
    case 5:
      return "'Excalifont', 'Virgil', 'Comic Sans MS', 'Segoe Print', cursive";
    case 3:
      return "'Cascadia Code', 'JetBrains Mono', ui-monospace, SFMono-Regular, monospace";
    case 8:
      return "'Comic Shanns', ui-monospace, monospace";
    default:
      if (typeof fontFamily === "string" && fontFamily.includes(":")) {
        const name = fontFamily.split(":")[1];
        if (name) {
          return `'${name}', system-ui, sans-serif`;
        }
      }
      return "'Nunito', 'Helvetica Neue', system-ui, -apple-system, sans-serif";
  }
};

const renderSlidePattern = (
  pattern: SlidePattern | undefined,
  idPrefix: string,
  isDark: boolean,
): { defs: string; rect: string } => {
  if (!pattern || pattern === "none") {
    return { defs: "", rect: "" };
  }
  const color = isDark ? "rgba(255,255,255,0.08)" : "rgba(27,27,31,0.08)";
  if (pattern === "dots") {
    return {
      defs: `<pattern id="${idPrefix}-pat" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.2" fill="${color}"/></pattern>`,
      rect: `<rect width="100%" height="100%" fill="url(#${idPrefix}-pat)"/>`,
    };
  }
  if (pattern === "grid") {
    return {
      defs: `<pattern id="${idPrefix}-pat" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M 32 0 L 0 0 0 32" fill="none" stroke="${color}" stroke-width="1"/></pattern>`,
      rect: `<rect width="100%" height="100%" fill="url(#${idPrefix}-pat)"/>`,
    };
  }
  // paper subtle horizontal lines
  return {
    defs: `<pattern id="${idPrefix}-pat" width="100" height="28" patternUnits="userSpaceOnUse"><line x1="0" y1="27" x2="100" y2="27" stroke="${color}" stroke-width="0.8"/></pattern>`,
    rect: `<rect width="100%" height="100%" fill="url(#${idPrefix}-pat)"/>`,
  };
};

const renderElementSvg = (
  el: NonDeletedExcalidrawElement,
  fx: number,
  fy: number,
  markerId: string,
  hachureId: string,
  files?: Record<string, BinaryFileData>,
): string => {
  const x = el.x - fx;
  const y = el.y - fy;
  const w = el.width;
  const h = el.height;
  const opacity = typeof el.opacity === "number" ? el.opacity / 100 : 1;
  const stroke = escapeXml(el.strokeColor || "#1b1b1f");
  const bg = el.backgroundColor && el.backgroundColor !== "transparent"
    ? escapeXml(el.backgroundColor)
    : "none";
  const sw = el.strokeWidth ?? 2;
  const dash =
    el.strokeStyle === "dashed"
      ? ` stroke-dasharray="10 6"`
      : el.strokeStyle === "dotted"
      ? ` stroke-dasharray="3 5"`
      : "";
  const angleDeg = el.angle ? (el.angle * 180) / Math.PI : 0;
  const transform =
    Math.abs(angleDeg) > 0.01
      ? ` transform="rotate(${angleDeg.toFixed(2)} ${(x + w / 2).toFixed(1)} ${(y + h / 2).toFixed(1)})"`
      : "";

  if (el.type === "rectangle") {
    const rx = el.roundness ? Math.min(24, Math.min(w, h) * 0.16) : 0;
    const fillAttr =
      bg !== "none" && el.fillStyle === "hachure"
        ? `fill="${bg}" fill-opacity="0.86"`
        : `fill="${bg}"`;
    const hachureOverlay =
      bg !== "none" && el.fillStyle === "hachure"
        ? `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${rx.toFixed(1)}" fill="url(#${hachureId})" opacity="0.22"/>`
        : "";
    return `<g opacity="${opacity.toFixed(3)}"${transform}><rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${rx.toFixed(1)}" ${fillAttr} stroke="${stroke}" stroke-width="${sw}"${dash}/>${hachureOverlay}</g>`;
  }

  if (el.type === "ellipse") {
    const cx = x + w / 2;
    const cy = y + h / 2;
    return `<g opacity="${opacity.toFixed(3)}"${transform}><ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${(w / 2).toFixed(1)}" ry="${(h / 2).toFixed(1)}" fill="${bg}" stroke="${stroke}" stroke-width="${sw}"${dash}/></g>`;
  }

  if (el.type === "diamond") {
    const pts = [
      `${(x + w / 2).toFixed(1)},${y.toFixed(1)}`,
      `${(x + w).toFixed(1)},${(y + h / 2).toFixed(1)}`,
      `${(x + w / 2).toFixed(1)},${(y + h).toFixed(1)}`,
      `${x.toFixed(1)},${(y + h / 2).toFixed(1)}`,
    ].join(" ");
    return `<g opacity="${opacity.toFixed(3)}"${transform}><polygon points="${pts}" fill="${bg}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"${dash}/></g>`;
  }

  if (isLinearElement(el) || isFreeDrawElement(el)) {
    const pts = el.points ?? [];
    if (pts.length < 2) {
      return "";
    }
    const d = pts
      .map(
        (p, idx) =>
          `${idx === 0 ? "M" : "L"}${(x + p[0]).toFixed(1)} ${(y + p[1]).toFixed(1)}`,
      )
      .join(" ");
    const endMarker =
      isArrowElement(el) && el.endArrowhead !== null
        ? ` marker-end="url(#${markerId})"`
        : "";
    const startMarker =
      isArrowElement(el) && el.startArrowhead
        ? ` marker-start="url(#${markerId})"`
        : "";
    return `<g opacity="${opacity.toFixed(3)}"${transform}><path d="${d}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"${dash}${startMarker}${endMarker}/></g>`;
  }

  if (isTextElement(el)) {
    const lines = (el.text || el.originalText || "")
      .replace(/\r\n/g, "\n")
      .split("\n");
    const lh = el.fontSize * (el.lineHeight || 1.25);
    const anchor =
      el.textAlign === "center"
        ? "middle"
        : el.textAlign === "right"
        ? "end"
        : "start";
    const tx =
      el.textAlign === "center"
        ? x + w / 2
        : el.textAlign === "right"
        ? x + w
        : x;
    const totalH = lines.length * lh;
    const startY =
      el.verticalAlign === "middle"
        ? y + (h - totalH) / 2 + el.fontSize * 0.85
        : el.verticalAlign === "bottom"
        ? y + h - totalH + el.fontSize * 0.85
        : y + el.fontSize * 0.88;

    const tspans = lines
      .map(
        (line, i) =>
          `<tspan x="${tx.toFixed(1)}" y="${(startY + i * lh).toFixed(1)}">${escapeXml(
            line || " ",
          )}</tspan>`,
      )
      .join("");
    return `<g opacity="${opacity.toFixed(3)}"${transform}><text font-family="${escapeXml(
      fontFamilyCss(el.fontFamily),
    )}" font-size="${el.fontSize}" fill="${stroke}" text-anchor="${anchor}">${tspans}</text></g>`;
  }

  if (el.type === "image" && el.fileId && files?.[el.fileId]?.dataURL) {
    const href = escapeXml(files[el.fileId].dataURL);
    return `<g opacity="${opacity.toFixed(3)}"${transform}><image href="${href}" x="${x.toFixed(
      1,
    )}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(
      1,
    )}" preserveAspectRatio="none"/></g>`;
  }

  return "";
};

/**
 * Pure-Node headless SVG renderer for a single ResolvedSlide.
 * Produces crisp, self-contained vector SVG with zero browser/canvas dependencies.
 */
export const renderSlideToHeadlessSvg = (
  slide: ResolvedSlide,
  settings: DeckSettings,
  files?: Record<string, BinaryFileData>,
): string => {
  const theme = getDeckTheme(settings.themeId);
  const frame = slide.frame;
  const bg = slide.data.backgroundColor || theme.slideBg;
  const idPrefix = `s${slide.index}-${frame.id.slice(0, 6).replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const markerId = `${idPrefix}-arrow`;
  const hachureId = `${idPrefix}-hachure`;
  const isDark = theme.editorTheme === "dark";
  const pat = renderSlidePattern(slide.data.pattern ?? theme.pattern, idPrefix, isDark);

  const body = slide.elements
    .map((el) => renderElementSvg(el, frame.x, frame.y, markerId, hachureId, files))
    .filter(Boolean)
    .join("\n  ");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.round(
    frame.width,
  )} ${Math.round(
    frame.height,
  )}" width="100%" height="100%" style="max-width:100%;max-height:100%">
  <defs>
    <clipPath id="${idPrefix}-clip"><rect x="0" y="0" width="${Math.round(
    frame.width,
  )}" height="${Math.round(frame.height)}"/></clipPath>
    <marker id="${markerId}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
      <path d="M 0 1.2 L 9.2 5 L 0 8.8 z" fill="context-stroke" stroke="none"/>
    </marker>
    <pattern id="${hachureId}" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
      <line x1="0" y1="0" x2="0" y2="10" stroke="${
        isDark ? "#ffffff" : "#1b1b1f"
      }" stroke-width="1.2"/>
    </pattern>
    ${pat.defs}
  </defs>
  <g clip-path="url(#${idPrefix}-clip)">
    <rect x="0" y="0" width="${Math.round(frame.width)}" height="${Math.round(
    frame.height,
  )}" fill="${escapeXml(bg)}"/>
    ${pat.rect}
    ${body}
  </g>
</svg>`;
};
