import { FONT_FAMILY, randomId } from "@excalidraw/common";
import {
  convertToExcalidrawElements,
  newFrameElement,
  newImageElement,
  syncInvalidIndices,
} from "@excalidraw/element";
import { CaptureUpdateAction } from "@excalidraw/history";

import type {
  ExcalidrawElement,
  FileId,
  OrderedExcalidrawElement,
} from "@excalidraw/element/types";
import type {
  BinaryFileData,
  DataURL,
  ExcalidrawImperativeAPI,
} from "@excalidraw/excalidraw/types";

import {
  runAutomaticaAnimator,
  type AutoAnimateOptions,
} from "./autoAnimator";
import { resolveSlides } from "./deckEngine";
import {
  DEFAULT_SLIDE_DATA,
  SLIDE_DIMENSIONS,
  type DeckSettings,
  type SlideAspectRatio,
  type SlideCustomData,
} from "./types";

// ============================================================================
// Zero-Dependency PKZIP Reader (Store + Deflate-Raw via native DecompressionStream)
// Reads EOCD + Central Directory so PowerPoint / Keynote / Google Slides files
// that use Data Descriptors (bit 3) unpack with 100% fidelity.
// ============================================================================

const inflateRawBytes = async (compressed: Uint8Array): Promise<Uint8Array> => {
  if (typeof DecompressionStream === "undefined") {
    throw new Error(
      "This runtime does not support native DecompressionStream('deflate-raw') required to unpack .pptx files.",
    );
  }
  const ds = new DecompressionStream("deflate-raw");
  const writer = ds.writable.getWriter();
  // Copy into a clean ArrayBuffer slice so BufferSource typing is always strict
  const chunk = new Uint8Array(compressed.byteLength);
  chunk.set(compressed);
  const writePromise = writer.write(chunk).then(() => writer.close());

  const reader = ds.readable.getReader();
  const parts: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) {
      break;
    }
    if (value) {
      parts.push(value);
      total += value.byteLength;
    }
  }
  await writePromise;

  const out = new Uint8Array(total);
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.byteLength;
  }
  return out;
};

export const extractZipArchive = async (
  bytes: Uint8Array,
): Promise<Map<string, Uint8Array>> => {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const decoder = new TextDecoder("utf-8");

  // Locate End of Central Directory (EOCD) signature 0x06054b50 from tail
  const minOffset = Math.max(0, bytes.byteLength - 65557);
  let eocdOffset = -1;
  for (let i = bytes.byteLength - 22; i >= minOffset; i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error("Invalid .pptx archive: missing ZIP End of Central Directory.");
  }

  const totalEntries = view.getUint16(eocdOffset + 10, true);
  const centralDirSize = view.getUint32(eocdOffset + 12, true);
  const centralDirOffset = view.getUint32(eocdOffset + 16, true);

  const files = new Map<string, Uint8Array>();
  let cursor = centralDirOffset;
  const cdEnd = Math.min(bytes.byteLength, centralDirOffset + centralDirSize);

  for (let idx = 0; idx < totalEntries && cursor + 46 <= cdEnd; idx++) {
    const sig = view.getUint32(cursor, true);
    if (sig !== 0x02014b50) {
      break;
    }
    const method = view.getUint16(cursor + 10, true);
    const compressedSize = view.getUint32(cursor + 20, true);
    const nameLen = view.getUint16(cursor + 28, true);
    const extraLen = view.getUint16(cursor + 30, true);
    const commentLen = view.getUint16(cursor + 32, true);
    const localHeaderOffset = view.getUint32(cursor + 42, true);

    const rawName = decoder.decode(
      bytes.subarray(cursor + 46, cursor + 46 + nameLen),
    );
    const normName = rawName.replace(/\\/g, "/").replace(/^\/+/, "");
    cursor += 46 + nameLen + extraLen + commentLen;

    if (!normName || normName.endsWith("/")) {
      continue;
    }
    if (
      localHeaderOffset + 30 > bytes.byteLength ||
      view.getUint32(localHeaderOffset, true) !== 0x04034b50
    ) {
      continue;
    }

    const localNameLen = view.getUint16(localHeaderOffset + 26, true);
    const localExtraLen = view.getUint16(localHeaderOffset + 28, true);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const dataEnd = dataStart + compressedSize;
    if (dataEnd > bytes.byteLength) {
      continue;
    }

    const slice = bytes.subarray(dataStart, dataEnd);
    if (method === 0) {
      files.set(normName, slice);
    } else if (method === 8) {
      files.set(normName, await inflateRawBytes(slice));
    }
  }

  return files;
};

// ============================================================================
// Lightweight Pure-JS XML Parser (Works identically in Browser, WebKit & Node!)
// ============================================================================

interface XmlNode {
  tag: string;
  localName: string;
  attrs: Record<string, string>;
  children: XmlNode[];
  text: string;
}

const decodeXmlEntities = (s: string): string =>
  s.replace(
    /&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/g,
    (_, entity: string) => {
      if (entity === "amp") {
        return "&";
      }
      if (entity === "lt") {
        return "<";
      }
      if (entity === "gt") {
        return ">";
      }
      if (entity === "quot") {
        return '"';
      }
      if (entity === "apos") {
        return "'";
      }
      if (entity.startsWith("#x") || entity.startsWith("#X")) {
        const cp = parseInt(entity.slice(2), 16);
        return Number.isFinite(cp) ? String.fromCodePoint(cp) : "";
      }
      if (entity.startsWith("#")) {
        const cp = parseInt(entity.slice(1), 10);
        return Number.isFinite(cp) ? String.fromCodePoint(cp) : "";
      }
      return "";
    },
  );

const localTagName = (tag: string): string => {
  const colon = tag.indexOf(":");
  return colon === -1 ? tag : tag.slice(colon + 1);
};

