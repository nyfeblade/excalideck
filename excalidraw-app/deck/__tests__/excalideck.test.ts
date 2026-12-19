import { describe, expect, it, vi } from "vitest";
import {
  newArrowElement,
  newElement,
  newFrameElement,
  newTextElement,
} from "@excalidraw/element";

import {
  __resetLocalDataDiffCacheForTests,
  computeElementsSignature,
  LocalData,
} from "../../data/LocalData";
import { computeEntranceOverride, deckAnimator } from "../animationEngine";
import { analyzeAndChoreographSlide, runAutomaticaAnimator } from "../autoAnimator";
import { checkDeckScene } from "../deckChecker";
import { resolveSlides } from "../deckEngine";
import {
  applyDeckPayloadToApi,
  parseEmbedConfig,
  parseExcalideckJsonPayload,
} from "../embedPlayer";
import {
  buildExcalideckJsonPayload,
  buildStandaloneHtmlDocument,
} from "../exportBuilders";
import { renderSlideToHeadlessSvg } from "../headlessSvgRenderer";
import {
  SAMPLE_12_FILE_PR,
  generatePRSpatialKeynote,
  parseGitHubTarget,
  parseUnifiedDiff,
} from "../prKeynoteGenerator";
import {
  insertImportedPptxIntoDeck,
  parsePptxBuffer,
} from "../pptxImporter";
import { DEFAULT_DECK_SETTINGS } from "../store";
import { getElementDeckData } from "../types";
import {
  parseExcalidrawShareLink,
  parseRawExcalidrawJson,
} from "../excalidrawImporter";
import { buildPptxArchive } from "../exportEngine";
import { parseMarkdownToSlides } from "../markdownDeckGenerator";

