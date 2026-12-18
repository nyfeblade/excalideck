import React, { useEffect, useState } from "react";
import { exportScene } from "@excalidraw/excalidraw";

import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

import type { ResolvedSlide } from "../types";

const thumbnailCache = new Map<string, string>();
const MAX_CACHE_ENTRIES = 120;

export const computeSlideRenderKey = (
  slide: ResolvedSlide,
  theme: string,
): string => {
  let hash = `${slide.id}:${theme}:${slide.frame.version}:${slide.frame.width}x${slide.frame.height}:${slide.data.backgroundColor || ""}:${slide.data.pattern || ""}:`;
  for (const el of slide.elements) {
    hash += `${el.id.slice(0, 4)}${el.versionNonce % 997},`;
  }
  return hash;
};

export const renderSlideThumbnailDataUrl = async (
  api: ExcalidrawImperativeAPI,
  slide: ResolvedSlide,
  maxWidth = 320,
): Promise<string> => {
  const appState = api.getAppState();
  const key = `${computeSlideRenderKey(slide, appState.theme)}@${maxWidth}`;
  const cached = thumbnailCache.get(key);
  if (cached) {
    return cached;
  }

  const canvas = await exportScene({
    type: "canvas",
    data: {
      elements: [...slide.elements, slide.frame],
      appState,
      files: api.getFiles(),
    },
    config: {
      exportingFrame: slide.frame,
      padding: 0,
      maxWidthOrHeight: maxWidth,
      theme: appState.theme,
      canvasBackgroundColor:
        slide.data.backgroundColor || appState.viewBackgroundColor,
      frames: { name: false, outline: false, clip: true },
    },
  });

  const url = canvas.toDataURL("image/png");
  if (thumbnailCache.size >= MAX_CACHE_ENTRIES) {
    const firstKey = thumbnailCache.keys().next().value;
    if (firstKey) {
      thumbnailCache.delete(firstKey);
    }
  }
  thumbnailCache.set(key, url);
  return url;
};

export const SlideThumbnail: React.FC<{
  api: ExcalidrawImperativeAPI;
  slide: ResolvedSlide;
  theme: string;
  maxWidth?: number;
}> = React.memo(({ api, slide, theme, maxWidth = 300 }) => {
  const cacheKey = `${computeSlideRenderKey(slide, theme)}@${maxWidth}`;
  const [src, setSrc] = useState<string | null>(
    () => thumbnailCache.get(cacheKey) ?? null,
  );

  useEffect(() => {
    let cancelled = false;
    const existing = thumbnailCache.get(cacheKey);
    if (existing) {
      setSrc(existing);
      return;
    }

    const timer = window.setTimeout(() => {
      renderSlideThumbnailDataUrl(api, slide, maxWidth)
        .then((url) => {
          if (!cancelled) {
            setSrc(url);
          }
        })
        .catch(() => {
          // ignore transient export errors during rapid editing
        });
    }, 110);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [api, slide, cacheKey, maxWidth]);

  if (!src) {
    return (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: slide.data.backgroundColor || "var(--color-surface-low)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 11,
          color: "var(--color-muted-darker)",
        }}
      >
        {slide.title}
      </div>
    );
  }

  return <img src={src} alt={slide.title} draggable={false} />;
});
