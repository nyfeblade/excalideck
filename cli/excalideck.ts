import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

import { setCustomTextMetricsProvider } from "@excalidraw/element";
import type {
  ExcalidrawElement,
  OrderedExcalidrawElement,
} from "@excalidraw/element/types";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

import {
  runAutomaticaAnimator,
  type AutoAnimateIntensity,
  type AutoAnimatePacing,
  type AutoAnimateStyle,
} from "../excalidraw-app/deck/autoAnimator";
import {
  checkDeckScene,
  type DeckCheckReport,
} from "../excalidraw-app/deck/deckChecker";
import {
  arrangeSlidesSpatially,
  resolveSlides,
} from "../excalidraw-app/deck/deckEngine";
import {
  buildExcalideckJsonPayload,
  buildStandaloneHtmlDocument,
} from "../excalidraw-app/deck/exportBuilders";
import { renderSlideToHeadlessSvg } from "../excalidraw-app/deck/headlessSvgRenderer";
import {
  generateDeckFromMarkdown,
  parseMarkdownToSlides,
} from "../excalidraw-app/deck/markdownDeckGenerator";
import {
  SAMPLE_12_FILE_PR,
  fetchGitHubPRData,
  fetchGitHubRepoData,
  generatePRSpatialKeynote,
  parseGitHubTarget,
  parseUnifiedDiff,
  type PRKeynoteInput,
} from "../excalidraw-app/deck/prKeynoteGenerator";
import {
  insertImportedPptxIntoDeck,
  parsePptxBuffer,
} from "../excalidraw-app/deck/pptxImporter";
import { DECK_THEMES, getDeckTheme } from "../excalidraw-app/deck/themes";
import {
  getElementDeckData,
  type DeckSettings,
  type DeckThemeId,
  type SlideAspectRatio,
  type SpatialLayoutPreset,
} from "../excalidraw-app/deck/types";

// ============================================================================
// Headless Text Metrics Provider (zero browser / zero canvas required!)
// ============================================================================

const installHeadlessTextMetrics = () => {
  // Some @excalidraw/element helpers check `window?.DEBUG_FRACTIONAL_INDICES`
  if (typeof (globalThis as any).window === "undefined") {
    (globalThis as any).window = globalThis;
  }
  setCustomTextMetricsProvider({
    getLineWidth(text: string, fontString: string): number {
      const sizeMatch = fontString.match(/(\d+(?:\.\d+)?)px/);
      const fontSize = sizeMatch ? parseFloat(sizeMatch[1]) : 20;
      const isMono = /cascadia|comic shanns|monospace/i.test(fontString);
      const isHand = /excalifont|virgil/i.test(fontString);
      const baseFactor = isMono ? 0.61 : isHand ? 0.56 : 0.54;
      let width = 0;
      for (const ch of text) {
        if (ch === " ") {
          width += fontSize * 0.32;
        } else if ("ilI1.,|:;'!`".includes(ch)) {
          width += fontSize * (isMono ? 0.61 : 0.29);
        } else if ("mwMW@%#&".includes(ch)) {
          width += fontSize * (isMono ? 0.61 : 0.78);
        } else {
          width += fontSize * baseFactor;
        }
      }
      return width;
    },
  });
};

// ============================================================================
// Headless In-Memory Excalidraw API Harness
// ============================================================================

const createHeadlessApi = (theme: "light" | "dark" = "light") => {
  let elements: OrderedExcalidrawElement[] = [];
  let appState: Record<string, any> = {
    theme,
    viewBackgroundColor: "#f5f5fa",
  };
  const files: Record<string, any> = {};

  const api = {
    getSceneElements: () => elements,
    getSceneElementsIncludingDeleted: () => elements,
    getAppState: () => appState,
    getFiles: () => files,
    updateScene: (patch: {
      elements?: readonly ExcalidrawElement[];
      appState?: Record<string, any>;
    }) => {
      if (patch.elements) {
        elements = patch.elements as OrderedExcalidrawElement[];
      }
      if (patch.appState) {
        appState = { ...appState, ...patch.appState };
      }
    },
    addFiles: (newFiles: any[]) => {
      for (const f of newFiles) {
        if (f?.id) {
          files[f.id] = f;
        }
      }
    },
    setToast: () => {},
  } as unknown as ExcalidrawImperativeAPI;

  return {
    api,
    getElements: () => elements,
    getAppState: () => appState,
    getFiles: () => files,
  };
};

