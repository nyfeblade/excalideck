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
import { resolveSlides } from "../deckEngine";
import { DEFAULT_DECK_SETTINGS } from "../store";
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
});