const parseXml = (input: string): XmlNode => {
  const root: XmlNode = {
    tag: "#root",
    localName: "#root",
    attrs: {},
    children: [],
    text: "",
  };
  const stack: XmlNode[] = [root];
  const len = input.length;
  let i = 0;

  while (i < len) {
    const lt = input.indexOf("<", i);
    if (lt === -1) {
      const tail = input.slice(i);
      if (tail) {
        stack[stack.length - 1].text += decodeXmlEntities(tail);
      }
      break;
    }

    if (lt > i) {
      const chunk = input.slice(i, lt);
      stack[stack.length - 1].text += decodeXmlEntities(chunk);
    }

    // Comment <!-- ... -->
    if (input.startsWith("<!--", lt)) {
      const end = input.indexOf("-->", lt + 4);
      i = end === -1 ? len : end + 3;
      continue;
    }

    // CDATA <![CDATA[ ... ]]>
    if (input.startsWith("<![CDATA[", lt)) {
      const end = input.indexOf("]]>", lt + 9);
      const body = end === -1 ? input.slice(lt + 9) : input.slice(lt + 9, end);
      stack[stack.length - 1].text += body;
      i = end === -1 ? len : end + 3;
      continue;
    }

    // XML declaration / processing instruction <?...?> or <!DOCTYPE ...>
    if (input[lt + 1] === "?" || input[lt + 1] === "!") {
      const end = input.indexOf(">", lt + 2);
      i = end === -1 ? len : end + 1;
      continue;
    }

    // Closing tag </...>
    if (input[lt + 1] === "/") {
      const end = input.indexOf(">", lt + 2);
      if (stack.length > 1) {
        stack.pop();
      }
      i = end === -1 ? len : end + 1;
      continue;
    }

    // Opening tag <tag attr="val" ...> or <tag .../>
    let cursor = lt + 1;
    while (
      cursor < len &&
      !/[\s/>]/.test(input[cursor])
    ) {
      cursor++;
    }
    const tag = input.slice(lt + 1, cursor);
    const attrs: Record<string, string> = {};
    let selfClosing = false;

    while (cursor < len) {
      while (cursor < len && /\s/.test(input[cursor])) {
        cursor++;
      }
      if (cursor >= len) {
        break;
      }
      if (input[cursor] === ">") {
        cursor++;
        break;
      }
      if (input[cursor] === "/" && input[cursor + 1] === ">") {
        selfClosing = true;
        cursor += 2;
        break;
      }
      // Parse attribute name
      const nameStart = cursor;
      while (cursor < len && !/[\s=/>]/.test(input[cursor])) {
        cursor++;
      }
      const attrName = input.slice(nameStart, cursor);
      while (cursor < len && /\s/.test(input[cursor])) {
        cursor++;
      }
      let attrVal = "";
      if (input[cursor] === "=") {
        cursor++;
        while (cursor < len && /\s/.test(input[cursor])) {
          cursor++;
        }
        const quote = input[cursor];
        if (quote === '"' || quote === "'") {
          cursor++;
          const valStart = cursor;
          const closeQ = input.indexOf(quote, valStart);
          if (closeQ === -1) {
            attrVal = input.slice(valStart);
            cursor = len;
          } else {
            attrVal = decodeXmlEntities(input.slice(valStart, closeQ));
            cursor = closeQ + 1;
          }
        } else {
          const valStart = cursor;
          while (cursor < len && !/[\s/>]/.test(input[cursor])) {
            cursor++;
          }
          attrVal = decodeXmlEntities(input.slice(valStart, cursor));
        }
      }
      if (attrName) {
        attrs[attrName] = attrVal;
        const localAttr = localTagName(attrName);
        if (!(localAttr in attrs)) {
          attrs[localAttr] = attrVal;
        }
      }
    }

    const node: XmlNode = {
      tag,
      localName: localTagName(tag),
      attrs,
      children: [],
      text: "",
    };
    stack[stack.length - 1].children.push(node);
    if (!selfClosing) {
      stack.push(node);
    }
    i = cursor;
  }

  return root;
};

const findChild = (node: XmlNode | undefined, localName: string): XmlNode | undefined =>
  node?.children.find((c) => c.localName === localName);

const findChildren = (node: XmlNode | undefined, localName: string): XmlNode[] =>
  node ? node.children.filter((c) => c.localName === localName) : [];

const findDescendant = (node: XmlNode | undefined, localName: string): XmlNode | undefined => {
  if (!node) {
    return undefined;
  }
  for (const child of node.children) {
    if (child.localName === localName) {
      return child;
    }
    const nested = findDescendant(child, localName);
    if (nested) {
      return nested;
    }
  }
  return undefined;
};

const findDescendants = (
  node: XmlNode | undefined,
  localName: string,
  out: XmlNode[] = [],
): XmlNode[] => {
  if (!node) {
    return out;
  }
  for (const child of node.children) {
    if (child.localName === localName) {
      out.push(child);
    }
    findDescendants(child, localName, out);
  }
  return out;
};

// ============================================================================
// OOXML Color Resolution & Path Helpers
// ============================================================================

const DEFAULT_THEME_COLORS: Record<string, string> = {
  dk1: "#1b1b1f",
  lt1: "#ffffff",
  dk2: "#3d3d4e",
  lt2: "#f5f5fa",
  accent1: "#6965db",
  accent2: "#1971c2",
  accent3: "#e8590c",
  accent4: "#2b8a3e",
  accent5: "#7048e8",
  accent6: "#0c8599",
  hlink: "#1971c2",
  folHlink: "#5f3dc4",
  bg1: "#ffffff",
  tx1: "#1b1b1f",
  bg2: "#f5f5fa",
  tx2: "#3d3d4e",
};

const clamp255 = (n: number) => Math.max(0, Math.min(255, Math.round(n)));

const applyColorModifiers = (hex: string, colorNode: XmlNode): string => {
  const clean = hex.replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    return hex;
  }
  let r = parseInt(clean.slice(0, 2), 16);
  let g = parseInt(clean.slice(2, 4), 16);
  let b = parseInt(clean.slice(4, 6), 16);

  const tint = findChild(colorNode, "tint");
  if (tint?.attrs.val) {
    const f = parseInt(tint.attrs.val, 10) / 100000;
    if (Number.isFinite(f)) {
      r = r * f + 255 * (1 - f);
      g = g * f + 255 * (1 - f);
      b = b * f + 255 * (1 - f);
    }
  }
  const shade = findChild(colorNode, "shade");
  if (shade?.attrs.val) {
    const f = parseInt(shade.attrs.val, 10) / 100000;
    if (Number.isFinite(f)) {
      r *= f;
      g *= f;
      b *= f;
    }
  }
  const lumMod = findChild(colorNode, "lumMod");
  const lumOff = findChild(colorNode, "lumOff");
  if (lumMod?.attrs.val || lumOff?.attrs.val) {
    const mod = lumMod?.attrs.val ? parseInt(lumMod.attrs.val, 10) / 100000 : 1;
    const off = lumOff?.attrs.val ? parseInt(lumOff.attrs.val, 10) / 100000 : 0;
    // Approximate luminance transform in RGB space cleanly
    r = r * mod + 255 * off;
    g = g * mod + 255 * off;
    b = b * mod + 255 * off;
  }

  return `#${clamp255(r).toString(16).padStart(2, "0")}${clamp255(g)
    .toString(16)
    .padStart(2, "0")}${clamp255(b).toString(16).padStart(2, "0")}`;
};