// ============================================================================
// Argument Parsing Helpers
// ============================================================================

const DEFAULT_CLI_SETTINGS: DeckSettings = {
  title: "Untitled Excalideck",
  author: "",
  themeId: "sketch-light",
  aspectRatio: "16:9",
  showSlideNumbers: true,
  footerText: "Excalideck",
  defaultTransition: "spatial-swoop",
  defaultDuration: 720,
};

interface ParsedArgs {
  command: string;
  positionals: string[];
  flags: Record<string, string | boolean>;
}

const parseCliArgs = (argv: string[]): ParsedArgs => {
  const [command = "help", ...rest] = argv;
  const positionals: string[] = [];
  const flags: Record<string, string | boolean> = {};

  const booleanFlags = new Set([
    "help",
    "h",
    "json",
    "report-json",
    "strict",
    "check",
    "no-numbers",
    "no-animate",
    "demo",
  ]);

  for (let i = 0; i < rest.length; i++) {
    const token = rest[i];
    if (token.startsWith("--")) {
      const eqIdx = token.indexOf("=");
      if (eqIdx !== -1) {
        flags[token.slice(2, eqIdx)] = token.slice(eqIdx + 1);
      } else {
        const key = token.slice(2);
        if (booleanFlags.has(key)) {
          flags[key] = true;
        } else if (i + 1 < rest.length && !rest[i + 1].startsWith("--")) {
          flags[key] = rest[++i];
        } else {
          flags[key] = true;
        }
      }
    } else if (token.startsWith("-") && token.length === 2) {
      const short = token.slice(1);
      const map: Record<string, string> = {
        o: "out",
        t: "theme",
        f: "format",
        h: "help",
      };
      const mapped = map[short] ?? short;
      if (booleanFlags.has(mapped)) {
        flags[mapped] = true;
      } else if (i + 1 < rest.length) {
        flags[mapped] = rest[++i];
      } else {
        flags[mapped] = true;
      }
    } else {
      positionals.push(token);
    }
  }

  return { command, positionals, flags };
};

const normalizeIntensity = (
  raw: string | boolean | undefined,
): AutoAnimateIntensity | "none" => {
  if (!raw || raw === true) {
    return "balanced";
  }
  const v = String(raw).toLowerCase().trim();
  if (v === "none" || v === "off" || v === "false") {
    return "none";
  }
  if (v === "minimal" || v === "pop" || v === "whole-pop" || v === "whole") {
    return "minimal";
  }
  if (v === "light" || v === "grouped" || v === "grouped-light") {
    return "light";
  }
  if (v === "cinematic" || v === "full" || v === "full-sketch" || v === "sketch") {
    return "cinematic";
  }
  return "balanced";
};

const normalizeStyle = (raw: string | boolean | undefined): AutoAnimateStyle => {
  const v = String(raw || "editorial-sketch").toLowerCase();
  if (v === "whiteboard" || v === "kinetic" || v === "calm") {
    return v;
  }
  return "editorial-sketch";
};

const normalizePacing = (
  raw: string | boolean | undefined,
): AutoAnimatePacing =>
  String(raw || "").toLowerCase() === "auto-cascade"
    ? "auto-cascade"
    : "click-beats";

const normalizeTheme = (raw: string | boolean | undefined): DeckThemeId => {
  const v = String(raw || "sketch-light").toLowerCase() as DeckThemeId;
  return v in DECK_THEMES ? v : "sketch-light";
};

const normalizeAspect = (
  raw: string | boolean | undefined,
): SlideAspectRatio => (String(raw || "") === "4:3" ? "4:3" : "16:9");

const ensureParentDir = (filePath: string) => {
  fs.mkdirSync(path.dirname(path.resolve(filePath)), { recursive: true });
};

