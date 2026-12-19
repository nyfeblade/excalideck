import { FONT_FAMILY, randomId } from "@excalidraw/common";
import {
  convertToExcalidrawElements,
  newFrameElement,
  syncInvalidIndices,
} from "@excalidraw/element";
import { CaptureUpdateAction } from "@excalidraw/history";

import type {
  ExcalidrawElement,
  OrderedExcalidrawElement,
} from "@excalidraw/element/types";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

import { applyThemeAndMasterToDeck } from "./deckEngine";
import { getDeckTheme } from "./themes";
import {
  DEFAULT_SLIDE_DATA,
  SLIDE_DIMENSIONS,
  type DeckSettings,
  type ElementDeckCustomData,
  type SlideCustomData,
} from "./types";

export type PRFileStatus = "added" | "modified" | "removed" | "renamed";

export interface PRChangedFile {
  path: string;
  status: PRFileStatus;
  additions: number;
  deletions: number;
  patch?: string;
  symbols?: string[];
  imports?: string[];
}

export interface PRKeynoteInput {
  kind: "pr" | "repo" | "diff";
  title: string;
  subtitle?: string;
  repoName?: string;
  pullNumber?: number;
  author?: string;
  baseBranch?: string;
  headBranch?: string;
  url?: string;
  files: PRChangedFile[];
}

export interface PRModuleCluster {
  key: string;
  label: string;
  files: PRChangedFile[];
  additions: number;
  deletions: number;
  addedCount: number;
  modifiedCount: number;
  removedCount: number;
  symbols: string[];
  hasNewFiles: boolean;
  isAllRemoved: boolean;
  isAllAdded: boolean;
}

export interface PRKeynoteBuildResult {
  slideCount: number;
  moduleCount: number;
  fileCount: number;
  additions: number;
  deletions: number;
  magicMovePairs: number;
  zoomDivePortals: number;
}

export type ParsedGitHubTarget =
  | { kind: "pr"; owner: string; repo: string; pullNumber: number }
  | { kind: "repo"; owner: string; repo: string; branch?: string };

const deckMeta = (data: ElementDeckCustomData) => ({
  customData: { excalideck: data },
});

const truncate = (text: string, max: number): string => {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length <= max ? clean : `${clean.slice(0, Math.max(1, max - 1))}…`;
};

const shortFileName = (path: string): string => {
  const parts = path.split("/").filter(Boolean);
  if (parts.length <= 2) {
    return path;
  }
  return `${parts[parts.length - 2]}/${parts[parts.length - 1]}`;
};

/**
 * Parses a GitHub PR URL, GitHub repo URL, or `owner/repo#123` shorthand.
 */