const extractColorFromFillNode = (
  fillParent: XmlNode | undefined,
  themeColors: Record<string, string>,
): { color: string | null; opacity?: number; isNoFill?: boolean } => {
  if (!fillParent) {
    return { color: null };
  }
  if (findChild(fillParent, "noFill")) {
    return { color: null, isNoFill: true };
  }
  const solidFill =
    fillParent.localName === "solidFill"
      ? fillParent
      : findChild(fillParent, "solidFill");
  const gradFill = !solidFill ? findChild(fillParent, "gradFill") : undefined;
  const colorHolder =
    solidFill ?? (gradFill ? findDescendant(gradFill, "gs") : undefined);
  if (!colorHolder) {
    return { color: null };
  }

  const srgb = findChild(colorHolder, "srgbClr");
  if (srgb?.attrs.val && /^[0-9a-fA-F]{6}$/.test(srgb.attrs.val)) {
    const alphaNode = findChild(srgb, "alpha");
    const opacity = alphaNode?.attrs.val
      ? Math.max(5, Math.min(100, Math.round(parseInt(alphaNode.attrs.val, 10) / 1000)))
      : undefined;
    return {
      color: applyColorModifiers(`#${srgb.attrs.val.toLowerCase()}`, srgb),
      opacity,
    };
  }

  const scheme = findChild(colorHolder, "schemeClr");
  if (scheme?.attrs.val) {
    const base =
      themeColors[scheme.attrs.val] ??
      DEFAULT_THEME_COLORS[scheme.attrs.val] ??
      "#1b1b1f";
    const alphaNode = findChild(scheme, "alpha");
    const opacity = alphaNode?.attrs.val
      ? Math.max(5, Math.min(100, Math.round(parseInt(alphaNode.attrs.val, 10) / 1000)))
      : undefined;
    return {
      color: applyColorModifiers(base, scheme),
      opacity,
    };
  }

  const sys = findChild(colorHolder, "sysClr");
  if (sys?.attrs.lastClr && /^[0-9a-fA-F]{6}$/.test(sys.attrs.lastClr)) {
    return { color: `#${sys.attrs.lastClr.toLowerCase()}` };
  }

  return { color: null };
};

const resolveRelativeZipPath = (baseFile: string, target: string): string => {
  const cleanTarget = target.replace(/\\/g, "/");
  if (cleanTarget.startsWith("/")) {
    return cleanTarget.slice(1);
  }
  const baseParts = baseFile.split("/");
  baseParts.pop(); // remove filename
  for (const seg of cleanTarget.split("/")) {
    if (!seg || seg === ".") {
      continue;
    }
    if (seg === "..") {
      baseParts.pop();
    } else {
      baseParts.push(seg);
    }
  }
  return baseParts.join("/");
};

const getRelsPathFor = (partPath: string): string => {
  const slash = partPath.lastIndexOf("/");
  if (slash === -1) {
    return `_rels/${partPath}.rels`;
  }
  return `${partPath.slice(0, slash)}/_rels/${partPath.slice(slash + 1)}.rels`;
};

const uint8ArrayToBase64 = (bytes: Uint8Array): string => {
  // Chunked encoding prevents call-stack overflow on large high-DPI slide PNGs
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    binary += String.fromCharCode.apply(null, Array.from(slice));
  }
  if (typeof btoa === "function") {
    return btoa(binary);
  }
  // Pure Node fallback if btoa isn't defined
  return Buffer.from(bytes).toString("base64");
};

const inferImageMimeType = (filePath: string): BinaryFileData["mimeType"] | null => {
  const ext = filePath.split(".").pop()?.toLowerCase() ?? "";
  switch (ext) {
    case "png":
      return "image/png";
    case "jpg":
    case "jpeg":
      return "image/jpeg";
    case "gif":
      return "image/gif";
    case "webp":
      return "image/webp";
    case "svg":
      return "image/svg+xml";
    case "bmp":
      return "image/bmp";
    default:
      return null;
  }
};

const mapPptxFontFamily = (typeface?: string): number => {
  if (!typeface) {
    return FONT_FAMILY.Nunito;
  }
  const lower = typeface.toLowerCase();
  if (/(mono|consolas|courier|menlo|fira code|jetbrains|cascadia|source code)/i.test(lower)) {
    return FONT_FAMILY.Cascadia;
  }
  if (/(comic|chalk|marker|virgil|excalifont|hand|caveat|kalam)/i.test(lower)) {
    return FONT_FAMILY.Excalifont;
  }
  return FONT_FAMILY.Nunito;
};

// ============================================================================
// OOXML Presentation & Slide Structures
// ============================================================================

interface XfrmBox {
  x: number;
  y: number;
  w: number;
  h: number;
  angle: number;
  flipH: boolean;
  flipV: boolean;
}

interface ParsedTextBlock {
  text: string;
  fontSizePx: number;
  fontFamily: number;
  color: string;
  textAlign: "left" | "center" | "right";
  verticalAlign: "top" | "middle" | "bottom";
  isBold: boolean;
}

export interface ParsedPptxSlide {
  index: number;
  title: string;
  notes: string;
  backgroundColor: string;
  skeletons: any[];
  images: {
    fileId: FileId;
    x: number;
    y: number;
    width: number;
    height: number;
    angle: number;
  }[];
}

export interface ParsedPptxDeck {
  title: string;
  author: string;
  aspectRatio: SlideAspectRatio;
  slideWidth: number;
  slideHeight: number;
  slides: ParsedPptxSlide[];
  files: Record<FileId, BinaryFileData>;
}

const parseXfrm = (
  xfrm: XmlNode | undefined,
  scaleX: number,
  scaleY: number,
): XfrmBox | null => {
  if (!xfrm) {
    return null;
  }
  const off = findChild(xfrm, "off");
  const ext = findChild(xfrm, "ext");
  if (!off || !ext) {
    return null;
  }
  const rawX = parseFloat(off.attrs.x ?? "NaN");
  const rawY = parseFloat(off.attrs.y ?? "NaN");
  const rawW = parseFloat(ext.attrs.cx ?? "NaN");
  const rawH = parseFloat(ext.attrs.cy ?? "NaN");
  if (
    !Number.isFinite(rawX) ||
    !Number.isFinite(rawY) ||
    !Number.isFinite(rawW) ||
    !Number.isFinite(rawH)
  ) {
    return null;
  }
  const rotRaw = parseFloat(xfrm.attrs.rot ?? "0");
  const angle = Number.isFinite(rotRaw) ? ((rotRaw / 60000) * Math.PI) / 180 : 0;
  return {
    x: rawX * scaleX,
    y: rawY * scaleY,
    w: rawW * scaleX,
    h: rawH * scaleY,
    angle,
    flipH: xfrm.attrs.flipH === "1" || xfrm.attrs.flipH === "true",
    flipV: xfrm.attrs.flipV === "1" || xfrm.attrs.flipV === "true",
  };
};