const writeOutputs = (opts: {
  elements: readonly OrderedExcalidrawElement[];
  settings: DeckSettings;
  appState?: Record<string, any>;
  files?: Record<string, any>;
  outPath?: string;
  jsonOut?: string;
  htmlOut?: string;
  format?: string;
  defaultStem: string;
}): string[] => {
  const written: string[] = [];
  let targetJson = opts.jsonOut;
  let targetHtml = opts.htmlOut;

  if (!targetJson && !targetHtml) {
    const out = opts.outPath;
    const fmt = (opts.format || "").toLowerCase();
    if (fmt === "both") {
      const stem = out
        ? out.replace(/\.(excalideck\.json|json|html)$/i, "")
        : opts.defaultStem;
      targetJson = `${stem}.excalideck.json`;
      targetHtml = `${stem}.html`;
    } else if (fmt === "html" || (out && /\.html?$/i.test(out))) {
      targetHtml = out || `${opts.defaultStem}.html`;
    } else {
      targetJson = out || `${opts.defaultStem}.excalideck.json`;
    }
  }

  if (targetJson) {
    const payload = buildExcalideckJsonPayload(opts.elements, opts.settings, {
      appState: opts.appState,
      files: opts.files,
    });
    ensureParentDir(targetJson);
    fs.writeFileSync(targetJson, JSON.stringify(payload, null, 2), "utf8");
    written.push(path.resolve(targetJson));
  }

  if (targetHtml) {
    const slides = resolveSlides(opts.elements, opts.settings).filter(
      (s) => !s.data.skip,
    );
    const theme = getDeckTheme(opts.settings.themeId);
    const htmlSlides = slides.map((s) => ({
      title: s.title,
      notes: s.data.notes || "",
      svg: renderSlideToHeadlessSvg(s, opts.settings, opts.files),
      bg: s.data.backgroundColor || theme.slideBg,
    }));
    const html = buildStandaloneHtmlDocument(opts.settings.title, htmlSlides);
    ensureParentDir(targetHtml);
    fs.writeFileSync(targetHtml, html, "utf8");
    written.push(path.resolve(targetHtml));
  }

  return written;
};

const printCheckReportHuman = (report: DeckCheckReport, label: string) => {
  const badge = report.ok ? "PASS" : "FAIL";
  console.log(
    `\n[Excalideck Check: ${badge}] ${label} — ${report.summary.slides} slides, ${report.summary.elements} elements`,
  );
  console.log(
    `  Errors: ${report.summary.errors}  Warnings: ${report.summary.warnings}  Info: ${report.summary.infos}`,
  );
  if (report.issues.length === 0) {
    console.log("  No overlapping boxes, clipped text, or framing issues detected.");
    return;
  }
  console.log("");
  for (const issue of report.issues) {
    const sev = issue.severity.toUpperCase().padEnd(7);
    const loc =
      issue.slideIndex >= 0
        ? `Slide ${issue.slideIndex + 1} (${issue.slideTitle})`
        : "Deck";
    console.log(`  ${sev} [${issue.code}] ${loc}`);
    console.log(`          ${issue.message}`);
    console.log(`          Fix: ${issue.suggestion}`);
  }
};

// ============================================================================
// Commands: build, check, pr, inspect
// ============================================================================