export const parseGitHubTarget = (input: string): ParsedGitHubTarget | null => {
  const trimmed = input.trim();
  if (!trimmed) {
    return null;
  }

  // Shorthand: owner/repo#123
  const shorthandPr = trimmed.match(/^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)#(\d+)$/);
  if (shorthandPr) {
    return {
      kind: "pr",
      owner: shorthandPr[1],
      repo: shorthandPr[2],
      pullNumber: parseInt(shorthandPr[3], 10),
    };
  }

  // Full PR URL: https://github.com/owner/repo/pull/123(/files)?
  const prUrl = trimmed.match(
    /github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)\/pull\/(\d+)/i,
  );
  if (prUrl) {
    return {
      kind: "pr",
      owner: prUrl[1],
      repo: prUrl[2].replace(/\.git$/, ""),
      pullNumber: parseInt(prUrl[3], 10),
    };
  }

  // Repo URL: https://github.com/owner/repo(/tree/branch)?
  const repoUrl = trimmed.match(
    /github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)(?:\/tree\/([^/?#]+))?/i,
  );
  if (repoUrl) {
    return {
      kind: "repo",
      owner: repoUrl[1],
      repo: repoUrl[2].replace(/\.git$/, ""),
      branch: repoUrl[3],
    };
  }

  // Shorthand: owner/repo
  const shorthandRepo = trimmed.match(/^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/);
  if (shorthandRepo) {
    return {
      kind: "repo",
      owner: shorthandRepo[1],
      repo: shorthandRepo[2],
    };
  }

  return null;
};

/**
 * Extracts touched symbols and import targets from a unified diff patch string.
 */
export const analyzePatchMetadata = (
  patch?: string,
): { symbols: string[]; imports: string[]; snippetLines: string[] } => {
  if (!patch) {
    return { symbols: [], imports: [], snippetLines: [] };
  }
  const symbols = new Set<string>();
  const imports = new Set<string>();
  const addedOrRemoved: string[] = [];

  for (const line of patch.replace(/\r\n/g, "\n").split("\n")) {
    // Hunk header context: @@ -10,5 +12,8 @@ export function foo()
    const hunkMatch = line.match(/^@@[^@]+@@\s*(.+)$/);
    if (hunkMatch) {
      const ctx = hunkMatch[1].trim();
      const fnMatch = ctx.match(
        /(?:export\s+)?(?:async\s+)?(?:function|class|interface|type|const|def|func|fn|struct)\s+([A-Za-z_][A-Za-z0-9_]*)/,
      );
      if (fnMatch) {
        symbols.add(fnMatch[1]);
      }
      continue;
    }

    if (line.startsWith("+") && !line.startsWith("+++")) {
      const body = line.slice(1);
      const decl = body.match(
        /^\s*(?:export\s+)?(?:async\s+)?(?:function|class|interface|type|const|let|def|func|fn|struct)\s+([A-Za-z_][A-Za-z0-9_]*)/,
      );
      if (decl && decl[1].length > 2) {
        symbols.add(decl[1]);
      }
      const imp = body.match(/(?:from\s+["']([^"']+)["']|require\(["']([^"']+)["']\))/);
      if (imp) {
        imports.add(imp[1] || imp[2]);
      }
      if (body.trim() && addedOrRemoved.length < 14) {
        addedOrRemoved.push(`+ ${truncate(body.trimEnd(), 54)}`);
      }
    } else if (line.startsWith("-") && !line.startsWith("---")) {
      const body = line.slice(1);
      if (body.trim() && addedOrRemoved.length < 14) {
        addedOrRemoved.push(`- ${truncate(body.trimEnd(), 54)}`);
      }
    }
  }

  return {
    symbols: [...symbols].slice(0, 6),
    imports: [...imports].slice(0, 8),
    snippetLines: addedOrRemoved.slice(0, 11),
  };
};

/**
 * Parses raw `git diff` / unified diff output into structured PRChangedFile items.
 * Works 100% offline with zero network calls!
 */
export const parseUnifiedDiff = (
  diffText: string,
  meta?: Partial<Omit<PRKeynoteInput, "files">>,
): PRKeynoteInput => {
  const normalized = diffText.replace(/\r\n/g, "\n").trim();
  const files: PRChangedFile[] = [];

  // Split by `diff --git` sections
  const sections = normalized.split(/^diff --git /m).filter((s) => s.trim());

  if (sections.length > 0 && normalized.includes("diff --git ")) {
    for (const sec of sections) {
      const lines = sec.split("\n");
      const header = lines[0] ?? "";
      const pathMatch = header.match(/a\/(.+?)\s+b\/(.+)$/);
      const path = (pathMatch?.[2] || pathMatch?.[1] || "unknown").trim();

      let status: PRFileStatus = "modified";
      if (sec.includes("\nnew file mode ")) {
        status = "added";
      } else if (sec.includes("\ndeleted file mode ")) {
        status = "removed";
      } else if (sec.includes("\nrename to ")) {
        status = "renamed";
      }

      let additions = 0;
      let deletions = 0;
      const patchLines: string[] = [];
      let inHunk = false;

      for (const line of lines.slice(1)) {
        if (line.startsWith("@@ ")) {
          inHunk = true;
          patchLines.push(line);
          continue;
        }
        if (inHunk) {
          patchLines.push(line);
          if (line.startsWith("+") && !line.startsWith("+++")) {
            additions++;
          } else if (line.startsWith("-") && !line.startsWith("---")) {
            deletions++;
          }
        }
      }

      const patch = patchLines.join("\n");
      const analyzed = analyzePatchMetadata(patch);
      files.push({
        path,
        status,
        additions,
        deletions,
        patch,
        symbols: analyzed.symbols,
        imports: analyzed.imports,
      });
    }
  } else {
    // Fallback: parse `git diff --stat` or `git status --short` lines
    for (const line of normalized.split("\n")) {
      const statMatch = line.match(/^\s*([^\s|]+)\s*\|\s*(\d+)\s*([+-]*)/);
      if (statMatch) {
        const path = statMatch[1].trim();
        const total = parseInt(statMatch[2], 10);
        const marks = statMatch[3] || "";
        const plus = (marks.match(/\+/g) || []).length;
        const minus = (marks.match(/-/g) || []).length;
        const ratio = plus + minus > 0 ? plus / (plus + minus) : 0.7;
        const additions = Math.round(total * ratio);
        const deletions = Math.max(0, total - additions);
        files.push({
          path,
          status: deletions === 0 ? "added" : additions === 0 ? "removed" : "modified",
          additions,
          deletions,
        });
      }
    }
  }

  return {
    kind: meta?.kind ?? "diff",
    title: meta?.title ?? `PR Walkthrough (${files.length} files)`,
    subtitle:
      meta?.subtitle ??
      "Spatial architecture flight generated from unified git diff",
    repoName: meta?.repoName,
    pullNumber: meta?.pullNumber,
    author: meta?.author,
    baseBranch: meta?.baseBranch ?? "main",
    headBranch: meta?.headBranch,
    url: meta?.url,
    files,
  };
};

/**
 * Fetches live PR metadata & changed files from the GitHub REST API.
 */
export const fetchGitHubPRData = async (
  owner: string,
  repo: string,
  pullNumber: number,
  token?: string,
): Promise<PRKeynoteInput> => {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
  };
  if (token?.trim()) {
    headers.Authorization = `Bearer ${token.trim()}`;
  }

  const [prRes, filesRes] = await Promise.all([
    fetch(`https://api.github.com/repos/${owner}/${repo}/pulls/${pullNumber}`, {
      headers,
    }),
    fetch(
      `https://api.github.com/repos/${owner}/${repo}/pulls/${pullNumber}/files?per_page=100`,
      { headers },
    ),
  ]);

  if (!prRes.ok) {
    throw new Error(
      `GitHub PR fetch failed (${prRes.status}): check repo visibility or supply a GitHub token.`,
    );
  }
  if (!filesRes.ok) {
    throw new Error(`GitHub PR files fetch failed (${filesRes.status}).`);
  }

  const pr = await prRes.json();
  const rawFiles: any[] = await filesRes.json();

  const files: PRChangedFile[] = rawFiles.map((f) => {
    const patch = typeof f.patch === "string" ? f.patch : undefined;
    const analyzed = analyzePatchMetadata(patch);
    const status: PRFileStatus =
      f.status === "added" ||
      f.status === "removed" ||
      f.status === "renamed"
        ? f.status
        : "modified";
    return {
      path: String(f.filename || ""),
      status,
      additions: Number(f.additions || 0),
      deletions: Number(f.deletions || 0),
      patch,
      symbols: analyzed.symbols,
      imports: analyzed.imports,
    };
  });

  return {
    kind: "pr",
    title: String(pr.title || `PR #${pullNumber}`),
    subtitle: `${owner}/${repo} · ${pr.base?.ref || "main"} ← ${
      pr.head?.ref || "feature"
    } · by @${pr.user?.login || "author"}`,
    repoName: `${owner}/${repo}`,
    pullNumber,
    author: pr.user?.login,
    baseBranch: pr.base?.ref,
    headBranch: pr.head?.ref,
    url: pr.html_url || `https://github.com/${owner}/${repo}/pull/${pullNumber}`,
    files,
  };
};

/**
 * Fetches a GitHub repository's top-level architecture tree to build a live codebase flight.
 */
export const fetchGitHubRepoData = async (
  owner: string,
  repo: string,
  branch?: string,
  token?: string,
): Promise<PRKeynoteInput> => {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
  };
  if (token?.trim()) {
    headers.Authorization = `Bearer ${token.trim()}`;
  }

  const repoRes = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
    headers,
  });
  if (!repoRes.ok) {
    throw new Error(`GitHub repo fetch failed (${repoRes.status}).`);
  }
  const repoInfo = await repoRes.json();
  const targetBranch = branch || repoInfo.default_branch || "main";

  const treeRes = await fetch(
    `https://api.github.com/repos/${owner}/${repo}/git/trees/${encodeURIComponent(
      targetBranch,
    )}?recursive=1`,
    { headers },
  );
  if (!treeRes.ok) {
    throw new Error(`GitHub tree fetch failed (${treeRes.status}).`);
  }
  const treeJson = await treeRes.json();
  const blobs: any[] = (treeJson.tree || []).filter(
    (entry: any) =>
      entry.type === "blob" &&
      /\.(ts|tsx|js|jsx|mjs|py|rs|go|swift|java|kt|rb|c|cpp|h|sql|yml|yaml|json|md)$/i.test(
        entry.path,
      ) &&
      !/(node_modules|dist|build|lock\.json|pnpm-lock|yarn\.lock)/i.test(
        entry.path,
      ),
  );

  // Prioritize up to 24 key architectural files
  const selected = blobs.slice(0, 24).map((entry) => ({
    path: String(entry.path),
    status: "modified" as PRFileStatus,
    additions: Math.max(10, Math.round((entry.size || 600) / 36)),
    deletions: 0,
  }));

  return {
    kind: "repo",
    title: `${owner}/${repo} — Architecture Tour`,
    subtitle:
      repoInfo.description ||
      `Spatial codebase map (${targetBranch} · ${blobs.length} source files)`,
    repoName: `${owner}/${repo}`,
    author: owner,
    baseBranch: targetBranch,
    url: repoInfo.html_url || `https://github.com/${owner}/${repo}`,
    files: selected,
  };
};