const extractTextBlock = (
  txBody: XmlNode | undefined,
  themeColors: Record<string, string>,
  ptToPx: number,
  defaultFontSizePt: number,
  defaultTextColor: string,
): ParsedTextBlock | null => {
  if (!txBody) {
    return null;
  }
  const bodyPr = findChild(txBody, "bodyPr");
  const anchor = bodyPr?.attrs.anchor;
  const verticalAlign: "top" | "middle" | "bottom" =
    anchor === "ctr" ? "middle" : anchor === "b" ? "bottom" : "top";

  const paragraphs = findChildren(txBody, "p");
  if (!paragraphs.length) {
    return null;
  }

  const lines: string[] = [];
  let detectedSizePt: number | null = null;
  let detectedColor: string | null = null;
  let detectedFontFamily: number | null = null;
  let detectedAlign: "left" | "center" | "right" = "left";
  let alignLocked = false;
  let anyBold = false;
  let autoNumCounter = 0;

  for (const p of paragraphs) {
    const pPr = findChild(p, "pPr");
    if (!alignLocked && pPr?.attrs.algn) {
      if (pPr.attrs.algn === "ctr") {
        detectedAlign = "center";
      } else if (pPr.attrs.algn === "r") {
        detectedAlign = "right";
      } else {
        detectedAlign = "left";
      }
      alignLocked = true;
    }

    let bulletPrefix = "";
    const hasNoBullet = Boolean(findChild(pPr, "buNone"));
    const buChar = findChild(pPr, "buChar");
    const buAutoNum = findChild(pPr, "buAutoNum");
    const lvl = parseInt(pPr?.attrs.lvl ?? "0", 10) || 0;
    const indent = lvl > 0 ? "  ".repeat(Math.min(lvl, 3)) : "";
    if (!hasNoBullet && buChar?.attrs.char) {
      bulletPrefix = `${indent}${buChar.attrs.char} `;
    } else if (!hasNoBullet && buAutoNum) {
      autoNumCounter++;
      bulletPrefix = `${indent}${autoNumCounter}. `;
    } else {
      autoNumCounter = 0;
    }

    // Collect run text, line breaks, and non-slidenum fields
    let lineText = "";
    let onlySlideNum = true;
    for (const child of p.children) {
      if (child.localName === "r") {
        onlySlideNum = false;
        const rPr = findChild(child, "rPr");
        if (rPr?.attrs.sz && detectedSizePt === null) {
          const sz = parseInt(rPr.attrs.sz, 10) / 100;
          if (Number.isFinite(sz) && sz > 0) {
            detectedSizePt = sz;
          }
        }
        if (rPr?.attrs.b === "1" || rPr?.attrs.b === "true") {
          anyBold = true;
        }
        if (!detectedColor && rPr) {
          const col = extractColorFromFillNode(rPr, themeColors);
          if (col.color) {
            detectedColor = col.color;
          }
        }
        if (detectedFontFamily === null && rPr) {
          const latin = findChild(rPr, "latin");
          if (latin?.attrs.typeface) {
            detectedFontFamily = mapPptxFontFamily(latin.attrs.typeface);
          }
        }
        const tNode = findChild(child, "t");
        if (tNode) {
          lineText += tNode.text;
        }
      } else if (child.localName === "br") {
        lineText += "\n";
      } else if (child.localName === "fld") {
        if (child.attrs.type !== "slidenum") {
          onlySlideNum = false;
          const tNode = findChild(child, "t");
          if (tNode) {
            lineText += tNode.text;
          }
        }
      }
    }

    if (onlySlideNum && !lineText.trim()) {
      continue;
    }

    const cleanedLine = lineText.replace(/\u000b/g, "\n");
    if (cleanedLine.trim()) {
      lines.push(`${bulletPrefix}${cleanedLine}`);
    } else if (lines.length > 0) {
      lines.push("");
    }
  }

  // Trim trailing empty lines
  while (lines.length > 0 && !lines[lines.length - 1].trim()) {
    lines.pop();
  }
  const fullText = lines.join("\n").trim();
  if (!fullText) {
    return null;
  }

  const finalSizePt = detectedSizePt ?? defaultFontSizePt;
  const fontSizePx = Math.max(12, Math.min(88, Math.round(finalSizePt * ptToPx)));

  return {
    text: fullText,
    fontSizePx,
    fontFamily: detectedFontFamily ?? FONT_FAMILY.Nunito,
    color: detectedColor ?? defaultTextColor,
    textAlign: detectedAlign,
    verticalAlign,
    isBold: anyBold,
  };
};

const extractNotesText = (notesXml: XmlNode): string => {
  const spNodes = findDescendants(notesXml, "sp");
  const blocks: string[] = [];
  for (const sp of spNodes) {
    const ph = findDescendant(sp, "ph");
    // Only extract body placeholder notes (skip slide image & slide number boxes)
    if (ph && ph.attrs.type && ph.attrs.type !== "body") {
      continue;
    }
    const txBody = findChild(sp, "txBody");
    if (!txBody) {
      continue;
    }
    const paras = findChildren(txBody, "p");
    for (const p of paras) {
      let line = "";
      for (const child of p.children) {
        if (child.localName === "r") {
          const t = findChild(child, "t");
          if (t) {
            line += t.text;
          }
        } else if (child.localName === "br") {
          line += "\n";
        } else if (child.localName === "fld" && child.attrs.type !== "slidenum") {
          const t = findChild(child, "t");
          if (t) {
            line += t.text;
          }
        }
      }
      if (line.trim()) {
        blocks.push(line.trimEnd());
      }
    }
  }
  return blocks.join("\n").trim();
};

const isDarkHex = (hex: string): boolean => {
  const clean = hex.replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    return false;
  }
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 115;
};

/**
 * Parses a `.pptx` binary buffer into Excalideck slides, editable shapes/text/arrows/tables,
 * embedded image files, and PowerPoint speaker notes — 100% locally with zero dependencies!
 */