const runImportPptxCommand = async (parsed: ParsedArgs) => {
  const inputPath = parsed.positionals[0];
  if (!inputPath) {
    console.error(
      "Usage: excalideck import <deck.pptx> [-o out.excalideck.json|out.html] [--animate light|balanced|none] [--check]",
    );
    process.exit(1);
  }
  const absIn = path.resolve(inputPath);
  if (!fs.existsSync(absIn)) {
    console.error(`Input file not found: ${absIn}`);
    process.exit(1);
  }

  const rawBytes = new Uint8Array(fs.readFileSync(absIn));
  const stem = path.basename(absIn).replace(/\.pptx$/i, "");
  const parsedPptx = await parsePptxBuffer(rawBytes, stem);

  const themeId = normalizeTheme(parsed.flags.theme);
  const title =
    typeof parsed.flags.title === "string"
      ? parsed.flags.title
      : parsedPptx.title || stem;
  const settings: DeckSettings = {
    ...DEFAULT_CLI_SETTINGS,
    title,
    author:
      typeof parsed.flags.author === "string"
        ? parsed.flags.author
        : parsedPptx.author,
    themeId,
    aspectRatio: parsedPptx.aspectRatio,
    showSlideNumbers: !parsed.flags["no-numbers"],
    footerText:
      typeof parsed.flags.footer === "string"
        ? parsed.flags.footer
        : DEFAULT_CLI_SETTINGS.footerText,
  };

  const theme = getDeckTheme(themeId);
  const harness = createHeadlessApi(theme.editorTheme);
  const intensity = parsed.flags["no-animate"]
    ? "none"
    : parsed.flags.animate !== undefined
    ? normalizeIntensity(parsed.flags.animate)
    : "none";

  const result = insertImportedPptxIntoDeck(harness.api, parsedPptx, settings, {
    mode: "replace",
    autoAnimate: intensity !== "none",
    autoAnimateOptions:
      intensity !== "none"
        ? {
            style: normalizeStyle(parsed.flags.style),
            pacing: normalizePacing(parsed.flags.pacing),
            intensity,
            choreographTransitions: true,
          }
        : undefined,
  });

  if (typeof parsed.flags.layout === "string") {
    const layout = parsed.flags.layout.toLowerCase() as SpatialLayoutPreset;
    if (["strip", "grid", "spiral", "diagonal"].includes(layout)) {
      arrangeSlidesSpatially(harness.api, layout, settings);
    }
  }

  const elements = harness.getElements();
  const checkReport = checkDeckScene(elements, settings, {
    strict: Boolean(parsed.flags.strict),
  });

  const written = writeOutputs({
    elements,
    settings,
    appState: harness.getAppState(),
    files: harness.getFiles(),
    outPath: typeof parsed.flags.out === "string" ? parsed.flags.out : undefined,
    jsonOut:
      typeof parsed.flags["json-out"] === "string"
        ? parsed.flags["json-out"]
        : undefined,
    htmlOut:
      typeof parsed.flags["html-out"] === "string"
        ? parsed.flags["html-out"]
        : undefined,
    format:
      typeof parsed.flags.format === "string" ? parsed.flags.format : undefined,
    defaultStem: path.join(path.dirname(absIn), stem),
  });

  if (parsed.flags["report-json"] || parsed.flags.json) {
    console.log(
      JSON.stringify(
        {
          ok: parsed.flags.check || parsed.flags.strict ? checkReport.ok : true,
          title: settings.title,
          ...result,
          outputs: written,
          check: checkReport,
        },
        null,
        2,
      ),
    );
  } else {
    console.log(
      `Imported PowerPoint "${settings.title}" (${result.slidesImported} slides, ${result.elementsImported} elements, ${result.imagesImported} images, ${result.notesImported} notes, aspect=${result.aspectRatio})`,
    );
    for (const file of written) {
      console.log(`  -> ${file}`);
    }
    if (parsed.flags.check || parsed.flags.strict || checkReport.summary.errors > 0) {
      printCheckReportHuman(checkReport, path.basename(absIn));
    }
  }

  if ((parsed.flags.check || parsed.flags.strict) && !checkReport.ok) {
    process.exit(1);
  }
};