const classifyModule = (filePath: string): { key: string; label: string } => {
  const lower = filePath.toLowerCase();
  const parts = filePath.split("/").filter(Boolean);

  if (/(^|\/)(__tests__|tests?|spec)(\/|$)|\.(test|spec)\./.test(lower)) {
    return { key: "tests", label: "Tests & Verification" };
  }
  if (/(^|\/)(components|ui|views|pages|screens|styles|css)(\/|$)/.test(lower)) {
    return { key: "ui", label: "UI & Stage Surface" };
  }
  if (/(^|\/)(api|server|routes|controllers|handlers|endpoints|graphql|rpc)(\/|$)/.test(lower)) {
    return { key: "api", label: "API & Edge Layer" };
  }
  if (/(^|\/)(data|db|storage|store|models|schema|migrations|cache)(\/|$)/.test(lower)) {
    return { key: "data", label: "Data & Persistence" };
  }
  if (/(^|\/)(macos|ios|android|native|desktop|electron|swift)(\/|$)/.test(lower)) {
    return { key: "native", label: "Native Runtime" };
  }
  if (/(^|\/)(cli|scripts|bin|tools|workflows|\.github)(\/|$)/.test(lower)) {
    return { key: "tooling", label: "CLI & Automation" };
  }
  if (/(^|\/)(engine|core|deck|packages|lib|src|services|workers|runtime)(\/|$)/.test(lower)) {
    // Use the specific sub-folder if helpful (e.g. excalidraw-app/deck -> Deck Engine)
    if (parts.length >= 2 && !["src", "lib", "packages"].includes(parts[0])) {
      const sub = parts[1];
      if (sub && !sub.includes(".")) {
        const pretty = sub.charAt(0).toUpperCase() + sub.slice(1);
        return { key: `mod-${sub.toLowerCase()}`, label: `${pretty} Engine` };
      }
    }
    return { key: "core", label: "Core Engine" };
  }
  if (parts.length >= 2) {
    const dir = parts[0];
    const pretty = dir.charAt(0).toUpperCase() + dir.slice(1);
    return { key: `dir-${dir.toLowerCase()}`, label: pretty };
  }
  return { key: "config", label: "Config & Docs" };
};

/**
 * Clusters changed files into 1..5 clean architectural modules sorted by impact.
 */
export const clusterFilesIntoModules = (
  files: readonly PRChangedFile[],
): PRModuleCluster[] => {
  const map = new Map<string, PRModuleCluster>();

  for (const file of files) {
    const { key, label } = classifyModule(file.path);
    const existing = map.get(key);
    const fileSymbols = file.symbols ?? analyzePatchMetadata(file.patch).symbols;
    if (existing) {
      existing.files.push(file);
      existing.additions += file.additions;
      existing.deletions += file.deletions;
      if (file.status === "added") {
        existing.addedCount++;
      } else if (file.status === "removed") {
        existing.removedCount++;
      } else {
        existing.modifiedCount++;
      }
      for (const s of fileSymbols) {
        if (!existing.symbols.includes(s)) {
          existing.symbols.push(s);
        }
      }
    } else {
      map.set(key, {
        key,
        label,
        files: [file],
        additions: file.additions,
        deletions: file.deletions,
        addedCount: file.status === "added" ? 1 : 0,
        modifiedCount:
          file.status === "modified" || file.status === "renamed" ? 1 : 0,
        removedCount: file.status === "removed" ? 1 : 0,
        symbols: [...fileSymbols],
        hasNewFiles: file.status === "added",
        isAllRemoved: file.status === "removed",
        isAllAdded: file.status === "added",
      });
    }
  }

  const clusters = [...map.values()].map((c) => {
    c.files.sort((a, b) => b.additions + b.deletions - (a.additions + a.deletions));
    c.hasNewFiles = c.addedCount > 0;
    c.isAllRemoved = c.removedCount === c.files.length;
    c.isAllAdded = c.addedCount === c.files.length;
    c.symbols = c.symbols.slice(0, 6);
    return c;
  });

  // Sort in architectural reading order: UI -> API -> Core -> Data -> Native -> Tooling -> Tests -> Other
  const layerRank = (k: string): number => {
    if (k === "ui") {
      return 0;
    }
    if (k === "api") {
      return 1;
    }
    if (k === "core" || k.startsWith("mod-")) {
      return 2;
    }
    if (k === "data") {
      return 3;
    }
    if (k === "native") {
      return 4;
    }
    if (k === "tooling") {
      return 5;
    }
    if (k === "tests") {
      return 6;
    }
    return 7;
  };

  clusters.sort((a, b) => {
    const ra = layerRank(a.key);
    const rb = layerRank(b.key);
    if (ra !== rb) {
      return ra - rb;
    }
    return b.additions + b.deletions - (a.additions + a.deletions);
  });

  // Cap at 5 module dive slides so the flight stays tight and under ~45 seconds
  if (clusters.length > 5) {
    const kept = clusters.slice(0, 4);
    const overflow = clusters.slice(4);
    const mergedFiles = overflow.flatMap((c) => c.files);
    kept.push({
      key: "other",
      label: "Supporting Modules",
      files: mergedFiles,
      additions: mergedFiles.reduce((s, f) => s + f.additions, 0),
      deletions: mergedFiles.reduce((s, f) => s + f.deletions, 0),
      addedCount: mergedFiles.filter((f) => f.status === "added").length,
      modifiedCount: mergedFiles.filter(
        (f) => f.status === "modified" || f.status === "renamed",
      ).length,
      removedCount: mergedFiles.filter((f) => f.status === "removed").length,
      symbols: overflow.flatMap((c) => c.symbols).slice(0, 6),
      hasNewFiles: mergedFiles.some((f) => f.status === "added"),
      isAllRemoved: mergedFiles.every((f) => f.status === "removed"),
      isAllAdded: mergedFiles.every((f) => f.status === "added"),
    });
    return kept;
  }

  return clusters;
};

/**
 * Infers directed request-flow edges between module clusters from diff imports
 * (with clean architectural layer flow fallback).
 */
const inferModuleEdges = (
  modules: readonly PRModuleCluster[],
): { from: number; to: number; label: string }[] => {
  const edges: { from: number; to: number; label: string }[] = [];
  const seen = new Set<string>();

  for (let i = 0; i < modules.length; i++) {
    const mod = modules[i];
    const allImports = mod.files.flatMap(
      (f) => f.imports ?? analyzePatchMetadata(f.patch).imports,
    );
    for (const imp of allImports) {
      const impLower = imp.toLowerCase();
      for (let j = 0; j < modules.length; j++) {
        if (i === j) {
          continue;
        }
        const target = modules[j];
        const matchesTarget =
          impLower.includes(target.key.replace(/^mod-|^dir-/, "")) ||
          target.files.some((tf) => {
            const base = tf.path.split("/").pop()?.replace(/\.[^.]+$/, "").toLowerCase();
            return base && base.length > 2 && impLower.includes(base);
          });
        if (matchesTarget) {
          const edgeKey = `${i}->${j}`;
          if (!seen.has(edgeKey)) {
            seen.add(edgeKey);
            edges.push({ from: i, to: j, label: "imports" });
          }
        }
      }
    }
  }

  // Fallback chain along architectural flow if diff hunks didn't include cross-module import lines
  if (edges.length === 0 && modules.length > 1) {
    for (let i = 0; i < modules.length - 1; i++) {
      edges.push({
        from: i,
        to: i + 1,
        label: i === 0 ? "flow" : "calls",
      });
    }
  }

  return edges.slice(0, 6);
};