export const parsePptxBuffer = async (
  bytes: Uint8Array,
  fallbackTitle = "Imported PowerPoint",
): Promise<ParsedPptxDeck> => {
  const zip = await extractZipArchive(bytes);
  const textDecoder = new TextDecoder("utf-8");

  const readXmlPart = (partPath: string): XmlNode | null => {
    const raw = zip.get(partPath);
    if (!raw) {
      return null;
    }
    return parseXml(textDecoder.decode(raw));
  };

  const readRelsMap = (
    partPath: string,
  ): Map<string, { target: string; type: string }> => {
    const map = new Map<string, { target: string; type: string }>();
    const relsXml = readXmlPart(getRelsPathFor(partPath));
    if (!relsXml) {
      return map;
    }
    for (const rel of findDescendants(relsXml, "Relationship")) {
      const id = rel.attrs.Id;
      const target = rel.attrs.Target;
      const type = rel.attrs.Type ?? "";
      if (id && target) {
        map.set(id, {
          target: resolveRelativeZipPath(partPath, target),
          type,
        });
      }
    }
    return map;
  };

  // 1. Metadata from docProps/core.xml
  let title = fallbackTitle;
  let author = "";
  const coreXml = readXmlPart("docProps/core.xml");
  if (coreXml) {
    const tNode = findDescendant(coreXml, "title");
    if (tNode?.text.trim()) {
      title = tNode.text.trim();
    }
    const cNode = findDescendant(coreXml, "creator");
    if (cNode?.text.trim()) {
      author = cNode.text.trim();
    }
  }

  // 2. Presentation structure, slide size & order
  const presPath = "ppt/presentation.xml";
  const presXml = readXmlPart(presPath);
  if (!presXml) {
    throw new Error("Invalid .pptx file: missing ppt/presentation.xml.");
  }
  const presRels = readRelsMap(presPath);

  const sldSz = findDescendant(presXml, "sldSz");
  const slideCx = parseFloat(sldSz?.attrs.cx ?? "12192000") || 12192000;
  const slideCy = parseFloat(sldSz?.attrs.cy ?? "6858000") || 6858000;
  const aspectRatio: SlideAspectRatio =
    slideCx / Math.max(1, slideCy) < 1.52 ? "4:3" : "16:9";
  const dims = SLIDE_DIMENSIONS[aspectRatio];
  const scaleX = dims.width / slideCx;
  const scaleY = dims.height / slideCy;
  // 1 pt = 12700 EMU -> convert OOXML pt directly to slide pixels!
  const ptToPx = 12700 * ((scaleX + scaleY) / 2);

  // 3. Theme palette resolution (ppt/theme/theme1.xml or linked theme)
  const themeColors: Record<string, string> = { ...DEFAULT_THEME_COLORS };
  let themePath = "ppt/theme/theme1.xml";
  for (const rel of presRels.values()) {
    if (rel.type.endsWith("/theme")) {
      themePath = rel.target;
      break;
    }
  }
  const themeXml = readXmlPart(themePath);
  if (themeXml) {
    const clrScheme = findDescendant(themeXml, "clrScheme");
    if (clrScheme) {
      for (const child of clrScheme.children) {
        const srgb = findChild(child, "srgbClr");
        const sys = findChild(child, "sysClr");
        const val = srgb?.attrs.val || sys?.attrs.lastClr;
        if (val && /^[0-9a-fA-F]{6}$/.test(val)) {
          themeColors[child.localName] = `#${val.toLowerCase()}`;
        }
      }
      themeColors.bg1 = themeColors.lt1;
      themeColors.tx1 = themeColors.dk1;
      themeColors.bg2 = themeColors.lt2;
      themeColors.tx2 = themeColors.dk2;
    }
  }

  // 4. Resolve ordered slide paths
  const slidePaths: string[] = [];
  const sldIds = findDescendants(presXml, "sldId");
  for (const sldId of sldIds) {
    const rId = sldId.attrs["r:id"] || sldId.attrs.id;
    const rel = rId ? presRels.get(rId) : undefined;
    if (rel?.target && zip.has(rel.target)) {
      slidePaths.push(rel.target);
    }
  }
  // Fallback if sldIdLst had unusual rel keys: sort ppt/slides/slideN.xml numerically
  if (slidePaths.length === 0) {
    const fallback = [...zip.keys()]
      .filter((k) => /^ppt\/slides\/slide\d+\.xml$/i.test(k))
      .sort((a, b) => {
        const na = parseInt(a.match(/slide(\d+)/i)?.[1] ?? "0", 10);
        const nb = parseInt(b.match(/slide(\d+)/i)?.[1] ?? "0", 10);
        return na - nb;
      });
    slidePaths.push(...fallback);
  }

  if (slidePaths.length === 0) {
    throw new Error("No slides found inside this .pptx presentation.");
  }

  // Cache layout placeholders & backgrounds
  const layoutCache = new Map<
    string,
    {
      bgColor: string | null;
      placeholders: Map<string, XfrmBox>;
    }
  >();

  const getLayoutInfo = (layoutPath: string | undefined) => {
    if (!layoutPath) {
      return { bgColor: null, placeholders: new Map<string, XfrmBox>() };
    }
    const cached = layoutCache.get(layoutPath);
    if (cached) {
      return cached;
    }
    const placeholders = new Map<string, XfrmBox>();
    let bgColor: string | null = null;
    const xml = readXmlPart(layoutPath);
    if (xml) {
      const bgPr = findDescendant(xml, "bgPr");
      bgColor = extractColorFromFillNode(bgPr, themeColors).color;
      for (const sp of findDescendants(xml, "sp")) {
        const ph = findDescendant(sp, "ph");
        const xfrm = findDescendant(sp, "xfrm");
        const box = parseXfrm(xfrm, scaleX, scaleY);
        if (ph && box) {
          const phKey = `${ph.attrs.type ?? "body"}:${ph.attrs.idx ?? ""}`;
          placeholders.set(phKey, box);
          if (ph.attrs.type && !placeholders.has(ph.attrs.type)) {
            placeholders.set(ph.attrs.type, box);
          }
        }
      }
      // Inherit master background if layout didn't define one
      if (!bgColor) {
        const layoutRels = readRelsMap(layoutPath);
        for (const rel of layoutRels.values()) {
          if (rel.type.endsWith("/slideMaster")) {
            const masterXml = readXmlPart(rel.target);
            const masterBg = extractColorFromFillNode(
              findDescendant(masterXml ?? undefined, "bgPr"),
              themeColors,
            ).color;
            if (masterBg) {
              bgColor = masterBg;
            }
            break;
          }
        }
      }
    }
    const info = { bgColor, placeholders };
    layoutCache.set(layoutPath, info);
    return info;
  };

  // Deduplicate identical embedded media files across slides
  const mediaFileIdMap = new Map<string, FileId>();
  const binaryFiles: Record<FileId, BinaryFileData> = {};

  const getOrRegisterMedia = (mediaPath: string): FileId | null => {
    const existing = mediaFileIdMap.get(mediaPath);
    if (existing) {
      return existing;
    }
    const raw = zip.get(mediaPath);
    if (!raw) {
      return null;
    }
    const mimeType = inferImageMimeType(mediaPath);
    if (!mimeType) {
      return null;
    }
    const fileId = `pptx-${randomId()}` as FileId;
    const b64 = uint8ArrayToBase64(raw);
    const now = Date.now();
    binaryFiles[fileId] = {
      id: fileId,
      mimeType,
      dataURL: `data:${mimeType};base64,${b64}` as DataURL,
      created: now,
      lastRetrieved: now,
    };
    mediaFileIdMap.set(mediaPath, fileId);
    return fileId;
  };

  const parsedSlides: ParsedPptxSlide[] = [];

  for (let sIdx = 0; sIdx < slidePaths.length; sIdx++) {
    const slidePath = slidePaths[sIdx];
    const slideXml = readXmlPart(slidePath);
    if (!slideXml) {
      continue;
    }
    const slideRels = readRelsMap(slidePath);

    let layoutPath: string | undefined;
    let notesPath: string | undefined;
    for (const rel of slideRels.values()) {
      if (rel.type.endsWith("/slideLayout")) {
        layoutPath = rel.target;
      } else if (rel.type.endsWith("/notesSlide")) {
        notesPath = rel.target;
      }
    }
    const layoutInfo = getLayoutInfo(layoutPath);

    // Speaker notes
    let notes = "";
    if (notesPath) {
      const notesXml = readXmlPart(notesPath);
      if (notesXml) {
        notes = extractNotesText(notesXml);
      }
    }

    // Slide background color
    const cSld = findDescendant(slideXml, "cSld");
    const bgNode = findChild(cSld, "bg");
    const bgPr = findChild(bgNode, "bgPr");
    const bgRef = findChild(bgNode, "bgRef");
    const slideBgColor =
      extractColorFromFillNode(bgPr, themeColors).color ??
      extractColorFromFillNode(bgRef, themeColors).color ??
      layoutInfo.bgColor ??
      themeColors.bg1 ??
      "#ffffff";

    const defaultTextColor = isDarkHex(slideBgColor)
      ? "#f1f3f5"
      : themeColors.tx1 || "#1b1b1f";

    const skeletons: any[] = [];
    const images: ParsedPptxSlide["images"] = [];
    let slideTitle = cSld?.attrs.name?.trim() || "";
    if (/^slide\s*\d*$/i.test(slideTitle)) {
      slideTitle = "";
    }
    let fallbackHeading = "";
    let fallbackHeadingSize = 0;

    // Coordinate transform for nested <p:grpSp> groups
    const mapGroupBox = (
      childBox: XfrmBox,
      parentTransform: {
        tx: number;
        ty: number;
        sx: number;
        sy: number;
        chOffX: number;
        chOffY: number;
      } | null,
    ): XfrmBox => {
      if (!parentTransform) {
        return childBox;
      }
      return {
        ...childBox,
        x: parentTransform.tx + (childBox.x - parentTransform.chOffX) * parentTransform.sx,
        y: parentTransform.ty + (childBox.y - parentTransform.chOffY) * parentTransform.sy,
        w: childBox.w * parentTransform.sx,
        h: childBox.h * parentTransform.sy,
      };
    };

    const walkShapeTree = (
      container: XmlNode | undefined,
      groupTransform: {
        tx: number;
        ty: number;
        sx: number;
        sy: number;
        chOffX: number;
        chOffY: number;
      } | null,
    ) => {
      if (!container) {
        return;
      }
      for (const node of container.children) {
        if (node.localName === "grpSp") {
          const grpSpPr = findChild(node, "grpSpPr");
          const xfrm = findChild(grpSpPr, "xfrm");
          const grpBox = parseXfrm(xfrm, scaleX, scaleY);
          const chOff = findChild(xfrm, "chOff");
          const chExt = findChild(xfrm, "chExt");
          if (grpBox && chOff && chExt) {
            const mappedGrp = mapGroupBox(grpBox, groupTransform);
            const chW = (parseFloat(chExt.attrs.cx ?? "1") || 1) * scaleX;
            const chH = (parseFloat(chExt.attrs.cy ?? "1") || 1) * scaleY;
            const chOffX = (parseFloat(chOff.attrs.x ?? "0") || 0) * scaleX;
            const chOffY = (parseFloat(chOff.attrs.y ?? "0") || 0) * scaleY;
            walkShapeTree(node, {
              tx: mappedGrp.x,
              ty: mappedGrp.y,
              sx: chW > 0 ? mappedGrp.w / chW : 1,
              sy: chH > 0 ? mappedGrp.h / chH : 1,
              chOffX,
              chOffY,
            });
          } else {
            walkShapeTree(node, groupTransform);
          }
          continue;
        }

        // 1. Embedded Image (<p:pic>)
        if (node.localName === "pic") {
          const spPr = findChild(node, "spPr");
          const rawBox = parseXfrm(findChild(spPr, "xfrm"), scaleX, scaleY);
          const blip = findDescendant(node, "blip");
          const rId = blip?.attrs["r:embed"] || blip?.attrs.embed;
          const rel = rId ? slideRels.get(rId) : undefined;
          if (rawBox && rel?.target) {
            const fileId = getOrRegisterMedia(rel.target);
            if (fileId) {
              const box = mapGroupBox(rawBox, groupTransform);
              images.push({
                fileId,
                x: box.x,
                y: box.y,
                width: Math.max(8, box.w),
                height: Math.max(8, box.h),
                angle: box.angle,
              });
            }
          }
          continue;
        }

        // 2. Connector / Arrow (<p:cxnSp>)
        if (node.localName === "cxnSp") {
          const spPr = findChild(node, "spPr");
          const rawBox = parseXfrm(findChild(spPr, "xfrm"), scaleX, scaleY);
          if (!rawBox) {
            continue;
          }
          const box = mapGroupBox(rawBox, groupTransform);
          const ln = findChild(spPr, "ln");
          const strokeInfo = extractColorFromFillNode(ln, themeColors);
          const strokeColor = strokeInfo.color ?? themeColors.accent1 ?? "#6965db";
          const strokeWidth = ln?.attrs.w
            ? Math.max(1.5, Math.min(6, (parseFloat(ln.attrs.w) / 12700) * 1.25))
            : 2.2;
          const dashVal = findChild(ln, "prstDash")?.attrs.val ?? "";
          const strokeStyle =
            dashVal.includes("dot")
              ? "dotted"
              : dashVal.includes("dash")
              ? "dashed"
              : "solid";

          const headEnd = findChild(ln, "headEnd")?.attrs.type;
          const tailEnd = findChild(ln, "tailEnd")?.attrs.type;
          const hasStartArrow = Boolean(headEnd && headEnd !== "none");
          const hasEndArrow = Boolean(tailEnd && tailEnd !== "none");

          const sx = box.flipH ? box.w : 0;
          const sy = box.flipV ? box.h : 0;
          const ex = box.flipH ? 0 : box.w;
          const ey = box.flipV ? 0 : box.h;

          skeletons.push({
            type: hasStartArrow || hasEndArrow ? "arrow" : "line",
            x: box.x + sx,
            y: box.y + sy,
            points: [
              [0, 0],
              [ex - sx, ey - sy],
            ],
            strokeColor,
            strokeWidth,
            strokeStyle,
            startArrowhead: hasStartArrow ? "arrow" : null,
            endArrowhead: hasEndArrow ? "arrow" : null,
          });
          continue;
        }

        // 3. Table (<p:graphicFrame><a:graphic>...<a:tbl>)
        if (node.localName === "graphicFrame") {
          const tbl = findDescendant(node, "tbl");
          if (!tbl) {
            continue;
          }
          const rawBox = parseXfrm(findChild(node, "xfrm"), scaleX, scaleY);
          if (!rawBox) {
            continue;
          }
          const box = mapGroupBox(rawBox, groupTransform);
          const gridCols = findDescendants(findChild(tbl, "tblGrid"), "gridCol");
          const rows = findChildren(tbl, "tr");
          if (!gridCols.length || !rows.length) {
            continue;
          }
          const rawColWidths = gridCols.map(
            (c) => parseFloat(c.attrs.w ?? "1000000") || 1000000,
          );
          const sumColW = rawColWidths.reduce((a, b) => a + b, 0) || 1;
          const colWidths = rawColWidths.map((cw) => (cw / sumColW) * box.w);

          const rawRowHeights = rows.map(
            (r) => parseFloat(r.attrs.h ?? "450000") || 450000,
          );
          const sumRowH = rawRowHeights.reduce((a, b) => a + b, 0) || 1;
          const rowHeights = rawRowHeights.map((rh) => (rh / sumRowH) * box.h);

          let curY = box.y;
          rows.forEach((tr, rIdx) => {
            const cells = findChildren(tr, "tc");
            const rh = Math.max(28, rowHeights[rIdx]);
            let curX = box.x;
            cells.forEach((tc, cIdx) => {
              const cw = Math.max(36, colWidths[cIdx] ?? box.w / Math.max(1, cells.length));
              const tcPr = findChild(tc, "tcPr");
              const fill = extractColorFromFillNode(tcPr, themeColors);
              const cellBg =
                fill.color ??
                (rIdx === 0
                  ? themeColors.accent1 || "#e3e2fe"
                  : rIdx % 2 === 1
                  ? "#ffffff"
                  : "#f6f6fb");
              const cellDefaultText = isDarkHex(cellBg) ? "#ffffff" : "#1b1b1f";
              const txt = extractTextBlock(
                findChild(tc, "txBody"),
                themeColors,
                ptToPx,
                rIdx === 0 ? 15 : 14,
                cellDefaultText,
              );
              skeletons.push({
                type: "rectangle",
                x: curX,
                y: curY,
                width: cw,
                height: rh,
                strokeColor: themeColors.dk2 || "#b8b8c8",
                backgroundColor: cellBg,
                fillStyle: "solid",
                strokeWidth: 1.5,
                ...(txt
                  ? {
                      label: {
                        text: txt.text,
                        fontSize: Math.min(20, txt.fontSizePx),
                        fontFamily: txt.fontFamily,
                        strokeColor: txt.color,
                        textAlign: txt.textAlign,
                      },
                    }
                  : {}),
              });
              curX += cw;
            });
            curY += rh;
          });
          continue;
        }

        // 4. Shape or Text Box (<p:sp>)
        if (node.localName === "sp") {
          const nvSpPr = findChild(node, "nvSpPr");
          const ph = findDescendant(nvSpPr, "ph");
          const phType = ph?.attrs.type ?? "";
          const phKey = `${phType || "body"}:${ph?.attrs.idx ?? ""}`;
          // Skip slide number / footer / date placeholders (Excalideck manages masters)
          if (phType === "sldNum" || phType === "dt") {
            continue;
          }

          const spPr = findChild(node, "spPr");
          let rawBox = parseXfrm(findChild(spPr, "xfrm"), scaleX, scaleY);
          if (!rawBox && ph) {
            rawBox =
              layoutInfo.placeholders.get(phKey) ??
              layoutInfo.placeholders.get(phType) ??
              null;
          }
          if (!rawBox) {
            // Sensible default fallback for unpositioned title/body placeholders
            if (phType === "title" || phType === "ctrTitle") {
              rawBox = {
                x: 72,
                y: 52,
                w: dims.width - 144,
                h: 96,
                angle: 0,
                flipH: false,
                flipV: false,
              };
            } else if (phType === "subTitle") {
              rawBox = {
                x: 72,
                y: 164,
                w: dims.width - 144,
                h: 80,
                angle: 0,
                flipH: false,
                flipV: false,
              };
            } else if (phType === "body" || ph) {
              rawBox = {
                x: 72,
                y: 175,
                w: dims.width - 144,
                h: dims.height - 245,
                angle: 0,
                flipH: false,
                flipV: false,
              };
            } else {
              continue;
            }
          }

          const box = mapGroupBox(rawBox, groupTransform);
          if (box.w < 2 && box.h < 2) {
            continue;
          }

          const prstGeom = findChild(spPr, "prstGeom")?.attrs.prst ?? "";
          const fillInfo = extractColorFromFillNode(spPr, themeColors);
          const ln = findChild(spPr, "ln");
          const lineInfo = extractColorFromFillNode(ln, themeColors);
          const styleNode = findChild(node, "style");
          const styleFillRef = !fillInfo.color && !fillInfo.isNoFill
            ? extractColorFromFillNode(findChild(styleNode, "fillRef"), themeColors)
            : { color: null };
          const styleLnRef = !lineInfo.color && !lineInfo.isNoFill
            ? extractColorFromFillNode(findChild(styleNode, "lnRef"), themeColors)
            : { color: null };

          const cNvSpPr = findChild(nvSpPr, "cNvSpPr");
          const isExplicitTextBox =
            cNvSpPr?.attrs.txBox === "1" ||
            cNvSpPr?.attrs.txBox === "true" ||
            Boolean(ph);

          const bgColor = fillInfo.color ?? (isExplicitTextBox ? null : styleFillRef.color);
          const strokeColor = lineInfo.color ?? (isExplicitTextBox ? null : styleLnRef.color);
          const hasVisibleBox = Boolean(bgColor || strokeColor);

          const defaultPt =
            phType === "title" || phType === "ctrTitle"
              ? 36
              : phType === "subTitle"
              ? 22
              : 18;
          const boxTextDefaultColor = bgColor
            ? isDarkHex(bgColor)
              ? "#ffffff"
              : "#1b1b1f"
            : defaultTextColor;

          const txBlock = extractTextBlock(
            findChild(node, "txBody"),
            themeColors,
            ptToPx,
            defaultPt,
            boxTextDefaultColor,
          );

          // Capture slide title from title placeholder or top prominent heading
          if (txBlock?.text) {
            const firstLine = txBlock.text.split("\n")[0].trim();
            if ((phType === "title" || phType === "ctrTitle") && !slideTitle) {
              slideTitle = firstLine;
            } else if (
              box.y < dims.height * 0.42 &&
              txBlock.fontSizePx > fallbackHeadingSize
            ) {
              fallbackHeading = firstLine;
              fallbackHeadingSize = txBlock.fontSizePx;
            }
          }

          if (!hasVisibleBox && !txBlock) {
            continue;
          }

          // Pure line geometry
          if (prstGeom === "line" || prstGeom === "straightConnector1") {
            skeletons.push({
              type: "line",
              x: box.x,
              y: box.y,
              points: [
                [0, 0],
                [box.w, box.h],
              ],
              strokeColor: strokeColor ?? themeColors.accent1 ?? "#6965db",
              strokeWidth: ln?.attrs.w
                ? Math.max(1.5, Math.min(6, (parseFloat(ln.attrs.w) / 12700) * 1.25))
                : 2,
            });
            continue;
          }

          // Transparent text box -> pure editable Excalidraw text element
          if (!hasVisibleBox && txBlock) {
            skeletons.push({
              type: "text",
              x: box.x,
              y: box.y,
              width: Math.max(40, box.w),
              text: txBlock.text,
              fontSize: txBlock.fontSizePx,
              fontFamily: txBlock.fontFamily,
              strokeColor: txBlock.color,
              textAlign: txBlock.textAlign,
              angle: box.angle,
            });
            continue;
          }

          // Styled shape (rectangle / ellipse / diamond) with optional bound label!
          const shapeType: "rectangle" | "ellipse" | "diamond" =
            prstGeom === "ellipse" || prstGeom === "oval"
              ? "ellipse"
              : prstGeom === "diamond" || prstGeom === "flowChartDecision"
              ? "diamond"
              : "rectangle";
          const isRounded =
            shapeType === "rectangle" &&
            (prstGeom === "roundRect" ||
              prstGeom === "snip2SameRect" ||
              prstGeom.includes("Round") ||
              prstGeom === "flowChartTerminator");
          const strokeWidth = ln?.attrs.w
            ? Math.max(1.5, Math.min(6, (parseFloat(ln.attrs.w) / 12700) * 1.25))
            : strokeColor
            ? 2
            : 1;
          const dashVal = findChild(ln, "prstDash")?.attrs.val ?? "";
          const strokeStyle =
            dashVal.includes("dot")
              ? "dotted"
              : dashVal.includes("dash")
              ? "dashed"
              : "solid";

          skeletons.push({
            type: shapeType,
            x: box.x,
            y: box.y,
            width: Math.max(16, box.w),
            height: Math.max(16, box.h),
            angle: box.angle,
            strokeColor: strokeColor ?? bgColor ?? "#1b1b1f",
            backgroundColor: bgColor ?? "transparent",
            fillStyle: "solid",
            strokeWidth,
            strokeStyle,
            opacity: fillInfo.opacity ?? 100,
            roundness: isRounded ? { type: 3 } : null,
            ...(txBlock
              ? {
                  label: {
                    text: txBlock.text,
                    fontSize: txBlock.fontSizePx,
                    fontFamily: txBlock.fontFamily,
                    strokeColor: txBlock.color,
                    textAlign: txBlock.textAlign,
                    verticalAlign: txBlock.verticalAlign,
                  },
                }
              : {}),
          });
        }
      }
    };

    walkShapeTree(findChild(cSld, "spTree"), null);

    parsedSlides.push({
      index: sIdx,
      title: (slideTitle || fallbackHeading || `Slide ${sIdx + 1}`).slice(0, 72),
      notes,
      backgroundColor: slideBgColor,
      skeletons,
      images,
    });
  }

  return {
    title: title || fallbackTitle,
    author,
    aspectRatio,
    slideWidth: dims.width,
    slideHeight: dims.height,
    slides: parsedSlides,
    files: binaryFiles,
  };
};