describe("Excalideck core engine", () => {
  it("parses Markdown + Mermaid + two-column + speaker notes + transition directives", () => {
    const md = `# Launch Keynote
## Spatial presentations on Excalidraw
<!-- notes: Welcome everyone! -->

---

# Architecture
<!-- transition: magic-move -->
\`\`\`mermaid
flowchart LR
  Client[Browser] -->|ws| Edge{Worker}
  Edge -->|sync| DB((Postgres))
\`\`\`
Note: Click through each step to draw arrows live.

---

# Compare
- Old linear slides
- Static PNGs
|||
- Infinite canvas
- Live Magic Move`;

    const slides = parseMarkdownToSlides(md);
    expect(slides).toHaveLength(3);

    expect(slides[0].isCover).toBe(true);
    expect(slides[0].title).toBe("Launch Keynote");
    expect(slides[0].subtitle).toBe("Spatial presentations on Excalidraw");
    expect(slides[0].notes).toBe("Welcome everyone!");

    expect(slides[1].transition).toBe("magic-move");
    expect(slides[1].mermaidGraph?.nodes.map((n) => n.id)).toEqual([
      "Client",
      "Edge",
      "DB",
    ]);
    expect(slides[1].mermaidGraph?.nodes[1].shape).toBe("diamond");
    expect(slides[1].mermaidGraph?.nodes[2].shape).toBe("ellipse");
    expect(slides[1].mermaidGraph?.edges).toHaveLength(2);
    expect(slides[1].mermaidGraph?.edges[0].label).toBe("ws");
    expect(slides[1].notes).toContain("Click through each step");

    expect(slides[2].bullets).toEqual(["Old linear slides", "Static PNGs"]);
    expect(slides[2].rightBullets).toEqual([
      "Infinite canvas",
      "Live Magic Move",
    ]);
  });

  it("resolves slide frames in explicit order and computes build step counts", () => {
    const frameB = newFrameElement({
      x: 1600,
      y: 0,
      width: 1280,
      height: 720,
      name: "Second",
      customData: { excalideck: { isSlide: true, order: 1 } },
    });
    const frameA = newFrameElement({
      x: 0,
      y: 0,
      width: 1280,
      height: 720,
      name: "First",
      customData: { excalideck: { isSlide: true, order: 0 } },
    });
    const box1 = newElement({
      type: "rectangle",
      x: 100,
      y: 100,
      width: 200,
      height: 100,
      frameId: frameA.id,
      customData: { excalideck: { step: 2, entrance: "draw-on" } },
    });
    const box2 = newElement({
      type: "ellipse",
      x: 350,
      y: 100,
      width: 120,
      height: 120,
      frameId: frameA.id,
      customData: { excalideck: { step: 1, entrance: "pop" } },
    });

    const slides = resolveSlides([frameB, box1, box2, frameA]);
    expect(slides.map((s) => s.title)).toEqual(["First", "Second"]);
    expect(slides[0].maxStep).toBe(2);
    expect(slides[0].elements).toHaveLength(2);
    expect(slides[1].maxStep).toBe(0);
  });

  it("computes smooth entrance overrides for draw-on, pop, slide-up, and wipe-right", () => {
    expect(computeEntranceOverride("draw-on", 0, 100)).toEqual({ opacity: 0 });
    expect(computeEntranceOverride("draw-on", 1, 100)).toEqual({});

    const midDraw = computeEntranceOverride("draw-on", 0.5, 100);
    expect(midDraw.drawProgress).toBeGreaterThan(0.5);
    expect(midDraw.drawProgress).toBeLessThan(1);

    const midPop = computeEntranceOverride("pop", 0.6, 100);
    expect(midPop.scale?.x).toBeGreaterThan(0.8);

    const midSlide = computeEntranceOverride("slide-up", 0.5, 100);
    expect(midSlide.offset?.y).toBeGreaterThan(0);

    const midWipe = computeEntranceOverride("wipe-right", 0.5, 100);
    expect(midWipe.clipReveal?.direction).toBe("left");
    expect(midWipe.clipReveal?.progress).toBeGreaterThan(0.5);
  });

  it("Automatica Animator traces directed arrow graphs and sequences beats cleanly", () => {
    const frame = newFrameElement({
      x: 0,
      y: 0,
      width: 1280,
      height: 720,
      name: "Pipeline",
      customData: { excalideck: { isSlide: true, order: 0 } },
    });
    const title = newTextElement({
      x: 80,
      y: 48,
      text: "Data Pipeline",
      fontSize: 44,
      frameId: frame.id,
    });
    const nodeA = newElement({
      type: "rectangle",
      x: 100,
      y: 260,
      width: 220,
      height: 140,
      frameId: frame.id,
    });
    const nodeB = newElement({
      type: "rectangle",
      x: 520,
      y: 260,
      width: 220,
      height: 140,
      frameId: frame.id,
    });
    const nodeC = newElement({
      type: "ellipse",
      x: 940,
      y: 260,
      width: 220,
      height: 140,
      frameId: frame.id,
    });
    const arrowAB = {
      ...newArrowElement({
        type: "arrow",
        x: 325,
        y: 330,
        points: [
          [0, 0] as any,
          [190, 0] as any,
        ],
        frameId: frame.id,
      }),
      startBinding: { elementId: nodeA.id, fixedPoint: [1, 0.5] as any, mode: "orbit" as const },
      endBinding: { elementId: nodeB.id, fixedPoint: [0, 0.5] as any, mode: "orbit" as const },
    };
    const arrowBC = {
      ...newArrowElement({
        type: "arrow",
        x: 745,
        y: 330,
        points: [
          [0, 0] as any,
          [190, 0] as any,
        ],
        frameId: frame.id,
      }),
      startBinding: { elementId: nodeB.id, fixedPoint: [1, 0.5] as any, mode: "orbit" as const },
      endBinding: { elementId: nodeC.id, fixedPoint: [0, 0.5] as any, mode: "orbit" as const },
    };

    const all = [title, nodeA, nodeB, nodeC, arrowAB, arrowBC, frame];
    const [slide] = resolveSlides(all);
    const elementsMap = new Map(all.map((e) => [e.id, e])) as any;

    const result = analyzeAndChoreographSlide(slide, elementsMap, {
      style: "editorial-sketch",
      pacing: "click-beats",
    });

    expect(result.elementPatches.get(title.id)?.step).toBe(0);
    expect(result.elementPatches.get(nodeA.id)?.step).toBe(0);
    expect(result.elementPatches.get(arrowAB.id)?.entrance).toBe("draw-on");
    expect(result.elementPatches.get(arrowAB.id)?.step).toBe(
      result.elementPatches.get(nodeB.id)?.step,
    );
    expect(
      (result.elementPatches.get(nodeC.id)?.step ?? 0) >
        (result.elementPatches.get(nodeB.id)?.step ?? 0),
    ).toBe(true);

    // Auto-cascade mode puts everything in step 0 with cascading delays
    const cascade = analyzeAndChoreographSlide(slide, elementsMap, {
      style: "whiteboard",
      pacing: "auto-cascade",
      intensity: "cinematic",
    });
    expect(cascade.maxStep).toBe(0);
    expect(cascade.drawOnCount).toBeGreaterThanOrEqual(4);

    // Whole Pop (minimal) pops the entire diagram in at once on step 0 with zero redraws!
    const minimal = analyzeAndChoreographSlide(slide, elementsMap, {
      style: "editorial-sketch",
      pacing: "click-beats",
      intensity: "minimal",
    });
    expect(minimal.maxStep).toBe(0);
    expect(minimal.drawOnCount).toBe(0);
    expect(minimal.elementPatches.get(nodeA.id)?.entrance).toBe("pop");
    expect(minimal.elementPatches.get(arrowAB.id)?.entrance).toBe("pop");

    // Grouped Light puts title on step 0 and the entire connected 3-node diagram on ONE single beat!
    const light = analyzeAndChoreographSlide(slide, elementsMap, {
      style: "editorial-sketch",
      pacing: "click-beats",
      intensity: "light",
    });
    expect(light.maxStep).toBe(1);
    expect(light.drawOnCount).toBe(0);
    expect(light.elementPatches.get(title.id)?.step).toBe(0);
    expect(light.elementPatches.get(nodeA.id)?.step).toBe(1);
    expect(light.elementPatches.get(nodeB.id)?.step).toBe(1);
    expect(light.elementPatches.get(nodeC.id)?.step).toBe(1);
    expect(light.elementPatches.get(arrowAB.id)?.step).toBe(1);
    expect(light.elementPatches.get(arrowAB.id)?.delay).toBe(0);
  });

  it("parses excalidraw.com share links and raw Excalidraw JSON", () => {
    const parsed = parseExcalidrawShareLink(
      "https://excalidraw.com/#json=5645858175483904,aBcDeFgHiJkLmNoPqRsTuV",
    );
    expect(parsed).toEqual({
      id: "5645858175483904",
      key: "aBcDeFgHiJkLmNoPqRsTuV",
    });
    expect(parseExcalidrawShareLink("https://example.com/nope")).toBeNull();

    const rect = newElement({
      type: "rectangle",
      x: 10,
      y: 20,
      width: 120,
      height: 80,
    });
    const imported = parseRawExcalidrawJson(
      JSON.stringify({
        type: "excalidraw",
        version: 2,
        elements: [rect],
        appState: { name: "System Sketch" },
      }),
    );
    expect(imported.title).toBe("System Sketch");
    expect(imported.elements).toHaveLength(1);
  });

  it("packages a valid OOXML PowerPoint (.pptx) archive with embedded speaker notes", () => {
    const fakePng = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const pptx = buildPptxArchive({
      title: "Architecture Keynote",
      aspectRatio: "16:9",
      slides: [
        {
          title: "Cover Slide",
          notes: "Remember to highlight <Magic Move> & 60fps!",
          pngBytes: fakePng,
        },
      ],
    });
    // PKZIP local file header signature
    expect(pptx[0]).toBe(0x50);
    expect(pptx[1]).toBe(0x4b);
    expect(pptx[2]).toBe(0x03);
    expect(pptx[3]).toBe(0x04);

    const decoded = new TextDecoder("latin1").decode(pptx);
    expect(decoded).toContain("[Content_Types].xml");
    expect(decoded).toContain("ppt/presentation.xml");
    expect(decoded).toContain("ppt/slides/slide1.xml");
    expect(decoded).toContain("ppt/media/slide1.png");
    expect(decoded).toContain("ppt/notesSlides/notesSlide1.xml");
    expect(decoded).toContain("Remember to highlight &lt;Magic Move&gt; &amp; 60fps!");
  });

  it("preserves exact slide order when Automatica runs on plain frames and pre-hides Step 0 animations", () => {
    const f1 = newFrameElement({ x: 0, y: 0, width: 1280, height: 720, name: "First" });
    const f2 = newFrameElement({ x: 1500, y: 0, width: 1280, height: 720, name: "Second" });
    const f3 = newFrameElement({ x: 3000, y: 0, width: 1280, height: 720, name: "Third" });
    const t1 = newTextElement({ x: 80, y: 80, text: "Slide One", fontSize: 44, frameId: f1.id });
    const t2 = newTextElement({ x: 1580, y: 80, text: "Slide Two", fontSize: 44, frameId: f2.id });
    const t3 = newTextElement({ x: 3080, y: 80, text: "Slide Three", fontSize: 44, frameId: f3.id });

    let scene: any[] = [t1, f1, t2, f2, t3, f3];
    const mockApi: any = {
      getSceneElements: () => scene,
      updateScene: ({ elements }: any) => {
        if (elements) {
          scene = elements;
        }
      },
    };

    runAutomaticaAnimator(mockApi, DEFAULT_DECK_SETTINGS, {
      style: "editorial-sketch",
      pacing: "click-beats",
      intensity: "balanced",
      choreographTransitions: true,
    });

    const afterSlides = resolveSlides(scene, DEFAULT_DECK_SETTINGS);
    expect(afterSlides.map((s) => s.title)).toEqual(["First", "Second", "Third"]);
    expect(afterSlides.map((s) => s.data.order)).toEqual([0, 1, 2]);

    // Pre-entry overrides must hide Step-0 animated elements BEFORE camera arrival
    const elementsMap = new Map(scene.map((el) => [el.id, el])) as any;
    const preEntry = deckAnimator.buildPreEntryOverrides(
      afterSlides[1],
      0,
      elementsMap,
      true,
    );
    expect(preEntry.get(t2.id)?.opacity).toBe(0);
  });

  it("diffs scene signatures cleanly and avoids redundant localStorage writes on idle ticks", async () => {
    __resetLocalDataDiffCacheForTests();
    localStorage.clear();
    localStorage.setItem("excalideck-presenter-snapshot-v1", '{"huge":"blob"}');

    const loaded = await LocalData.loadSceneFromStorage();
    expect(loaded.elements).toEqual([]);
    // Legacy multi-MB presenter snapshot key is purged immediately on startup
    expect(localStorage.getItem("excalideck-presenter-snapshot-v1")).toBeNull();

    const r1 = newElement({
      type: "rectangle",
      x: 10,
      y: 20,
      width: 200,
      height: 100,
    });
    const sig1 = computeElementsSignature([r1]);
    const sig2 = computeElementsSignature([{ ...r1 }]);
    expect(sig1).toBe(sig2);

    const r1Edited = { ...r1, version: r1.version + 1, versionNonce: r1.versionNonce + 7 };
    expect(computeElementsSignature([r1Edited])).not.toBe(sig1);

    const setItemSpy = vi.spyOn(window.localStorage, "setItem");
    const appState: any = {
      viewBackgroundColor: "#ffffff",
      scrollX: 0,
      scrollY: 0,
      zoom: { value: 1 },
      theme: "light",
    };

    LocalData.save([r1], appState, {}, () => {});
    LocalData.flushSave();
    await new Promise((r) => setTimeout(r, 30));
    const writesAfterFirstSave = setItemSpy.mock.calls.length;
    expect(writesAfterFirstSave).toBeGreaterThan(0);

    // Repeated identical saves (e.g. idle ticks / pointer moves) must write ZERO times!
    for (let i = 0; i < 10; i++) {
      LocalData.save([{ ...r1 }], { ...appState }, {}, () => {});
      LocalData.flushSave();
    }
    await new Promise((r) => setTimeout(r, 30));
    expect(setItemSpy.mock.calls.length).toBe(writesAfterFirstSave);

    // Editing an element should trigger a new save cleanly
    LocalData.save([r1Edited], appState, {}, () => {});
    LocalData.flushSave();
    await new Promise((r) => setTimeout(r, 30));
    expect(setItemSpy.mock.calls.length).toBeGreaterThan(writesAfterFirstSave);

    setItemSpy.mockRestore();
  });

  it("parses URL-driven embed player params and applies .excalideck.json payloads cleanly", () => {
    const cfg = parseEmbedConfig(
      "?embed=1&deckUrl=https%3A%2F%2Fexample.com%2Fdemo.excalideck.json&present=1&slide=3&step=2&controls=0&theme=dark",
    );
    expect(cfg.embed).toBe(true);
    expect(cfg.deckUrl).toBe("https://example.com/demo.excalideck.json");
    expect(cfg.present).toBe(true);
    expect(cfg.initialSlideIndex).toBe(2);
    expect(cfg.initialStep).toBe(2);
    expect(cfg.showControls).toBe(false);
    expect(cfg.showProgress).toBe(true);
    expect(cfg.themeOverride).toBe("dark");

    // Defaults when embed=1 without explicit present flag
    const embedDefaults = parseEmbedConfig("?embed=1");
    expect(embedDefaults.embed).toBe(true);
    expect(embedDefaults.present).toBe(true);
    expect(embedDefaults.showControls).toBe(true);

    // Payload parser & applyDeckPayloadToApi
    const frame = newFrameElement({
      x: 0,
      y: 0,
      width: 1280,
      height: 720,
      name: "Embedded Slide",
      customData: { excalideck: { isSlide: true, order: 0 } },
    });
    const title = newTextElement({
      x: 80,
      y: 80,
      text: "Hello Embed!",
      fontSize: 40,
      frameId: frame.id,
    });
    const rawJson = JSON.stringify(
      buildExcalideckJsonPayload([title as any, frame as any], {
        ...DEFAULT_DECK_SETTINGS,
        title: "Hub Embedded Deck",
        themeId: "midnight-ink",
      }),
    );

    const parsed = parseExcalideckJsonPayload(rawJson);
    let storedElements: any[] = [];
    let storedAppState: any = {};
    const mockApi: any = {
      addFiles: vi.fn(),
      updateScene: ({ elements, appState }: any) => {
        if (elements) {
          storedElements = elements;
        }
        if (appState) {
          storedAppState = { ...storedAppState, ...appState };
        }
      },
    };
    const applied = applyDeckPayloadToApi(mockApi, parsed, DEFAULT_DECK_SETTINGS);
    expect(applied.slides).toHaveLength(1);
    expect(applied.settings.title).toBe("Hub Embedded Deck");
    expect(applied.editorTheme).toBe("dark");
    expect(storedElements).toHaveLength(2);
    expect(storedAppState.theme).toBe("dark");
  });

  it("deckChecker flags overlapping boxes, clipped bound text, out-of-frame elements, and duplicate slide order", () => {
    const frame = newFrameElement({
      x: 0,
      y: 0,
      width: 1280,
      height: 720,
      name: "Broken Layout",
      customData: { excalideck: { isSlide: true, order: 0 } },
    });
    const boxA = newElement({
      type: "rectangle",
      x: 100,
      y: 120,
      width: 300,
      height: 180,
      frameId: frame.id,
    });
    const boxB = newElement({
      type: "rectangle",
      x: 200,
      y: 160,
      width: 300,
      height: 180,
      frameId: frame.id,
    });
    // Tiny box with huge multi-line bound text -> must trigger clipped-text
    const tightBox = newElement({
      type: "rectangle",
      x: 700,
      y: 120,
      width: 180,
      height: 44,
      frameId: frame.id,
    });
    const clippedText = {
      ...newTextElement({
        x: 708,
        y: 128,
        text: "Line 1 very verbose\nLine 2 overflows box\nLine 3 clipped badly\nLine 4 invisible",
        fontSize: 22,
        frameId: frame.id,
      }),
      containerId: tightBox.id,
    };
    (tightBox as any).boundElements = [{ id: clippedText.id, type: "text" }];

    // Element overflowing right edge of 1280px frame -> must trigger out-of-frame
    const overflowingBox = newElement({
      type: "rectangle",
      x: 1180,
      y: 500,
      width: 240,
      height: 120,
      frameId: frame.id,
    });

    const report = checkDeckScene([
      boxA,
      boxB,
      tightBox,
      clippedText,
      overflowingBox,
      frame,
    ]);
    expect(report.ok).toBe(false);
    const codes = new Set(report.issues.map((i) => i.code));
    expect(codes.has("overlapping-boxes")).toBe(true);
    expect(codes.has("clipped-text")).toBe(true);
    expect(codes.has("out-of-frame")).toBe(true);
  });

  it("generates a zero-error 'Fly Through Any PR' spatial keynote with Zoom-Dive portals, Magic Move, and headless HTML", () => {
    expect(parseGitHubTarget("https://github.com/nyfeblade/excalideck/pull/42")).toEqual({
      kind: "pr",
      owner: "nyfeblade",
      repo: "excalideck",
      pullNumber: 42,
    });
    expect(parseGitHubTarget("nyfeblade/excalideck#7")).toEqual({
      kind: "pr",
      owner: "nyfeblade",
      repo: "excalideck",
      pullNumber: 7,
    });
    expect(parseGitHubTarget("https://github.com/nyfeblade/excalideck")).toEqual({
      kind: "repo",
      owner: "nyfeblade",
      repo: "excalideck",
      branch: undefined,
    });

    const parsedDiff = parseUnifiedDiff(`diff --git a/src/api/sync.ts b/src/api/sync.ts
index 111..222 100644
--- a/src/api/sync.ts
+++ b/src/api/sync.ts
@@ -10,2 +10,5 @@ export function syncEngine() {
- const slow = true;
+ import { mergeCRDT } from "../core/crdt";
+ export const fastDelta = () => mergeCRDT();`);
    expect(parsedDiff.files).toHaveLength(1);
    expect(parsedDiff.files[0].additions).toBe(2);
    expect(parsedDiff.files[0].deletions).toBe(1);
    expect(parsedDiff.files[0].symbols).toContain("fastDelta");

    let scene: any[] = [];
    const mockApi: any = {
      getSceneElements: () => scene,
      getAppState: () => ({ theme: "light", viewBackgroundColor: "#f5f5fa" }),
      getFiles: () => ({}),
      updateScene: ({ elements }: any) => {
        if (elements) {
          scene = elements;
        }
      },
    };

    const result = generatePRSpatialKeynote(
      mockApi,
      SAMPLE_12_FILE_PR,
      DEFAULT_DECK_SETTINGS,
      "replace",
    );
    expect(result.slideCount).toBeGreaterThanOrEqual(6);
    expect(result.zoomDivePortals).toBeGreaterThanOrEqual(4);
    expect(result.magicMovePairs).toBeGreaterThanOrEqual(4);

    // Every generated slide must pass strict layout & clipping verification with 0 errors!
    const check = checkDeckScene(scene, DEFAULT_DECK_SETTINGS, { strict: true });
    expect(check.summary.errors).toBe(0);
    expect(check.summary.warnings).toBe(0);
    expect(check.ok).toBe(true);

    // Verify Slide 0 module boxes carry real Zoom-Dive portal links pointing to existing module frames
    const slides = resolveSlides(scene, DEFAULT_DECK_SETTINGS);
    const slideIds = new Set(slides.map((s) => s.id));
    const portals = slides[0].elements
      .map((el) => getElementDeckData(el).zoomTargetSlideId)
      .filter((id): id is string => Boolean(id));
    expect(portals.length).toBe(result.zoomDivePortals);
    for (const targetId of portals) {
      expect(slideIds.has(targetId)).toBe(true);
    }

    // Headless SVG + standalone HTML builder produces valid interactive document
    const svg = renderSlideToHeadlessSvg(slides[0], DEFAULT_DECK_SETTINGS);
    expect(svg).toContain("<svg");
    const html = buildStandaloneHtmlDocument(DEFAULT_DECK_SETTINGS.title, [
      { title: slides[0].title, notes: slides[0].data.notes, svg, bg: "#ffffff" },
    ]);
    expect(html).toContain("<!DOCTYPE html>");
    expect(html).toContain(slides[0].title);
  });

  it("imports PowerPoint (.pptx) decks round-trip and unpacks DEFLATE vector shapes, bullets, arrows, tables, images & notes", async () => {
    const tinyPng = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
      0x49, 0x48, 0x44, 0x52,
    ]);

    // 1. Round-trip Excalideck's own OOXML .pptx export!
    const exportedPptx = buildPptxArchive({
      title: "Quarterly Sync",
      aspectRatio: "16:9",
      slides: [
        {
          title: "Executive Overview",
          notes: "Open with Q4 latency wins.\nEmphasize zero downtime.",
          pngBytes: tinyPng,
        },
        {
          title: "Roadmap 2027",
          notes: "Highlight spatial keynote launch.",
          pngBytes: tinyPng,
        },
      ],
    });

    const parsedRoundTrip = await parsePptxBuffer(exportedPptx);
    expect(parsedRoundTrip.title).toBe("Quarterly Sync");
    expect(parsedRoundTrip.aspectRatio).toBe("16:9");
    expect(parsedRoundTrip.slides).toHaveLength(2);
    expect(parsedRoundTrip.slides[0].title).toBe("Executive Overview");
    expect(parsedRoundTrip.slides[0].notes).toContain("Open with Q4 latency wins.");
    expect(parsedRoundTrip.slides[0].images).toHaveLength(1);
    expect(parsedRoundTrip.slides[1].title).toBe("Roadmap 2027");
    expect(parsedRoundTrip.slides[1].notes).toContain("spatial keynote");

    let scene: any[] = [];
    const addedFiles: any[] = [];
    const mockApi: any = {
      getSceneElements: () => scene,
      getAppState: () => ({ theme: "light", viewBackgroundColor: "#f5f5fa" }),
      getFiles: () => Object.fromEntries(addedFiles.map((f) => [f.id, f])),
      addFiles: (fs: any[]) => addedFiles.push(...fs),
      updateScene: ({ elements }: any) => {
        if (elements) {
          scene = elements;
        }
      },
    };

    const rtInsert = insertImportedPptxIntoDeck(
      mockApi,
      parsedRoundTrip,
      DEFAULT_DECK_SETTINGS,
      { mode: "replace", autoAnimate: false },
    );
    expect(rtInsert.slidesImported).toBe(2);
    expect(rtInsert.imagesImported).toBe(2);
    expect(rtInsert.notesImported).toBe(2);
    expect(addedFiles).toHaveLength(2);
    const rtSlides = resolveSlides(scene, DEFAULT_DECK_SETTINGS);
    expect(rtSlides.map((s) => s.title)).toEqual([
      "Executive Overview",
      "Roadmap 2027",
    ]);
    expect(rtSlides[0].data.notes).toContain("Emphasize zero downtime.");

    // 2. Real DEFLATE-compressed vector PPTX (shapes, bullets, theme colors, arrow, table & notes)
    const zlib = await import("node:zlib");
    const encoder = new TextEncoder();
    const buildDeflatedZip = (entries: { name: string; data: Uint8Array | string }[]) => {
      const localParts: Uint8Array[] = [];
      const centralParts: Uint8Array[] = [];
      let offset = 0;
      for (const e of entries) {
        const nameBytes = encoder.encode(e.name);
        const raw = typeof e.data === "string" ? encoder.encode(e.data) : e.data;
        const comp = new Uint8Array(zlib.deflateRawSync(raw));
        const lh = new Uint8Array(30 + nameBytes.length);
        const lv = new DataView(lh.buffer);
        lv.setUint32(0, 0x04034b50, true);
        lv.setUint16(4, 20, true);
        lv.setUint16(8, 8, true); // DEFLATE
        lv.setUint32(18, comp.length, true);
        lv.setUint32(22, raw.length, true);
        lv.setUint16(26, nameBytes.length, true);
        lh.set(nameBytes, 30);

        const ch = new Uint8Array(46 + nameBytes.length);
        const cv = new DataView(ch.buffer);
        cv.setUint32(0, 0x02014b50, true);
        cv.setUint16(4, 20, true);
        cv.setUint16(6, 20, true);
        cv.setUint16(10, 8, true); // DEFLATE
        cv.setUint32(20, comp.length, true);
        cv.setUint32(24, raw.length, true);
        cv.setUint16(28, nameBytes.length, true);
        cv.setUint32(42, offset, true);
        ch.set(nameBytes, 46);

        localParts.push(lh, comp);
        centralParts.push(ch);
        offset += lh.length + comp.length;
      }
      const cdSize = centralParts.reduce((s, p) => s + p.length, 0);
      const eocd = new Uint8Array(22);
      const ev = new DataView(eocd.buffer);
      ev.setUint32(0, 0x06054b50, true);
      ev.setUint16(8, entries.length, true);
      ev.setUint16(10, entries.length, true);
      ev.setUint32(12, cdSize, true);
      ev.setUint32(16, offset, true);
      const out = new Uint8Array(offset + cdSize + 22);
      let c = 0;
      for (const p of [...localParts, ...centralParts, eocd]) {
        out.set(p, c);
        c += p.length;
      }
      return out;
    };

    const vectorPptx = buildDeflatedZip([
      {
        name: "docProps/core.xml",
        data: `<?xml version="1.0"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>Vector Architecture Deck</dc:title><dc:creator>Luke</dc:creator></cp:coreProperties>`,
      },
      {
        name: "ppt/presentation.xml",
        data: `<?xml version="1.0"?><p:presentation xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><p:sldIdLst><p:sldId id="256" r:id="rId1"/></p:sldIdLst><p:sldSz cx="12192000" cy="6858000"/></p:presentation>`,
      },
      {
        name: "ppt/_rels/presentation.xml.rels",
        data: `<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="theme/theme1.xml"/></Relationships>`,
      },
      {
        name: "ppt/theme/theme1.xml",
        data: `<?xml version="1.0"?><a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:themeElements><a:clrScheme name="Custom"><a:dk1><a:srgbClr val="111111"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1><a:accent1><a:srgbClr val="6965DB"/></a:accent1></a:clrScheme></a:themeElements></a:theme>`,
      },
      {
        name: "ppt/slides/_rels/slide1.xml.rels",
        data: `<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdN" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/notesSlide" Target="../notesSlides/notesSlide1.xml"/></Relationships>`,
      },
      {
        name: "ppt/notesSlides/notesSlide1.xml",
        data: `<?xml version="1.0"?><p:notes xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><p:cSld><p:spTree><p:sp><p:nvSpPr><p:nvPr><p:ph type="body"/></p:nvPr></p:nvSpPr><p:txBody><a:p><a:r><a:t>Explain the gateway to worker flow.</a:t></a:r></a:p></p:txBody></p:sp></p:spTree></p:cSld></p:notes>`,
      },
      {
        name: "ppt/slides/slide1.xml",
        data: `<?xml version="1.0"?>
<p:sld xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
  <p:cSld>
    <p:bg><p:bgPr><a:solidFill><a:srgbClr val="1B1C26"/></a:solidFill></p:bgPr></p:bg>
    <p:spTree>
      <p:sp>
        <p:nvSpPr><p:cNvSpPr txBox="1"/><p:nvPr><p:ph type="title"/></p:nvPr></p:nvSpPr>
        <p:spPr><a:xfrm><a:off x="600000" y="350000"/><a:ext cx="9000000" cy="800000"/></a:xfrm></p:spPr>
        <p:txBody><a:p><a:r><a:rPr sz="3600"/><a:t>Edge Sync Architecture</a:t></a:r></a:p></p:txBody>
      </p:sp>
      <p:sp>
        <p:nvSpPr><p:cNvSpPr/><p:nvPr/></p:nvSpPr>
        <p:spPr>
          <a:xfrm><a:off x="600000" y="1600000"/><a:ext cx="2800000" cy="1400000"/></a:xfrm>
          <a:prstGeom prst="roundRect"/>
          <a:solidFill><a:schemeClr val="accent1"/></a:solidFill>
        </p:spPr>
        <p:txBody><a:p><a:pPr algn="ctr"/><a:r><a:rPr sz="2000"/><a:t>API Gateway</a:t></a:r></a:p></p:txBody>
      </p:sp>
      <p:cxnSp>
        <p:spPr>
          <a:xfrm><a:off x="3500000" y="2300000"/><a:ext cx="1400000" cy="0"/></a:xfrm>
          <a:ln w="25400"><a:solidFill><a:srgbClr val="A8A5FF"/></a:solidFill><a:tailEnd type="triangle"/></a:ln>
        </p:spPr>
      </p:cxnSp>
      <p:sp>
        <p:nvSpPr><p:cNvSpPr/><p:nvPr/></p:nvSpPr>
        <p:spPr>
          <a:xfrm><a:off x="5000000" y="1600000"/><a:ext cx="2400000" cy="1400000"/></a:xfrm>
          <a:prstGeom prst="ellipse"/>
          <a:solidFill><a:srgbClr val="2B8A3E"/></a:solidFill>
        </p:spPr>
        <p:txBody><a:p><a:r><a:rPr sz="2000"/><a:t>Worker</a:t></a:r></a:p></p:txBody>
      </p:sp>
      <p:graphicFrame>
        <p:xfrm><a:off x="600000" y="3600000"/><a:ext cx="6800000" cy="2000000"/></p:xfrm>
        <a:graphic><a:graphicData><a:tbl>
          <a:tblGrid><a:gridCol w="3400000"/><a:gridCol w="3400000"/></a:tblGrid>
          <a:tr h="900000"><a:tc><a:txBody><a:p><a:r><a:t>Metric</a:t></a:r></a:p></a:txBody></a:tc><a:tc><a:txBody><a:p><a:r><a:t>Value</a:t></a:r></a:p></a:txBody></a:tc></a:tr>
          <a:tr h="900000"><a:tc><a:txBody><a:p><a:r><a:t>p99 Sync</a:t></a:r></a:p></a:txBody></a:tc><a:tc><a:txBody><a:p><a:r><a:t>18ms</a:t></a:r></a:p></a:txBody></a:tc></a:tr>
        </a:tbl></a:graphicData></a:graphic>
      </p:graphicFrame>
    </p:spTree>
  </p:cSld>
</p:sld>`,
      },
    ]);

    const parsedVec = await parsePptxBuffer(vectorPptx);
    expect(parsedVec.title).toBe("Vector Architecture Deck");
    expect(parsedVec.author).toBe("Luke");
    expect(parsedVec.slides).toHaveLength(1);
    expect(parsedVec.slides[0].title).toBe("Edge Sync Architecture");
    expect(parsedVec.slides[0].backgroundColor).toBe("#1b1c26");
    expect(parsedVec.slides[0].notes).toBe("Explain the gateway to worker flow.");

    scene = [];
    const vecInsert = insertImportedPptxIntoDeck(
      mockApi,
      parsedVec,
      DEFAULT_DECK_SETTINGS,
      {
        mode: "replace",
        autoAnimate: true,
        autoAnimateOptions: {
          style: "editorial-sketch",
          pacing: "click-beats",
          intensity: "light",
        },
      },
    );
    expect(vecInsert.slidesImported).toBe(1);
    const vecSlides = resolveSlides(scene, DEFAULT_DECK_SETTINGS);
    const types = vecSlides[0].elements.map((e) => e.type);
    expect(types).toContain("text");
    expect(types).toContain("rectangle");
    expect(types).toContain("ellipse");
    expect(types).toContain("arrow");
    // 1 title + 1 rounded rect + 1 arrow + 1 ellipse + 4 table cells + bound text labels
    expect(vecSlides[0].elements.filter((e) => e.type === "rectangle").length).toBeGreaterThanOrEqual(5);
  });
});