const runBuildCommand = async (parsed: ParsedArgs) => {
  const inputPath = parsed.positionals[0];
  if (!inputPath) {
    console.error("Usage: excalideck build <input.md | input.pptx> [-o out.excalideck.json|out.html] [options]");
    process.exit(1);
  }
  if (/\.pptx$/i.test(inputPath)) {
    await runImportPptxCommand(parsed);
    return;
  }
  const absIn = path.resolve(inputPath);
  if (!fs.existsSync(absIn)) {
    console.error(`Input file not found: ${absIn}`);
    process.exit(1);
  }

  const markdown = fs.readFileSync(absIn, "utf8");
  const parsedSlides = parseMarkdownToSlides(markdown);
  const stem = path.basename(absIn).replace(/\.[^.]+$/, "");
  const title =
    typeof parsed.flags.title === "string"
      ? parsed.flags.title
      : parsedSlides[0]?.title || stem;

  const themeId = normalizeTheme(parsed.flags.theme);
  const settings: DeckSettings = {
    ...DEFAULT_CLI_SETTINGS,
    title,
    author: typeof parsed.flags.author === "string" ? parsed.flags.author : "",
    themeId,
    aspectRatio: normalizeAspect(parsed.flags.aspect),
    showSlideNumbers: !parsed.flags["no-numbers"],
    footerText:
      typeof parsed.flags.footer === "string"
        ? parsed.flags.footer
        : DEFAULT_CLI_SETTINGS.footerText,
  };

  const theme = getDeckTheme(themeId);
  const harness = createHeadlessApi(theme.editorTheme);
  const slideCount = generateDeckFromMarkdown(
    harness.api,
    markdown,
    settings,
    "replace",
  );

  if (typeof parsed.flags.layout === "string") {
    const layout = parsed.flags.layout.toLowerCase() as SpatialLayoutPreset;
    if (["strip", "grid", "spiral", "diagonal"].includes(layout)) {
      arrangeSlidesSpatially(harness.api, layout, settings);
    }
  }

  let autoReport = null;
  const intensity = parsed.flags["no-animate"]
    ? "none"
    : normalizeIntensity(parsed.flags.animate);
  if (intensity !== "none" && slideCount > 0) {
    autoReport = runAutomaticaAnimator(harness.api, settings, {
      style: normalizeStyle(parsed.flags.style),
      pacing: normalizePacing(parsed.flags.pacing),
      intensity,
      choreographTransitions: true,
    });
  }

  const elements = harness.getElements();
  const checkReport = checkDeckScene(elements, settings, {
    strict: Boolean(parsed.flags.strict),
  });

  const written = writeOutputs({
    elements,
    settings,
    appState: harness.getAppState(),
    files: harness.getFiles(),
    outPath: typeof parsed.flags.out === "string" ? parsed.flags.out : undefined,
    jsonOut:
      typeof parsed.flags["json-out"] === "string"
        ? parsed.flags["json-out"]
        : undefined,
    htmlOut:
      typeof parsed.flags["html-out"] === "string"
        ? parsed.flags["html-out"]
        : undefined,
    format:
      typeof parsed.flags.format === "string" ? parsed.flags.format : undefined,
    defaultStem: path.join(path.dirname(absIn), stem),
  });

  if (parsed.flags["report-json"] || parsed.flags.json) {
    console.log(
      JSON.stringify(
        {
          ok: parsed.flags.check || parsed.flags.strict ? checkReport.ok : true,
          title: settings.title,
          theme: settings.themeId,
          slides: slideCount,
          elements: elements.length,
          outputs: written,
          automatica: autoReport,
          check: checkReport,
        },
        null,
        2,
      ),
    );
  } else {
    console.log(
      `Built Excalideck "${settings.title}" (${slideCount} slides, theme=${settings.themeId}, animate=${intensity})`,
    );
    for (const file of written) {
      console.log(`  -> ${file}`);
    }
    if (parsed.flags.check || parsed.flags.strict || checkReport.summary.errors > 0) {
      printCheckReportHuman(checkReport, path.basename(absIn));
    }
  }

  if ((parsed.flags.check || parsed.flags.strict) && !checkReport.ok) {
    process.exit(1);
  }
};