/**
 * Generates a full "Fly Through Any PR" Spatial Keynote onto the Excalideck canvas:
 *  - Slide 0: Zoomed-Out System Architecture Map (w/ Nested Zoom-Dive Portals on every module!)
 *  - Slides 1..M: Camera Zoom-Dive into each changed module + live pen-nib draw-on flow & diff snippet
 *  - Slide M+1 -> M+2: Magic Move "Before PR" -> "After PR" morphing architecture diff!
 *  - Final Slide: Review Hotspots & 45-second Executive Flight Summary
 */
export const generatePRSpatialKeynote = (
  api: ExcalidrawImperativeAPI,
  input: PRKeynoteInput,
  settings: DeckSettings,
  mode: "replace" | "append" = "replace",
): PRKeynoteBuildResult => {
  const files = input.files.filter((f) => f.path.trim());
  if (!files.length) {
    throw new Error("No changed files found in PR or diff input.");
  }

  const theme = getDeckTheme(settings.themeId);
  const dims = SLIDE_DIMENSIONS[settings.aspectRatio];
  const w = dims.width;
  const h = dims.height;

  const modules = clusterFilesIntoModules(files);
  const edges = inferModuleEdges(modules);
  const totalAdd = files.reduce((s, f) => s + f.additions, 0);
  const totalDel = files.reduce((s, f) => s + f.deletions, 0);

  const existingElements = mode === "replace" ? [] : [...api.getSceneElements()];
  const baseX = mode === "replace" ? 0 : 4800;

  // Pre-mint frame IDs so Slide 0 module boxes can link directly via Nested Zoom-Dive (`zoomTargetSlideId`)!
  const mapFrameId = randomId();
  const moduleFrameIds = modules.map(() => randomId());
  const beforeFrameId = randomId();
  const afterFrameId = randomId();
  const summaryFrameId = randomId();

  const newElements: ExcalidrawElement[] = [];
  let slideOrder = 0;

  const pushSlide = (opts: {
    frameId: string;
    x: number;
    y: number;
    title: string;
    transition: SlideCustomData["transition"];
    transitionDuration: number;
    flightArc: number;
    easing: SlideCustomData["easing"];
    notes: string;
    skeletons: any[];
  }) => {
    const frame = newFrameElement({
      x: opts.x,
      y: opts.y,
      width: w,
      height: h,
      name: opts.title,
      customData: {
        excalideck: {
          ...DEFAULT_SLIDE_DATA,
          isSlide: true,
          order: slideOrder++,
          transition: opts.transition,
          transitionDuration: opts.transitionDuration,
          flightArc: opts.flightArc,
          easing: opts.easing,
          backgroundColor: theme.slideBg,
          pattern: theme.pattern,
          notes: opts.notes,
        } satisfies SlideCustomData,
      },
    });
    (frame as any).id = opts.frameId;

    const converted = opts.skeletons.length
      ? convertToExcalidrawElements(opts.skeletons, { regenerateIds: false }).map(
          (el) => ({ ...el, frameId: opts.frameId }),
        )
      : [];

    newElements.push(...converted, frame);
  };

  const moduleColors = [
    { stroke: theme.accent, bg: theme.accentSoft },
    { stroke: theme.secondary, bg: theme.secondarySoft },
    { stroke: theme.highlight, bg: theme.highlightSoft },
    { stroke: "#2b8a3e", bg: theme.editorTheme === "dark" ? "#1b3b24" : "#d3f9d8" },
    { stroke: "#ae3ec9", bg: theme.editorTheme === "dark" ? "#341e3c" : "#f3d9fa" },
  ];

  // ==========================================================================
  // SLIDE 0: Zoomed-Out System Architecture Map (with Nested Zoom-Dive Portals!)
  // ==========================================================================
  {
    const ox = baseX;
    const oy = 0;
    const skeletons: any[] = [];
    const prBadgeText = input.pullNumber
      ? `PR #${input.pullNumber} · +${totalAdd} / -${totalDel} · ${files.length} FILES`
      : input.kind === "repo"
      ? `CODEBASE MAP · ${files.length} KEY FILES`
      : `PR DIFF FLIGHT · +${totalAdd} / -${totalDel} · ${files.length} FILES`;

    skeletons.push(
      {
        type: "rectangle",
        x: ox + 64,
        y: oy + 44,
        width: 340,
        height: 36,
        strokeColor: theme.accent,
        backgroundColor: theme.accentSoft,
        fillStyle: "solid",
        roundness: { type: 3 },
        strokeWidth: 2,
        label: {
          text: truncate(prBadgeText, 38),
          fontSize: 14,
          fontFamily: FONT_FAMILY["Comic Shanns"],
          strokeColor: theme.accent,
        },
        ...deckMeta({ step: 0, entrance: "pop", duration: 360 }),
      },
      {
        type: "text",
        x: ox + 64,
        y: oy + 96,
        text: truncate(input.title, 54),
        fontSize: 40,
        fontFamily: FONT_FAMILY.Excalifont,
        strokeColor: theme.textPrimary,
        ...deckMeta({ step: 0, entrance: "slide-up", duration: 480 }),
      },
      {
        type: "text",
        x: ox + 64,
        y: oy + 154,
        text: truncate(
          input.subtitle ||
            `Click any module to Zoom-Dive inside · Press → to fly through ${modules.length} subsystems`,
          92,
        ),
        fontSize: 18,
        fontFamily: FONT_FAMILY.Nunito,
        strokeColor: theme.textMuted,
        ...deckMeta({ step: 0, entrance: "fade", delay: 140 }),
      },
    );

    // Lay out module nodes cleanly in 1 row (<=3 modules) or 2 rows (4–5 modules)
    const count = modules.length;
    const topRowCount = count <= 3 ? count : Math.ceil(count / 2);
    const botRowCount = count - topRowCount;
    const nodeW = topRowCount >= 3 ? 320 : 380;
    const nodeH = botRowCount > 0 ? 175 : 230;
    const nodeIds: string[] = [];
    const nodePositions: { x: number; y: number; w: number; h: number }[] = [];

    modules.forEach((mod, idx) => {
      const isBottom = idx >= topRowCount;
      const rowCount = isBottom ? botRowCount : topRowCount;
      const colIdx = isBottom ? idx - topRowCount : idx;
      const gapX = 48;
      const totalRowW = rowCount * nodeW + (rowCount - 1) * gapX;
      const nx = ox + Math.round((w - totalRowW) / 2) + colIdx * (nodeW + gapX);
      const ny = botRowCount > 0 ? (isBottom ? oy + 455 : oy + 225) : oy + 255;

      const elId = `pr-map-${mod.key}-${idx}`;
      nodeIds.push(elId);
      nodePositions.push({ x: nx, y: ny, w: nodeW, h: nodeH });
      const pal = moduleColors[idx % moduleColors.length];

      const deltaStr = `+${mod.additions} / -${mod.deletions}`;
      const topFiles = mod.files
        .slice(0, 2)
        .map((f) => `• ${truncate(shortFileName(f.path), 24)}`)
        .join("\n");
      const cardText = `${truncate(mod.label, 24)}\n${mod.files.length} file${
        mod.files.length === 1 ? "" : "s"
      }  (${deltaStr})\n${topFiles}`;

      skeletons.push({
        id: elId,
        type: "rectangle",
        x: nx,
        y: ny,
        width: nodeW,
        height: nodeH,
        strokeColor: pal.stroke,
        backgroundColor: pal.bg,
        fillStyle: "hachure",
        roundness: { type: 3 },
        strokeWidth: 2.5,
        label: {
          text: cardText,
          fontSize: 17,
          fontFamily: FONT_FAMILY.Excalifont,
          strokeColor: theme.textPrimary,
        },
        ...deckMeta({
          step: idx === 0 ? 0 : 1,
          entrance: "pop",
          duration: 420,
          delay: idx * 70,
          zoomTargetSlideId: moduleFrameIds[idx],
        }),
      });
    });

    // Request flow arrows drawn live with the pen nib!
    edges.forEach((edge, eIdx) => {
      const a = nodePositions[edge.from];
      const b = nodePositions[edge.to];
      const fromId = nodeIds[edge.from];
      const toId = nodeIds[edge.to];
      if (!a || !b || !fromId || !toId) {
        return;
      }
      const ax = a.x + a.w / 2;
      const ay = a.y + a.h / 2;
      const bx = b.x + b.w / 2;
      const by = b.y + b.h / 2;
      skeletons.push({
        type: "arrow",
        x: ax,
        y: ay,
        points: [
          [0, 0],
          [bx - ax, by - ay],
        ],
        strokeColor: theme.accent,
        strokeWidth: 2.5,
        start: { id: fromId },
        end: { id: toId },
        label: {
          text: edge.label,
          fontSize: 14,
          fontFamily: FONT_FAMILY["Comic Shanns"],
          strokeColor: theme.accent,
        },
        ...deckMeta({
          step: 2,
          entrance: "draw-on",
          duration: 620,
          delay: eIdx * 120,
        }),
      });
    });

    pushSlide({
      frameId: mapFrameId,
      x: ox,
      y: oy,
      title: `System Map — ${truncate(input.title, 36)}`,
      transition: "spatial-swoop",
      transitionDuration: 720,
      flightArc: 0.32,
      easing: "expo-out",
      notes: [
        `System overview for "${input.title}" (${files.length} files, +${totalAdd} / -${totalDel}).`,
        `Modules touched: ${modules.map((m) => `${m.label} (${m.files.length})`).join(", ")}.`,
        `Tip: Click any module card mid-talk to Zoom-Dive straight inside it, or hit Space to fly through sequentially.`,
      ].join("\n"),
      skeletons,
    });
  }

  // ==========================================================================
  // SLIDES 1..M: Camera Zoom-Dive into Each Changed Module!
  // Positioned in an arc below the System Map for thrilling zoom-dive flights!
  // ==========================================================================
  modules.forEach((mod, mIdx) => {
    const ox = baseX + mIdx * (w + 260) - Math.round(((modules.length - 1) * (w + 260)) / 2);
    const oy = h + 320;
    const pal = moduleColors[mIdx % moduleColors.length];
    const skeletons: any[] = [];

    // Header bar
    skeletons.push(
      {
        type: "rectangle",
        x: ox + 64,
        y: oy + 42,
        width: 250,
        height: 34,
        strokeColor: pal.stroke,
        backgroundColor: pal.bg,
        fillStyle: "solid",
        roundness: { type: 3 },
        label: {
          text: `MODULE ${mIdx + 1}/${modules.length} · +${mod.additions} / -${mod.deletions}`,
          fontSize: 14,
          fontFamily: FONT_FAMILY["Comic Shanns"],
          strokeColor: pal.stroke,
        },
        ...deckMeta({ step: 0, entrance: "pop", duration: 320 }),
      },
      {
        type: "text",
        x: ox + 64,
        y: oy + 90,
        text: `Dive: ${truncate(mod.label, 38)}`,
        fontSize: 38,
        fontFamily: FONT_FAMILY.Excalifont,
        strokeColor: theme.textPrimary,
        ...deckMeta({ step: 0, entrance: "slide-up", duration: 420 }),
      },
    );

    if (mod.symbols.length > 0) {
      skeletons.push({
        type: "text",
        x: ox + 64,
        y: oy + 144,
        text: `Key symbols: ${truncate(mod.symbols.join(" · "), 84)}`,
        fontSize: 16,
        fontFamily: FONT_FAMILY.Cascadia,
        strokeColor: theme.textMuted,
        ...deckMeta({ step: 0, entrance: "fade", delay: 120 }),
      });
    }

    // Left column: up to 4 changed file cards
    const shownFiles = mod.files.slice(0, 4);
    const fileCardW = 510;
    const fileCardH = 98;
    const fileCardGap = 18;
    const fileStartY = oy + 190;
    let primaryFileId: string | null = null;

    shownFiles.forEach((f, fIdx) => {
      const fy = fileStartY + fIdx * (fileCardH + fileCardGap);
      const statusBadge =
        f.status === "added"
          ? "NEW"
          : f.status === "removed"
          ? "DEL"
          : f.status === "renamed"
          ? "REN"
          : "MOD";
      const fStroke =
        f.status === "added"
          ? "#2b8a3e"
          : f.status === "removed"
          ? "#c92a2a"
          : pal.stroke;
      const fBg =
        f.status === "added"
          ? theme.editorTheme === "dark"
            ? "#183622"
            : "#ebfbee"
          : f.status === "removed"
          ? theme.editorTheme === "dark"
            ? "#3c1a1e"
            : "#fff0f0"
          : theme.cardBg;

      const fId = `pr-file-${mIdx}-${fIdx}`;
      if (fIdx === 0) {
        primaryFileId = fId;
      }

      const fileSyms = (f.symbols ?? []).slice(0, 2).join(", ");
      const labelLines = [
        `[${statusBadge}] ${truncate(shortFileName(f.path), 36)}`,
        `+${f.additions} / -${f.deletions}${fileSyms ? `  ·  ${truncate(fileSyms, 28)}` : ""}`,
      ].join("\n");

      skeletons.push({
        id: fId,
        type: "rectangle",
        x: ox + 64,
        y: fy,
        width: fileCardW,
        height: fileCardH,
        strokeColor: fStroke,
        backgroundColor: fBg,
        fillStyle: "solid",
        roundness: { type: 3 },
        strokeWidth: 2,
        label: {
          text: labelLines,
          fontSize: 17,
          fontFamily: FONT_FAMILY.Nunito,
          textAlign: "left",
          strokeColor: theme.textPrimary,
        },
        ...deckMeta({
          step: fIdx === 0 ? 0 : 1,
          entrance: "slide-right",
          duration: 420,
          delay: fIdx * 80,
        }),
      });
    });

    if (mod.files.length > 4) {
      skeletons.push({
        type: "text",
        x: ox + 64,
        y: fileStartY + 4 * (fileCardH + fileCardGap) + 2,
        text: `+ ${mod.files.length - 4} more file${
          mod.files.length - 4 === 1 ? "" : "s"
        } in ${mod.label}`,
        fontSize: 15,
        fontFamily: FONT_FAMILY.Nunito,
        strokeColor: theme.textMuted,
      });
    }

    // Right column: Key Diff / Call-Flow Snippet card connected with live pen-nib arrow!
    const topFile = shownFiles[0];
    const snippetMeta = analyzePatchMetadata(topFile?.patch);
    const diffBody =
      snippetMeta.snippetLines.length > 0
        ? snippetMeta.snippetLines.slice(0, 10).join("\n")
        : [
            `// ${shortFileName(topFile.path)}`,
            `// Status: ${topFile.status.toUpperCase()}`,
            `// Lines: +${topFile.additions} added, -${topFile.deletions} removed`,
            "",
            ...(mod.symbols.length
              ? mod.symbols.slice(0, 5).map((s) => `+ fn ${s}(...)`)
              : ["+ Architectural update ready for review"]),
          ].join("\n");

    const codeCardId = `pr-diff-${mIdx}`;
    skeletons.push({
      id: codeCardId,
      type: "rectangle",
      x: ox + 642,
      y: oy + 190,
      width: 574,
      height: 446,
      strokeColor: theme.cardStroke,
      backgroundColor: theme.cardBg,
      fillStyle: "solid",
      roundness: { type: 3 },
      strokeWidth: 2,
      label: {
        text: diffBody,
        fontSize: 16,
        fontFamily: FONT_FAMILY.Cascadia,
        textAlign: "left",
        strokeColor: theme.textPrimary,
      },
      ...deckMeta({
        step: 2,
        entrance: "fade",
        duration: 460,
      }),
    });

    if (primaryFileId) {
      skeletons.push({
        type: "arrow",
        x: ox + 64 + fileCardW,
        y: fileStartY + fileCardH / 2,
        points: [
          [0, 0],
          [642 - (64 + fileCardW), 0],
        ],
        strokeColor: pal.stroke,
        strokeWidth: 2.5,
        start: { id: primaryFileId },
        end: { id: codeCardId },
        ...deckMeta({
          step: 2,
          entrance: "draw-on",
          duration: 560,
        }),
      });
    }

    pushSlide({
      frameId: moduleFrameIds[mIdx],
      x: ox,
      y: oy,
      title: `${mod.label} (+${mod.additions}/-${mod.deletions})`,
      transition: "zoom-dive",
      transitionDuration: 840,
      flightArc: 0.56,
      easing: "expo-out",
      notes: [
        `Module dive: ${mod.label} (${mod.files.length} files, +${mod.additions} / -${mod.deletions}).`,
        `Files: ${mod.files.map((f) => `${f.path} (+${f.additions}/-${f.deletions})`).join(", ")}.`,
        mod.symbols.length ? `Touched symbols: ${mod.symbols.join(", ")}.` : "",
      ]
        .filter(Boolean)
        .join("\n"),
      skeletons,
    });
  });

  // ==========================================================================
  // SLIDES M+1 & M+2: Magic Move "Before PR" -> "After PR" Architecture Diff!
  // ==========================================================================
  const beforeX = baseX - 800;
  const beforeY = (h + 320) * 2;
  const afterX = baseX + 800;
  const afterY = beforeY;

  let magicMovePairs = 0;

  // Before PR slide
  {
    const skeletons: any[] = [
      {
        type: "rectangle",
        x: beforeX + 64,
        y: beforeY + 44,
        width: 240,
        height: 36,
        strokeColor: theme.textMuted,
        backgroundColor: theme.cardBg,
        fillStyle: "solid",
        roundness: { type: 3 },
        label: {
          text: `BEFORE · ${truncate(input.baseBranch || "main", 20)}`,
          fontSize: 14,
          fontFamily: FONT_FAMILY["Comic Shanns"],
          strokeColor: theme.textMuted,
        },
        ...deckMeta({ step: 0, entrance: "pop", magicId: "pr-mm-stage-badge" }),
      },
      {
        type: "text",
        x: beforeX + 64,
        y: beforeY + 94,
        text: "Before This PR — Baseline Architecture",
        fontSize: 38,
        fontFamily: FONT_FAMILY.Excalifont,
        strokeColor: theme.textPrimary,
        ...deckMeta({ step: 0, entrance: "slide-up", magicId: "pr-mm-headline" }),
      },
      {
        type: "text",
        x: beforeX + 64,
        y: beforeY + 148,
        text: "Hit → to watch Magic Move morph the baseline architecture into the PR diff",
        fontSize: 18,
        fontFamily: FONT_FAMILY.Nunito,
        strokeColor: theme.textMuted,
      },
    ];

    const beforeMods = modules.filter((m) => !m.isAllAdded);
    const listToShow = beforeMods.length > 0 ? beforeMods : modules;
    const cardW = Math.min(260, Math.floor((w - 160 - (listToShow.length - 1) * 34) / Math.max(1, listToShow.length)));
    const cardH = 175;
    const gap = 34;
    const totalW = listToShow.length * cardW + (listToShow.length - 1) * gap;
    const startX = beforeX + Math.round((w - totalW) / 2);

    listToShow.forEach((mod, idx) => {
      const mx = startX + idx * (cardW + gap);
      const my = beforeY + 265 + (idx % 2 === 0 ? 0 : 28);
      const isRemoved = mod.isAllRemoved;
      if (!isRemoved) {
        magicMovePairs++;
      }
      skeletons.push({
        type: "rectangle",
        x: mx,
        y: my,
        width: cardW,
        height: cardH,
        strokeColor: isRemoved ? "#c92a2a" : theme.textMuted,
        backgroundColor: isRemoved
          ? theme.editorTheme === "dark"
            ? "#3c1a1e"
            : "#fff0f0"
          : theme.cardBg,
        strokeStyle: isRemoved ? "dashed" : "solid",
        fillStyle: "solid",
        roundness: { type: 3 },
        strokeWidth: 2,
        label: {
          text: `${truncate(mod.label, 20)}\n${
            isRemoved ? `-${mod.deletions} (removed)` : "baseline"
          }`,
          fontSize: 17,
          fontFamily: FONT_FAMILY.Excalifont,
          strokeColor: theme.textPrimary,
        },
        ...deckMeta({
          step: 0,
          entrance: "fade",
          ...(isRemoved ? {} : { magicId: `pr-mm-mod-${mod.key}` }),
        }),
      });
    });

    pushSlide({
      frameId: beforeFrameId,
      x: beforeX,
      y: beforeY,
      title: "Before PR — Baseline",
      transition: "spatial-swoop",
      transitionDuration: 760,
      flightArc: 0.34,
      easing: "expo-out",
      notes: `Baseline state on ${input.baseBranch || "main"} before applying this PR. Advance once to trigger the 60fps Magic Move transformation!`,
      skeletons,
    });
  }

  // After PR slide (Magic Move target!)
  {
    const skeletons: any[] = [
      {
        type: "rectangle",
        x: afterX + 64,
        y: afterY + 44,
        width: 280,
        height: 36,
        strokeColor: "#2b8a3e",
        backgroundColor: theme.editorTheme === "dark" ? "#183622" : "#d3f9d8",
        fillStyle: "solid",
        roundness: { type: 3 },
        label: {
          text: `AFTER PR · +${totalAdd} / -${totalDel}`,
          fontSize: 14,
          fontFamily: FONT_FAMILY["Comic Shanns"],
          strokeColor: "#2b8a3e",
        },
        ...deckMeta({ step: 0, entrance: "none", magicId: "pr-mm-stage-badge" }),
      },
      {
        type: "text",
        x: afterX + 64,
        y: afterY + 94,
        text: "After This PR — Upgraded Architecture",
        fontSize: 38,
        fontFamily: FONT_FAMILY.Excalifont,
        strokeColor: theme.textPrimary,
        ...deckMeta({ step: 0, entrance: "none", magicId: "pr-mm-headline" }),
      },
      {
        type: "text",
        x: afterX + 64,
        y: afterY + 148,
        text: "Modified modules morph into position · New paths draw-on live",
        fontSize: 18,
        fontFamily: FONT_FAMILY.Nunito,
        strokeColor: theme.textMuted,
      },
    ];

    const afterMods = modules.filter((m) => !m.isAllRemoved);
    const listToShow = afterMods.length > 0 ? afterMods : modules;
    const cardW = Math.min(265, Math.floor((w - 160 - (listToShow.length - 1) * 34) / Math.max(1, listToShow.length)));
    const cardH = 195;
    const gap = 34;
    const totalW = listToShow.length * cardW + (listToShow.length - 1) * gap;
    const startX = afterX + Math.round((w - totalW) / 2);

    const afterIds: string[] = [];
    const afterPos: { x: number; y: number }[] = [];

    listToShow.forEach((mod, idx) => {
      const mx = startX + idx * (cardW + gap);
      const my = afterY + 245;
      const pal = moduleColors[idx % moduleColors.length];
      const isNew = mod.isAllAdded;
      const elId = `pr-after-${mod.key}-${idx}`;
      afterIds.push(elId);
      afterPos.push({ x: mx, y: my });

      skeletons.push({
        id: elId,
        type: "rectangle",
        x: mx,
        y: my,
        width: cardW,
        height: cardH,
        strokeColor: isNew ? "#2b8a3e" : pal.stroke,
        backgroundColor: isNew
          ? theme.editorTheme === "dark"
            ? "#183622"
            : "#d3f9d8"
          : pal.bg,
        fillStyle: "hachure",
        roundness: { type: 3 },
        strokeWidth: 2.8,
        label: {
          text: `${isNew ? "✦ NEW: " : ""}${truncate(mod.label, 18)}\n+${mod.additions} / -${mod.deletions}\n${mod.files.length} file${mod.files.length === 1 ? "" : "s"}`,
          fontSize: 17,
          fontFamily: FONT_FAMILY.Excalifont,
          strokeColor: theme.textPrimary,
        },
        ...deckMeta({
          step: isNew ? 1 : 0,
          entrance: isNew ? "pop" : "none",
          duration: 460,
          ...(isNew ? {} : { magicId: `pr-mm-mod-${mod.key}` }),
        }),
      });
    });

    // Draw connecting flow arrows across upgraded modules!
    for (let i = 0; i < afterIds.length - 1; i++) {
      skeletons.push({
        type: "arrow",
        x: afterPos[i].x + cardW,
        y: afterPos[i].y + cardH / 2,
        points: [
          [0, 0],
          [gap, 0],
        ],
        strokeColor: theme.accent,
        strokeWidth: 2.8,
        start: { id: afterIds[i] },
        end: { id: afterIds[i + 1] },
        ...deckMeta({
          step: 1,
          entrance: "draw-on",
          duration: 540,
          delay: i * 110,
        }),
      });
    }

    magicMovePairs += 2; // stage badge + headline

    pushSlide({
      frameId: afterFrameId,
      x: afterX,
      y: afterY,
      title: "After PR — Magic Move Diff",
      transition: "magic-move",
      transitionDuration: 960,
      flightArc: 0.16,
      easing: "ease-in-out",
      notes: `After applying "${input.title}": ${modules.length} subsystems updated (+${totalAdd} / -${totalDel}).`,
      skeletons,
    });
  }

  // ==========================================================================
  // FINAL SLIDE: Review Hotspots & Verification Checklist
  // ==========================================================================
  {
    const ox = baseX;
    const oy = (h + 320) * 3;
    const sortedByChurn = [...files].sort(
      (a, b) => b.additions + b.deletions - (a.additions + a.deletions),
    );
    const testFiles = files.filter((f) =>
      /(test|spec|__tests__)/i.test(f.path),
    );
    const kpis = [
      {
        label: "FILES CHANGED",
        value: `${files.length}`,
        sub: `${modules.length} subsystems`,
        stroke: theme.accent,
        bg: theme.accentSoft,
      },
      {
        label: "LINE DELTA",
        value: `+${totalAdd} / -${totalDel}`,
        sub: `Net ${totalAdd - totalDel >= 0 ? "+" : ""}${totalAdd - totalDel} LOC`,
        stroke: theme.secondary,
        bg: theme.secondarySoft,
      },
      {
        label: "TEST COVERAGE",
        value: `${testFiles.length} test file${testFiles.length === 1 ? "" : "s"}`,
        sub:
          testFiles.length > 0
            ? "Tests updated in PR"
            : "No test files in diff",
        stroke: testFiles.length > 0 ? "#2b8a3e" : theme.highlight,
        bg:
          testFiles.length > 0
            ? theme.editorTheme === "dark"
              ? "#183622"
              : "#d3f9d8"
            : theme.highlightSoft,
      },
    ];

    const skeletons: any[] = [
      {
        type: "text",
        x: ox + 64,
        y: oy + 48,
        text: "Review Hotspots & Verification",
        fontSize: 40,
        fontFamily: FONT_FAMILY.Excalifont,
        strokeColor: theme.textPrimary,
      },
    ];

    kpis.forEach((kpi, idx) => {
      skeletons.push({
        type: "rectangle",
        x: ox + 64 + idx * 392,
        y: oy + 124,
        width: 368,
        height: 152,
        strokeColor: kpi.stroke,
        backgroundColor: kpi.bg,
        fillStyle: "solid",
        roundness: { type: 3 },
        strokeWidth: 2.2,
        label: {
          text: `${kpi.label}\n${kpi.value}\n${kpi.sub}`,
          fontSize: 20,
          fontFamily: FONT_FAMILY.Excalifont,
          strokeColor: theme.textPrimary,
        },
        ...deckMeta({
          step: 0,
          entrance: "pop",
          duration: 380,
          delay: idx * 90,
        }),
      });
    });

    const hotspotLines = sortedByChurn.slice(0, 4).map(
      (f, i) =>
        `${i + 1}.  ${truncate(f.path, 52)}   (+${f.additions} / -${f.deletions})`,
    );

    skeletons.push({
      type: "rectangle",
      x: ox + 64,
      y: oy + 312,
      width: w - 128,
      height: 318,
      strokeColor: theme.cardStroke,
      backgroundColor: theme.cardBg,
      fillStyle: "solid",
      roundness: { type: 3 },
      strokeWidth: 2,
      label: {
        text: `TOP REVIEW HOTSPOTS\n\n${hotspotLines.join("\n\n")}`,
        fontSize: 19,
        fontFamily: FONT_FAMILY.Cascadia,
        textAlign: "left",
        strokeColor: theme.textPrimary,
      },
      ...deckMeta({
        step: 1,
        entrance: "slide-up",
        duration: 460,
      }),
    });

    pushSlide({
      frameId: summaryFrameId,
      x: ox,
      y: oy,
      title: "Review Hotspots",
      transition: "spatial-swoop",
      transitionDuration: 760,
      flightArc: 0.34,
      easing: "expo-out",
      notes: [
        `PR Review Checklist for "${input.title}":`,
        ...sortedByChurn
          .slice(0, 5)
          .map((f) => `- Check ${f.path} (+${f.additions}/-${f.deletions})`),
      ].join("\n"),
      skeletons,
    });
  }

  const combined = [...existingElements, ...newElements];
  api.updateScene({
    elements: syncInvalidIndices(combined as OrderedExcalidrawElement[]),
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  });

  applyThemeAndMasterToDeck(api, settings, {
    updateSlideSurfaces: false,
    syncMasterOverlays: true,
  });

  return {
    slideCount: slideOrder,
    moduleCount: modules.length,
    fileCount: files.length,
    additions: totalAdd,
    deletions: totalDel,
    magicMovePairs,
    zoomDivePortals: modules.length,
  };
};

