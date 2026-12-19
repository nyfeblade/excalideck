import type { OrderedExcalidrawElement } from "@excalidraw/element/types";

import { getDeckTheme } from "./themes";
import type { DeckSettings } from "./types";

const escapeHtml = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export interface StandaloneHtmlSlideInput {
  title: string;
  notes: string;
  svg: string;
  bg: string;
}

/**
 * Pure builder for Excalideck's offline interactive HTML5 presentation shell.
 * Shared by both browser Export Studio and the headless Node CLI.
 */
export const buildStandaloneHtmlDocument = (
  title: string,
  exportedSlides: readonly StandaloneHtmlSlideInput[],
): string => {
  const slidesJson = JSON.stringify(
    exportedSlides.map((s) => ({ title: s.title, notes: s.notes })),
  ).replace(/</g, "\\u003c");

  const slideDom = exportedSlides
    .map(
      (s, i) => `
    <section class="slide${i === 0 ? " active" : ""}" data-index="${i}" style="background:${escapeHtml(s.bg)}">
      <div class="slide-inner">${s.svg}</div>
    </section>`,
    )
    .join("\n");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)} — Excalideck</title>
  <style>
    * { box-sizing: border-box; }
    html, body { margin: 0; width: 100%; height: 100%; overflow: hidden; background: #101016; color: #f1f2f8; font-family: system-ui, -apple-system, sans-serif; }
    #stage { position: relative; width: 100vw; height: 100vh; display: flex; align-items: center; justify-content: center; }
    .slide { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; opacity: 0; transform: scale(0.97); pointer-events: none; transition: opacity 0.42s cubic-bezier(.22,1,.36,1), transform 0.48s cubic-bezier(.22,1,.36,1); }
    .slide.active { opacity: 1; transform: scale(1); pointer-events: auto; }
    .slide-inner { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; }
    #hud { position: fixed; bottom: 18px; left: 50%; transform: translateX(-50%); display: flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 12px; background: rgba(20,20,28,0.88); border: 1px solid rgba(255,255,255,0.14); backdrop-filter: blur(10px); z-index: 20; }
    #hud button { background: transparent; border: none; color: #f1f2f8; padding: 6px 10px; border-radius: 7px; font-weight: 600; font-size: 12.5px; cursor: pointer; }
    #hud button:hover, #hud button.on { background: #6965db; }
    #counter { font-size: 12px; font-weight: 700; min-width: 58px; text-align: center; }
    #progress { position: fixed; bottom: 0; left: 0; height: 3px; background: #6965db; transition: width 0.3s ease; z-index: 25; }
    #notes { position: fixed; right: 18px; bottom: 72px; width: min(380px, 90vw); max-height: 45vh; overflow-y: auto; padding: 14px 16px; border-radius: 12px; background: rgba(20,20,28,0.94); border: 1px solid rgba(255,255,255,0.14); font-size: 14px; line-height: 1.5; white-space: pre-wrap; display: none; z-index: 22; }
    #notes.open { display: block; }
    #grid { position: fixed; inset: 0; background: rgba(12,12,18,0.94); display: none; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 18px; padding: 28px; overflow-y: auto; z-index: 30; }
    #grid.open { display: grid; }
    .grid-card { border-radius: 10px; overflow: hidden; border: 2px solid rgba(255,255,255,0.14); cursor: pointer; background: #1c1d27; display: flex; flex-direction: column; }
    .grid-card.cur { border-color: #6965db; }
    .grid-card .preview { aspect-ratio: 16/9; display: flex; align-items: center; justify-content: center; overflow: hidden; }
    .grid-card .meta { padding: 8px 10px; font-size: 12px; font-weight: 600; }
    #laser { position: fixed; width: 16px; height: 16px; border-radius: 99px; background: #ff3b5c; box-shadow: 0 0 18px 6px rgba(255,59,92,0.8); pointer-events: none; transform: translate(-50%,-50%); display: none; z-index: 40; }
  </style>
</head>
<body>
  <main id="stage">${slideDom}</main>
  <div id="progress"></div>
  <div id="notes"></div>
  <div id="grid"></div>
  <div id="laser"></div>
  <nav id="hud">
    <button id="prevBtn">‹ Prev</button>
    <span id="counter">1 / ${exportedSlides.length}</span>
    <button id="nextBtn">Next ›</button>
    <button id="gridBtn">◎ Grid (G)</button>
    <button id="laserBtn">● Laser (L)</button>
    <button id="notesBtn">✎ Notes (N)</button>
    <button id="fsBtn">⤢</button>
  </nav>
  <script>
    const META = ${slidesJson};
    const slides = Array.from(document.querySelectorAll('.slide'));
    let idx = 0, laserOn = false;
    const counter = document.getElementById('counter');
    const progress = document.getElementById('progress');
    const notesEl = document.getElementById('notes');
    const gridEl = document.getElementById('grid');
    const laserEl = document.getElementById('laser');
    const laserBtn = document.getElementById('laserBtn');

    function show(n) {
      idx = Math.max(0, Math.min(slides.length - 1, n));
      slides.forEach((s, i) => s.classList.toggle('active', i === idx));
      counter.textContent = (idx + 1) + ' / ' + slides.length;
      progress.style.width = (((idx + 1) / slides.length) * 100) + '%';
      notesEl.textContent = META[idx]?.notes || 'No speaker notes on this slide.';
      gridEl.classList.remove('open');
    }

    function openGrid() {
      if (gridEl.classList.contains('open')) { gridEl.classList.remove('open'); return; }
      gridEl.innerHTML = '';
      slides.forEach((s, i) => {
        const card = document.createElement('div');
        card.className = 'grid-card' + (i === idx ? ' cur' : '');
        card.innerHTML = '<div class="preview" style="background:' + s.style.background + '">' + s.querySelector('.slide-inner').innerHTML + '</div><div class="meta">' + (i + 1) + '. ' + (META[i]?.title || 'Slide') + '</div>';
        card.onclick = () => show(i);
        gridEl.appendChild(card);
      });
      gridEl.classList.add('open');
    }

    document.getElementById('prevBtn').onclick = () => show(idx - 1);
    document.getElementById('nextBtn').onclick = () => show(idx + 1);
    document.getElementById('gridBtn').onclick = openGrid;
    document.getElementById('notesBtn').onclick = () => notesEl.classList.toggle('open');
    document.getElementById('fsBtn').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    laserBtn.onclick = () => {
      laserOn = !laserOn;
      laserBtn.classList.toggle('on', laserOn);
      laserEl.style.display = laserOn ? 'block' : 'none';
      document.body.style.cursor = laserOn ? 'none' : '';
    };
    window.addEventListener('mousemove', (e) => {
      if (laserOn) { laserEl.style.left = e.clientX + 'px'; laserEl.style.top = e.clientY + 'px'; }
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter') { e.preventDefault(); show(idx + 1); }
      else if (e.key === 'ArrowLeft' || e.key === 'Backspace') { e.preventDefault(); show(idx - 1); }
      else if (e.key.toLowerCase() === 'g') { openGrid(); }
      else if (e.key.toLowerCase() === 'n') { notesEl.classList.toggle('open'); }
      else if (e.key.toLowerCase() === 'l') { laserBtn.click(); }
      else if (e.key.toLowerCase() === 'f') { document.getElementById('fsBtn').click(); }
      else if (e.key === 'Escape') { gridEl.classList.remove('open'); }
    });
    show(0);
  </script>
</body>
</html>`;
};

/**
 * Pure serializer for canonical `.excalideck.json` payloads.
 * Shared by both browser export and headless Node CLI.
 */
export const buildExcalideckJsonPayload = (
  elements: readonly OrderedExcalidrawElement[],
  settings: DeckSettings,
  options?: {
    appState?: Record<string, any>;
    files?: Record<string, any>;
    source?: string;
  },
) => {
  const theme = getDeckTheme(settings.themeId);
  return {
    type: "excalidraw",
    version: 2,
    source: options?.source ?? "https://nyfeblade.github.io/excalideck/",
    elements: elements.filter((el) => !el.isDeleted),
    appState: {
      gridSize: 20,
      gridStep: 5,
      gridModeEnabled: false,
      viewBackgroundColor: theme.canvasBg,
      theme: theme.editorTheme,
      ...(options?.appState ?? {}),
    },
    files: options?.files ?? {},
    excalideck: {
      version: 1,
      settings,
    },
  };
};