const runCheckCommand = async (parsed: ParsedArgs) => {
  const inputPath = parsed.positionals[0];
  if (!inputPath) {
    console.error("Usage: excalideck check <deck.excalideck.json | deck.md | deck.pptx> [--strict] [--json]");
    process.exit(1);
  }
  const absIn = path.resolve(inputPath);
  if (!fs.existsSync(absIn)) {
    console.error(`Input file not found: ${absIn}`);
    process.exit(1);
  }

  let elements: ExcalidrawElement[] = [];
  let settings: DeckSettings = {
    ...DEFAULT_CLI_SETTINGS,
    themeId: normalizeTheme(parsed.flags.theme),
    aspectRatio: normalizeAspect(parsed.flags.aspect),
  };

  if (/\.pptx$/i.test(absIn)) {
    const parsedPptx = await parsePptxBuffer(
      new Uint8Array(fs.readFileSync(absIn)),
      path.basename(absIn).replace(/\.pptx$/i, ""),
    );
    settings = {
      ...settings,
      title: parsedPptx.title,
      aspectRatio: parsedPptx.aspectRatio,
    };
    const harness = createHeadlessApi(getDeckTheme(settings.themeId).editorTheme);
    insertImportedPptxIntoDeck(harness.api, parsedPptx, settings, {
      mode: "replace",
      autoAnimate: false,
    });
    elements = harness.getElements();
  } else if (/\.md$/i.test(absIn)) {
    const rawText = fs.readFileSync(absIn, "utf8");
    const harness = createHeadlessApi(getDeckTheme(settings.themeId).editorTheme);
    generateDeckFromMarkdown(harness.api, rawText, settings, "replace");
    elements = harness.getElements();
  } else {
    const rawText = fs.readFileSync(absIn, "utf8");
    const json = JSON.parse(rawText);
    if (!Array.isArray(json.elements)) {
      console.error("Invalid Excalideck JSON: missing `elements` array.");
      process.exit(1);
    }
    elements = json.elements;
    if (json.excalideck?.settings) {
      settings = { ...settings, ...json.excalideck.settings };
    }
  }

  const report = checkDeckScene(elements, settings, {
    strict: Boolean(parsed.flags.strict),
  });

  if (parsed.flags.json || parsed.flags["report-json"]) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    printCheckReportHuman(report, path.basename(absIn));
  }

  if (!report.ok) {
    process.exit(1);
  }
};