/**
 * Built-in 12-file PR showcase demo so anyone can test a full 45-second
 * "Fly Through Any PR" spatial keynote in one click with zero network setup!
 */
export const SAMPLE_12_FILE_PR: PRKeynoteInput = {
  kind: "pr",
  title: "feat(realtime): zero-copy CRDT edge sync + embed player",
  subtitle: "nyfeblade/excalideck · main ← feat/edge-crdt-embed · by @nyfeblade",
  repoName: "nyfeblade/excalideck",
  pullNumber: 142,
  author: "nyfeblade",
  baseBranch: "main",
  headBranch: "feat/edge-crdt-embed",
  url: "https://github.com/nyfeblade/excalideck/pull/142",
  files: [
    {
      path: "excalidraw-app/components/StageViewport.tsx",
      status: "modified",
      additions: 68,
      deletions: 24,
      symbols: ["StageViewport", "useEmbedChrome"],
      imports: ["../deck/embedPlayer", "../deck/animationEngine"],
      patch: `@@ -14,6 +14,12 @@ export const StageViewport = () => {
+ import { parseEmbedConfig } from "../deck/embedPlayer";
+ const embed = parseEmbedConfig();
- const showChrome = true;
+ const showChrome = !embed.embed;
+ return <CanvasStage chrome={showChrome} fps={60} />;`,
    },
    {
      path: "excalidraw-app/components/ZoomDiveOverlay.tsx",
      status: "added",
      additions: 94,
      deletions: 0,
      symbols: ["ZoomDiveOverlay", "DiveBreadcrumb"],
      imports: ["../deck/deckEngine"],
      patch: `@@ -0,0 +1,12 @@
+ export const ZoomDiveOverlay = ({ portals, onDive }) => {
+   return portals.map((p) => (
+     <button onClick={() => onDive(p.targetSlideId)}>
+       ↵ Dive into {p.targetTitle}
+     </button>
+   ));
+ };`,
    },
    {
      path: "excalidraw-app/api/edgeSyncRoute.ts",
      status: "modified",
      additions: 52,
      deletions: 19,
      symbols: ["handleDeltaPush", "negotiateBinaryStream"],
      imports: ["../deck/crdtEngine", "../data/LocalData"],
      patch: `@@ -22,5 +22,10 @@ export async function handleDeltaPush(req: Request) {
- const fullDoc = await req.json();
+ const delta = decodeBinaryDelta(await req.arrayBuffer());
+ const merged = applyDeltaToCRDT(delta);
+ broadcastPeers(merged.diff);`,
    },
    {
      path: "excalidraw-app/api/deckFeedEndpoint.ts",
      status: "added",
      additions: 41,
      deletions: 0,
      symbols: ["serveEmbedDeckJson"],
      imports: ["../data/LocalData"],
    },
    {
      path: "excalidraw-app/deck/embedPlayer.ts",
      status: "added",
      additions: 112,
      deletions: 0,
      symbols: ["parseEmbedConfig", "applyDeckPayloadToApi"],
      imports: ["./deckEngine"],
      patch: `@@ -0,0 +1,10 @@
+ export const parseEmbedConfig = (search: string) => {
+   const p = new URLSearchParams(search);
+   return { embed: p.get("embed") === "1", deckUrl: p.get("deckUrl") };
+ };`,
    },
    {
      path: "excalidraw-app/deck/animationEngine.ts",
      status: "modified",
      additions: 36,
      deletions: 11,
      symbols: ["transitionToSlide", "animateMagicMove"],
      imports: ["./deckEngine"],
    },
    {
      path: "excalidraw-app/data/LocalData.ts",
      status: "modified",
      additions: 44,
      deletions: 38,
      symbols: ["saveSceneToIndexedDB", "computeElementsSignature"],
      imports: [],
      patch: `@@ -84,6 +84,9 @@ export class LocalData {
- localStorage.setItem(SCENE_KEY, JSON.stringify(elements));
+ await idbSet(SCENE_KEY, serializeDiff(elements));
+ // Keeps WebKit SQLite WAL flat at 28 KB!`,
    },
    {
      path: "excalidraw-app/data/legacySnapshotStore.ts",
      status: "removed",
      additions: 0,
      deletions: 64,
      symbols: ["writeBase64Snapshot"],
      imports: [],
    },
    {
      path: "macos/Sources/main.swift",
      status: "modified",
      additions: 28,
      deletions: 8,
      symbols: ["openMainWindow", "windowWillClose"],
      imports: [],
      patch: `@@ -340,4 +340,6 @@ func openMainWindow() {
+ window.isReleasedWhenClosed = false
+ popup.isReleasedWhenClosed = false`,
    },
    {
      path: "cli/excalideck.ts",
      status: "added",
      additions: 88,
      deletions: 0,
      symbols: ["runBuildCommand", "runCheckCommand"],
      imports: ["../excalidraw-app/deck/deckChecker"],
    },
    {
      path: "excalidraw-app/deck/__tests__/embedAndPr.test.ts",
      status: "added",
      additions: 74,
      deletions: 0,
      symbols: ["testEmbedPlayer", "testPRSpatialKeynote"],
      imports: ["../embedPlayer"],
    },
    {
      path: "excalidraw-app/deck/__tests__/localDataWal.test.ts",
      status: "modified",
      additions: 19,
      deletions: 4,
      symbols: ["testIdleZeroWrites"],
      imports: ["../../data/LocalData"],
    },
  ],
};