export interface PptxInsertOptions {
  mode?: "replace" | "append";
  autoAnimate?: boolean;
  autoAnimateOptions?: AutoAnimateOptions;
}

export interface PptxInsertResult {
  slidesImported: number;
  elementsImported: number;
  imagesImported: number;
  notesImported: number;
  firstSlideId: string | null;
  aspectRatio: SlideAspectRatio;
  deckTitle: string;
}

/**
 * Inserts a parsed PowerPoint deck directly into an ExcalidrawImperativeAPI scene
 * (works identically in browser, macOS app, and headless Node CLI).
 */
export const insertImportedPptxIntoDeck = (
  api: ExcalidrawImperativeAPI,
  parsed: ParsedPptxDeck,
  settings: DeckSettings,
  options: PptxInsertOptions = {},
): PptxInsertResult => {
  const mode = options.mode ?? "replace";
  const existingElements = mode === "replace" ? [] : [...api.getSceneElements()];
  const existingSlides =
    mode === "replace" ? [] : resolveSlides(existingElements, settings);
  const startOrder = existingSlides.length;

  const baseOffsetX = existingSlides.length
    ? Math.max(...existingSlides.map((s) => s.frame.x + s.frame.width)) + 260
    : 0;

  // Register all embedded images first so Excalidraw renders them immediately
  const fileValues = Object.values(parsed.files);
  if (fileValues.length > 0) {
    api.addFiles(fileValues);
  }

  const w = parsed.slideWidth;
  const h = parsed.slideHeight;
  const newElements: ExcalidrawElement[] = [];
  let firstSlideId: string | null = null;
  let totalChildren = 0;
  let totalImages = 0;
  let notesImported = 0;

  parsed.slides.forEach((slide, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const ox = baseOffsetX + col * (w + 260);
    const oy = row * (h + 220);
    const frameId = randomId();
    if (idx === 0) {
      firstSlideId = frameId;
    }
    if (slide.notes.trim()) {
      notesImported++;
    }

    // Offset image elements onto this slide's canvas coordinates
    const imgElements: ExcalidrawElement[] = slide.images.map((img) => {
      totalImages++;
      return newImageElement({
        type: "image",
        x: ox + img.x,
        y: oy + img.y,
        width: img.width,
        height: img.height,
        angle: img.angle as any,
        fileId: img.fileId,
        status: "saved",
        frameId,
      });
    });

    // Offset vector skeletons onto this slide's canvas coordinates
    const shiftedSkeletons = slide.skeletons.map((sk) => ({
      ...sk,
      x: (sk.x ?? 0) + ox,
      y: (sk.y ?? 0) + oy,
    }));

    const convertedVector = shiftedSkeletons.length
      ? convertToExcalidrawElements(shiftedSkeletons, {
          regenerateIds: true,
        }).map((el) => ({ ...el, frameId }))
      : [];

    const frame = newFrameElement({
      x: ox,
      y: oy,
      width: w,
      height: h,
      name: slide.title,
      customData: {
        excalideck: {
          ...DEFAULT_SLIDE_DATA,
          isSlide: true,
          order: startOrder + idx,
          transition: settings.defaultTransition,
          transitionDuration: settings.defaultDuration,
          backgroundColor: slide.backgroundColor,
          pattern: "none",
          notes: slide.notes,
        } satisfies SlideCustomData,
      },
    });
    (frame as any).id = frameId;

    // Layer images behind vector text/shapes so slide backgrounds/photos never cover text!
    const slideChildren = [...imgElements, ...convertedVector];
    totalChildren += slideChildren.length;
    newElements.push(...slideChildren, frame);
  });

  const combined = [...existingElements, ...newElements];
  api.updateScene({
    elements: syncInvalidIndices(combined as OrderedExcalidrawElement[]),
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  });

  if (options.autoAnimate && parsed.slides.length > 0) {
    runAutomaticaAnimator(
      api,
      { ...settings, aspectRatio: parsed.aspectRatio },
      options.autoAnimateOptions ?? {
        style: "editorial-sketch",
        pacing: "click-beats",
        intensity: "light",
        choreographTransitions: true,
      },
    );
  }

  return {
    slidesImported: parsed.slides.length,
    elementsImported: totalChildren,
    imagesImported: totalImages,
    notesImported,
    firstSlideId,
    aspectRatio: parsed.aspectRatio,
    deckTitle: parsed.title,
  };
};

/**
 * Convenience browser helper to read a File object (`*.pptx`) and parse it.
 */
export const loadFromPptxFile = async (file: File): Promise<ParsedPptxDeck> => {
  const buf = await file.arrayBuffer();
  const stem = file.name.replace(/\.pptx$/i, "").trim() || "Imported PowerPoint";
  return parsePptxBuffer(new Uint8Array(buf), stem);
};