const runPRCommand = async (parsed: ParsedArgs) => {
  const targetArg = parsed.positionals[0];
  const gitRange =
    typeof parsed.flags.git === "string" ? parsed.flags.git : undefined;
  const token =
    typeof parsed.flags.token === "string"
      ? parsed.flags.token
      : process.env.GITHUB_TOKEN || process.env.GH_TOKEN;

  let prInput: PRKeynoteInput;
  let defaultStem = "pr-flight";

  if (parsed.flags.demo) {
    prInput = SAMPLE_12_FILE_PR;
    defaultStem = "sample-pr-flight";
  } else if (gitRange) {
    const diffOut = execFileSync("git", ["diff", gitRange], {
      encoding: "utf8",
      maxBuffer: 25 * 1024 * 1024,
    });
    prInput = parseUnifiedDiff(diffOut, {
      title:
        typeof parsed.flags.title === "string"
          ? parsed.flags.title
          : `PR Flight (${gitRange})`,
      baseBranch: gitRange.split("..")[0] || "main",
      headBranch: gitRange.split("..")[1] || "HEAD",
    });
    defaultStem = `pr-${gitRange.replace(/[^a-z0-9-_]+/gi, "-")}`;
  } else if (targetArg && fs.existsSync(path.resolve(targetArg))) {
    const absPatch = path.resolve(targetArg);
    const diffText = fs.readFileSync(absPatch, "utf8");
    prInput = parseUnifiedDiff(diffText, {
      title:
        typeof parsed.flags.title === "string"
          ? parsed.flags.title
          : path.basename(absPatch).replace(/\.[^.]+$/, ""),
    });
    defaultStem = path.join(
      path.dirname(absPatch),
      path.basename(absPatch).replace(/\.[^.]+$/, ""),
    );
  } else if (targetArg) {
    const gh = parseGitHubTarget(targetArg);
    if (!gh) {
      console.error(
        `Could not parse "${targetArg}". Pass a GitHub PR URL, owner/repo#123, repo URL, local .patch file, --git main..HEAD, or --demo.`,
      );
      process.exit(1);
    }
    if (gh.kind === "pr") {
      prInput = await fetchGitHubPRData(gh.owner, gh.repo, gh.pullNumber, token);
      defaultStem = `${gh.repo}-pr-${gh.pullNumber}`;
    } else {
      prInput = await fetchGitHubRepoData(gh.owner, gh.repo, gh.branch, token);
      defaultStem = `${gh.repo}-architecture`;
    }
  } else {
    console.error(
      "Usage: excalideck pr <github-pr-url | owner/repo#123 | diff.patch | --git main..HEAD | --demo> [-o out.excalideck.json]",
    );
    process.exit(1);
  }

  const themeId = normalizeTheme(parsed.flags.theme);
  const settings: DeckSettings = {
    ...DEFAULT_CLI_SETTINGS,
    title:
      typeof parsed.flags.title === "string" ? parsed.flags.title : prInput.title,
    themeId,
    aspectRatio: normalizeAspect(parsed.flags.aspect),
    showSlideNumbers: !parsed.flags["no-numbers"],
    footerText:
      typeof parsed.flags.footer === "string"
        ? parsed.flags.footer
        : prInput.repoName || "Excalideck PR Flight",
  };

  const harness = createHeadlessApi(getDeckTheme(themeId).editorTheme);
  const result = generatePRSpatialKeynote(
    harness.api,
    prInput,
    settings,
    "replace",
  );
  const elements = harness.getElements();
  const checkReport = checkDeckScene(elements, settings, {
    strict: Boolean(parsed.flags.strict),
  });

  const written = writeOutputs({
    elements,
    settings,
    appState: harness.getAppState(),
    files: harness.getFiles(),
    outPath: typeof parsed.flags.out === "string" ? parsed.flags.out : undefined,
    jsonOut:
      typeof parsed.flags["json-out"] === "string"
        ? parsed.flags["json-out"]
        : undefined,
    htmlOut:
      typeof parsed.flags["html-out"] === "string"
        ? parsed.flags["html-out"]
        : undefined,
    format:
      typeof parsed.flags.format === "string" ? parsed.flags.format : undefined,
    defaultStem,
  });

  if (parsed.flags.json || parsed.flags["report-json"]) {
    console.log(
      JSON.stringify(
        {
          ok: parsed.flags.check || parsed.flags.strict ? checkReport.ok : true,
          title: settings.title,
          ...result,
          outputs: written,
          check: checkReport,
        },
        null,
        2,
      ),
    );
  } else {
    console.log(
      `Built PR Spatial Keynote "${settings.title}" (${result.slideCount} slides, ${result.fileCount} files, +${result.additions}/-${result.deletions}, ${result.zoomDivePortals} Zoom-Dive portals, ${result.magicMovePairs} Magic Move links)`,
    );
    for (const file of written) {
      console.log(`  -> ${file}`);
    }
    if (parsed.flags.check || parsed.flags.strict || checkReport.summary.errors > 0) {
      printCheckReportHuman(checkReport, settings.title);
    }
  }

  if ((parsed.flags.check || parsed.flags.strict) && !checkReport.ok) {
    process.exit(1);
  }
};

const runInspectCommand = (parsed: ParsedArgs) => {
  const inputPath = parsed.positionals[0];
  if (!inputPath) {
    console.error("Usage: excalideck inspect <deck.excalideck.json> [--json]");
    process.exit(1);
  }
  const absIn = path.resolve(inputPath);
  const raw = JSON.parse(fs.readFileSync(absIn, "utf8"));
  const settings: DeckSettings = {
    ...DEFAULT_CLI_SETTINGS,
    ...(raw.excalideck?.settings ?? {}),
  };
  const slides = resolveSlides(raw.elements || [], settings);

  const summary = {
    title: settings.title,
    themeId: settings.themeId,
    aspectRatio: settings.aspectRatio,
    slideCount: slides.length,
    slides: slides.map((s) => {
      const portals = s.elements
        .map((el) => getElementDeckData(el).zoomTargetSlideId)
        .filter((id): id is string => Boolean(id));
      const magicIds = s.elements
        .map((el) => getElementDeckData(el).magicId)
        .filter((id): id is string => Boolean(id));
      return {
        index: s.index,
        id: s.id,
        title: s.title,
        transition: s.data.transition,
        maxStep: s.maxStep,
        elementCount: s.elements.filter((e) => !getElementDeckData(e).isMasterElement)
          .length,
        magicMoveCount: magicIds.length,
        zoomDivePortalTargets: portals,
        notes: s.data.notes,
      };
    }),
  };

  if (parsed.flags.json) {
    console.log(JSON.stringify(summary, null, 2));
    return;
  }

  console.log(
    `Deck: ${summary.title} (${summary.slideCount} slides · ${summary.themeId} · ${summary.aspectRatio})`,
  );
  for (const s of summary.slides) {
    const extras = [
      s.transition,
      s.maxStep > 0 ? `${s.maxStep} steps` : "0 steps",
      s.magicMoveCount > 0 ? `${s.magicMoveCount} magicId` : null,
      s.zoomDivePortalTargets.length > 0
        ? `${s.zoomDivePortalTargets.length} zoom-dive`
        : null,
    ]
      .filter(Boolean)
      .join(" · ");
    console.log(`  ${s.index + 1}. ${s.title}  [${extras}]`);
  }
};

const printHelp = () => {
  console.log(`Excalideck Headless CLI — Build, verify, and ship spatial decks without a browser

USAGE
  excalideck build <deck.md|deck.pptx>       Build .excalideck.json and/or standalone .html from Markdown, Mermaid, or PowerPoint
  excalideck import <deck.pptx> [options]    Convert PowerPoint (.pptx) slides, shapes, text, images & notes to Excalideck
  excalideck check <json|md|pptx>            Flag overlapping boxes, clipped text, out-of-frame elements & step gaps
  excalideck pr <url|patch|--git|--demo>     Generate a "Fly Through Any PR" spatial keynote with Zoom-Dive & Magic Move
  excalideck inspect <deck.excalideck.json>  Print slide order, transitions, build steps, portals & notes

COMMON OPTIONS
  -o, --out <path>           Output path (.excalideck.json or .html inferred from extension)
  --json-out <path>          Explicit .excalideck.json output path (combine with --html-out for both)
  --html-out <path>          Explicit standalone .html output path
  -f, --format <json|html|both>
  --title <string>           Deck title override
  -t, --theme <id>           sketch-light | midnight-ink | warm-paper | blueprint | chalkboard | swiss-mono
  --aspect <16:9|4:3>        Slide aspect ratio (default: 16:9)
  --animate <weight>         minimal (pop) | light | balanced | cinematic (full) | none (default: balanced)
  --style <style>            editorial-sketch | whiteboard | kinetic | calm
  --pacing <pacing>          click-beats | auto-cascade
  --layout <preset>          grid | strip | spiral | diagonal
  --check                    Run layout & clipping verification after build (exit 1 on errors)
  --strict                   Fail with exit code 1 on warnings as well as errors
  --json, --report-json      Emit machine-readable JSON report to stdout
  --git <range>              (pr) Read local diff via \`git diff <range>\` (e.g. main..HEAD)
  --demo                     (pr) Build the built-in 12-file PR spatial flight demo
`);
};

const main = async () => {
  installHeadlessTextMetrics();
  const parsed = parseCliArgs(process.argv.slice(2));

  if (
    parsed.flags.help ||
    parsed.command === "help" ||
    parsed.command === "--help" ||
    parsed.command === "-h"
  ) {
    printHelp();
    return;
  }

  switch (parsed.command) {
    case "build":
      await runBuildCommand(parsed);
      break;
    case "import":
      await runImportPptxCommand(parsed);
      break;
    case "check":
      await runCheckCommand(parsed);
      break;
    case "pr":
      await runPRCommand(parsed);
      break;
    case "inspect":
      runInspectCommand(parsed);
      break;
    default:
      console.error(`Unknown command: ${parsed.command}\n`);
      printHelp();
      process.exit(1);
  }
  process.exit(0);
};

main().catch((err) => {
  console.error(err?.message || err);
  process.exit(1);
});
