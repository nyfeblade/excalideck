import {
  CaptureUpdateAction,
  exportScene,
  serializeAsJSON,
} from "@excalidraw/excalidraw";
import { serializeSvg } from "@excalidraw/excalidraw/scene/export";
import { restoreElements } from "@excalidraw/excalidraw/data/restore";
import { syncInvalidIndices } from "@excalidraw/element";

import type { OrderedExcalidrawElement } from "@excalidraw/element/types";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

import { getDeckTheme } from "./themes";
import type { DeckSettings, ResolvedSlide } from "./types";

const downloadBlob = (blob: Blob, filename: string) => {
  // Native macOS Excalideck.app bridge: opens a real NSSavePanel!
  const nativeBridge = (window as any).webkit?.messageHandlers
    ?.excalideckSaveFile;
  if (nativeBridge && typeof nativeBridge.postMessage === "function") {
    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = String(reader.result || "");
      const base64 = dataUrl.includes(",") ? dataUrl.split(",")[1] : dataUrl;
      nativeBridge.postMessage({
        filename,
        mimeType: blob.type || "application/octet-stream",
        base64,
      });
    };
    reader.readAsDataURL(blob);
    return;
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
};

const safeFilename = (title: string, ext: string) =>
  `${(title || "excalideck")
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "") || "excalideck"}.${ext}`;

const base64ToUint8Array = (b64: string): Uint8Array => {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
};

const escapeXml = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

const escapeHtml = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

// ============================================================================
// Zero-Dependency Standards-Compliant PKZIP Store Builder (for PPTX & Packs!)
// ============================================================================

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

const crc32 = (bytes: Uint8Array): number => {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC32_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
};

export interface ZipEntryInput {
  name: string;
  data: Uint8Array | string;
}

export const buildZipArchive = (entries: ZipEntryInput[]): Uint8Array => {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const dataBytes =
      typeof entry.data === "string" ? encoder.encode(entry.data) : entry.data;
    const sum = crc32(dataBytes);

    // Local File Header (30 bytes + filename)
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true); // local file header sig
    lv.setUint16(4, 20, true); // version needed (2.0)
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true); // compression: 0 (store)
    lv.setUint16(10, 0, true); // mod time
    lv.setUint16(12, 0x5421, true); // mod date
    lv.setUint32(14, sum, true); // crc32
    lv.setUint32(18, dataBytes.length, true); // compressed size
    lv.setUint32(22, dataBytes.length, true); // uncompressed size
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    // Central Directory Header (46 bytes + filename)
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true); // central dir sig
    cv.setUint16(4, 20, true); // version made by
    cv.setUint16(6, 20, true); // version needed
    cv.setUint16(8, 0x0800, true); // UTF-8
    cv.setUint16(10, 0, true); // store
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x5421, true);
    cv.setUint32(16, sum, true);
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, dataBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true); // relative offset of local header
    centralHeader.set(nameBytes, 46);

    localParts.push(localHeader, dataBytes);
    centralParts.push(centralHeader);
    offset += localHeader.length + dataBytes.length;
  }

  const centralSize = centralParts.reduce((acc, p) => acc + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true); // EOCD sig
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalLen = offset + centralSize + eocd.length;
  const out = new Uint8Array(totalLen);
  let cursor = 0;
  for (const p of localParts) {
    out.set(p, cursor);
    cursor += p.length;
  }
  for (const p of centralParts) {
    out.set(p, cursor);
    cursor += p.length;
  }
  out.set(eocd, cursor);
  return out;
};

// ============================================================================
// Standards-Compliant OOXML PowerPoint (.pptx) Export with Speaker Notes!
// Opens cleanly in Microsoft PowerPoint, Apple Keynote, and Google Slides.
// ============================================================================

export const buildPptxArchive = (opts: {
  title: string;
  aspectRatio: "16:9" | "4:3";
  slides: {
    title: string;
    notes: string;
    pngBytes: Uint8Array;
  }[];
}): Uint8Array => {
  const { title, aspectRatio, slides } = opts;
  // Standard PowerPoint EMUs (914400 EMU = 1 inch)
  // 16:9 = 13.333" x 7.5" -> 12192000 x 6858000
  // 4:3  = 10" x 7.5"     -> 9144000 x 6858000
  const slideCx = aspectRatio === "4:3" ? 9144000 : 12192000;
  const slideCy = 6858000;
  const nowIso = new Date().toISOString();

  const entries: ZipEntryInput[] = [];

  // 1. [Content_Types].xml
  const slideOverrides = slides
    .map(
      (_, idx) => `  <Override PartName="/ppt/slides/slide${
        idx + 1
      }.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>
  <Override PartName="/ppt/notesSlides/notesSlide${
    idx + 1
  }.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.notesSlide+xml"/>`,
    )
    .join("\n");

  entries.push({
    name: "[Content_Types].xml",
    data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Default Extension="png" ContentType="image/png"/>
  <Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>
  <Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>
  <Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>
  <Override PartName="/ppt/notesMasters/notesMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.notesMaster+xml"/>
  <Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>
  <Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
  <Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>
${slideOverrides}
</Types>`,
  });

  // 2. _rels/.rels
  entries.push({
    name: "_rels/.rels",
    data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>
</Relationships>`,
  });

  // 3. docProps
  entries.push({
    name: "docProps/core.xml",
    data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <dc:title>${escapeXml(title || "Excalideck")}</dc:title>
  <dc:creator>Excalideck</dc:creator>
  <dcterms:created xsi:type="dcterms:W3CDTF">${nowIso}</dcterms:created>
  <dcterms:modified xsi:type="dcterms:W3CDTF">${nowIso}</dcterms:modified>
</cp:coreProperties>`,
  });

  entries.push({
    name: "docProps/app.xml",
    data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties">
  <Application>Excalideck</Application>
  <Slides>${slides.length}</Slides>
</Properties>`,
  });

  // 4. ppt/presentation.xml & rels
  const sldIdList = slides
    .map(
      (_, idx) =>
        `    <p:sldId id="${256 + idx}" r:id="rId${idx + 4}"/>`,
    )
    .join("\n");

  entries.push({
    name: "ppt/presentation.xml",
    data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:sldMasterIdLst>
    <p:sldMasterId id="2147483648" r:id="rId1"/>
  </p:sldMasterIdLst>
  <p:notesMasterIdLst>
    <p:notesMasterId r:id="rId2"/>
  </p:notesMasterIdLst>
  <p:sldIdLst>
${sldIdList}
  </p:sldIdLst>
  <p:sldSz cx="${slideCx}" cy="${slideCy}"${
      aspectRatio === "4:3" ? ' type="screen4x3"' : ' type="screen16x9"'
    }/>
  <p:notesSz cx="6858000" cy="9144000"/>
</p:presentation>`,
  });

  const presSlideRels = slides
    .map(
      (_, idx) =>
        `  <Relationship Id="rId${
          idx + 4
        }" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${
          idx + 1
        }.xml"/>`,
    )
    .join("\n");

  entries.push({
    name: "ppt/_rels/presentation.xml.rels",
    data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/notesMaster" Target="notesMasters/notesMaster1.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="theme/theme1.xml"/>
${presSlideRels}
</Relationships>`,
  });

  // 5. Theme, SlideMaster, SlideLayout, NotesMaster
  entries.push({
    name: "ppt/theme/theme1.xml",
    data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Excalideck">
  <a:themeElements>
    <a:clrScheme name="Excalideck">
      <a:dk1><a:srgbClr val="1B1B1F"/></a:dk1>
      <a:lt1><a:srgbClr val="FFFFFF"/></a:lt1>
      <a:dk2><a:srgbClr val="3D3D4E"/></a:dk2>
      <a:lt2><a:srgbClr val="F5F5FA"/></a:lt2>
      <a:accent1><a:srgbClr val="6965DB"/></a:accent1>
      <a:accent2><a:srgbClr val="1971C2"/></a:accent2>
      <a:accent3><a:srgbClr val="E8590C"/></a:accent3>
      <a:accent4><a:srgbClr val="2B8A3E"/></a:accent4>
      <a:accent5><a:srgbClr val="A8A5FF"/></a:accent5>
      <a:accent6><a:srgbClr val="66D9E8"/></a:accent6>
      <a:hlink><a:srgbClr val="6965DB"/></a:hlink>
      <a:folHlink><a:srgbClr val="4A47B1"/></a:folHlink>
    </a:clrScheme>
    <a:fontScheme name="Excalideck">
      <a:majorFont><a:latin typeface="Helvetica Neue"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont>
      <a:minorFont><a:latin typeface="Helvetica Neue"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont>
    </a:fontScheme>
    <a:fmtScheme name="Excalideck">
      <a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst>
      <a:lnStyleLst><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="25400"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="38100"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst>
      <a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst>
      <a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst>
    </a:fmtScheme>
  </a:themeElements>
</a:theme>`,
  });

  entries.push({
    name: "ppt/slideMasters/slideMaster1.xml",
    data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld>
  <p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>
  <p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst>
</p:sldMaster>`,
  });

  entries.push({
    name: "ppt/slideMasters/_rels/slideMaster1.xml.rels",
    data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/>
</Relationships>`,
  });

  entries.push({
    name: "ppt/slideLayouts/slideLayout1.xml",
    data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank">
  <p:cSld name="Blank"><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sldLayout>`,
  });

  entries.push({
    name: "ppt/slideLayouts/_rels/slideLayout1.xml.rels",
    data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/>
</Relationships>`,
  });

  entries.push({
    name: "ppt/notesMasters/notesMaster1.xml",
    data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:notesMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld>
  <p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>
</p:notesMaster>`,
  });

  entries.push({
    name: "ppt/notesMasters/_rels/notesMaster1.xml.rels",
    data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/>
</Relationships>`,
  });

  // 6. Per-Slide Media, Slide XML, and Speaker Notes XML!
  slides.forEach((slide, idx) => {
    const n = idx + 1;

    entries.push({
      name: `ppt/media/slide${n}.png`,
      data: slide.pngBytes,
    });

    entries.push({
      name: `ppt/slides/slide${n}.xml`,
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld name="${escapeXml(slide.title)}">
    <p:spTree>
      <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
      <p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>
      <p:pic>
        <p:nvPicPr>
          <p:cNvPr id="2" name="${escapeXml(slide.title)}"/>
          <p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr>
          <p:nvPr/>
        </p:nvPicPr>
        <p:blipFill>
          <a:blip r:embed="rId2"/>
          <a:stretch><a:fillRect/></a:stretch>
        </p:blipFill>
        <p:spPr>
          <a:xfrm><a:off x="0" y="0"/><a:ext cx="${slideCx}" cy="${slideCy}"/></a:xfrm>
          <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
        </p:spPr>
      </p:pic>
    </p:spTree>
  </p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sld>`,
    });

    entries.push({
      name: `ppt/slides/_rels/slide${n}.xml.rels`,
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/slide${n}.png"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/notesSlide" Target="../notesSlides/notesSlide${n}.xml"/>
</Relationships>`,
    });

    const noteLines = (slide.notes || "").replace(/\r\n/g, "\n").split("\n");
    const noteParagraphs = noteLines
      .map(
        (line) =>
          `          <a:p><a:r><a:rPr lang="en-US" dirty="0"/><a:t>${escapeXml(
            line,
          )}</a:t></a:r></a:p>`,
      )
      .join("\n");

    entries.push({
      name: `ppt/notesSlides/notesSlide${n}.xml`,
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:notes xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:spTree>
      <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
      <p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="2" name="Slide Image Placeholder 1"/>
          <p:cNvSpPr><a:spLocks noGrp="1" noRot="1" noChangeAspect="1"/></p:cNvSpPr>
          <p:nvPr><p:ph type="sldImg"/></p:nvPr>
        </p:nvSpPr>
        <p:spPr/>
      </p:sp>
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="3" name="Notes Placeholder 2"/>
          <p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr>
          <p:nvPr><p:ph type="body" idx="1"/></p:nvPr>
        </p:nvSpPr>
        <p:spPr/>
        <p:txBody>
          <a:bodyPr/>
          <a:lstStyle/>
${noteParagraphs}
        </p:txBody>
      </p:sp>
    </p:spTree>
  </p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:notes>`,
    });

    entries.push({
      name: `ppt/notesSlides/_rels/notesSlide${n}.xml.rels`,
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/notesMaster" Target="../notesMasters/notesMaster1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="../slides/slide${n}.xml"/>
</Relationships>`,
    });
  });

  return buildZipArchive(entries);
};

/**
 * Exports all non-skipped slides into a genuine PowerPoint `.pptx` file
 * with embedded high-DPI slide visuals AND native PowerPoint speaker notes!
 */
export const exportDeckToPptx = async (
  api: ExcalidrawImperativeAPI,
  slides: ResolvedSlide[],
  settings: DeckSettings,
  onProgress?: (done: number, total: number) => void,
) => {
  const activeSlides = slides.filter((s) => !s.data.skip);
  if (!activeSlides.length) {
    throw new Error("No visible slides to export.");
  }

  const appState = api.getAppState();
  const files = api.getFiles();
  const rendered: { title: string; notes: string; pngBytes: Uint8Array }[] = [];

  for (let i = 0; i < activeSlides.length; i++) {
    const slide = activeSlides[i];
    const canvas = await exportScene({
      type: "canvas",
      data: {
        elements: [...slide.elements, slide.frame],
        appState,
        files,
      },
      config: {
        exportingFrame: slide.frame,
        padding: 0,
        maxWidthOrHeight: 1920,
        theme: appState.theme,
        canvasBackgroundColor:
          slide.data.backgroundColor || appState.viewBackgroundColor,
        frames: { name: false, outline: false, clip: true },
      },
    });
    const dataUrl = canvas.toDataURL("image/png");
    const b64 = dataUrl.split(",")[1];
    rendered.push({
      title: slide.title,
      notes: slide.data.notes || "",
      pngBytes: base64ToUint8Array(b64),
    });
    onProgress?.(i + 1, activeSlides.length);
  }

  const pptxBytes = buildPptxArchive({
    title: settings.title,
    aspectRatio: settings.aspectRatio,
    slides: rendered,
  });

  downloadBlob(
    new Blob([pptxBytes.buffer as ArrayBuffer], {
      type: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    }),
    safeFilename(settings.title, "pptx"),
  );
};

// ============================================================================
// Multi-Page PDF Binary Packager
// ============================================================================

const buildPdfFromJpegPages = (
  pages: { bytes: Uint8Array; widthPx: number; heightPx: number }[],
): Uint8Array => {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  let offset = 0;
  const xrefOffsets: number[] = [0];

  const pushBytes = (b: Uint8Array) => {
    chunks.push(b);
    offset += b.length;
  };
  const pushStr = (s: string) => pushBytes(encoder.encode(s));

  pushStr("%PDF-1.4\n%\xFF\xFF\xFF\xFF\n");

  const startObj = (id: number) => {
    xrefOffsets[id] = offset;
    pushStr(`${id} 0 obj\n`);
  };
  const endObj = () => pushStr("\nendobj\n");

  const pageIds = pages.map((_, i) => 3 + i * 3);

  startObj(1);
  pushStr("<< /Type /Catalog /Pages 2 0 R >>");
  endObj();

  startObj(2);
  pushStr(
    `<< /Type /Pages /Kids [${pageIds
      .map((id) => `${id} 0 R`)
      .join(" ")}] /Count ${pages.length} >>`,
  );
  endObj();

  pages.forEach((page, i) => {
    const pageId = 3 + i * 3;
    const imgId = 4 + i * 3;
    const contentId = 5 + i * 3;
    const ptW = 960;
    const ptH = Math.round((page.heightPx / Math.max(1, page.widthPx)) * ptW);

    startObj(pageId);
    pushStr(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${ptW} ${ptH}] /Resources << /XObject << /Im0 ${imgId} 0 R >> >> /Contents ${contentId} 0 R >>`,
    );
    endObj();

    startObj(imgId);
    pushStr(
      `<< /Type /XObject /Subtype /Image /Width ${page.widthPx} /Height ${page.heightPx} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.bytes.length} >>\nstream\n`,
    );
    pushBytes(page.bytes);
    pushStr("\nendstream");
    endObj();

    const contentStream = `q\n${ptW} 0 0 ${ptH} 0 0 cm\n/Im0 Do\nQ\n`;
    const contentBytes = encoder.encode(contentStream);
    startObj(contentId);
    pushStr(`<< /Length ${contentBytes.length} >>\nstream\n`);
    pushBytes(contentBytes);
    pushStr("endstream");
    endObj();
  });

  const xrefStart = offset;
  const totalObjs = 3 + pages.length * 3;
  pushStr(`xref\n0 ${totalObjs}\n`);
  pushStr("0000000000 65535 f \n");
  for (let id = 1; id < totalObjs; id++) {
    const pos = String(xrefOffsets[id] ?? 0).padStart(10, "0");
    pushStr(`${pos} 00000 n \n`);
  }

  pushStr(
    `trailer\n<< /Size ${totalObjs} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`,
  );

  const output = new Uint8Array(offset);
  let cursor = 0;
  for (const c of chunks) {
    output.set(c, cursor);
    cursor += c.length;
  }
  return output;
};

/**
 * Exports all non-skipped slides into a crisp multi-page landscape PDF file.
 */
export const exportDeckToPdf = async (
  api: ExcalidrawImperativeAPI,
  slides: ResolvedSlide[],
  settings: DeckSettings,
  onProgress?: (done: number, total: number) => void,
) => {
  const activeSlides = slides.filter((s) => !s.data.skip);
  if (!activeSlides.length) {
    throw new Error("No visible slides to export.");
  }

  const appState = api.getAppState();
  const files = api.getFiles();
  const pages: { bytes: Uint8Array; widthPx: number; heightPx: number }[] = [];

  for (let i = 0; i < activeSlides.length; i++) {
    const slide = activeSlides[i];
    const canvas = await exportScene({
      type: "canvas",
      data: {
        elements: [...slide.elements, slide.frame],
        appState,
        files,
      },
      config: {
        exportingFrame: slide.frame,
        padding: 0,
        maxWidthOrHeight: 1920,
        theme: appState.theme,
        canvasBackgroundColor:
          slide.data.backgroundColor || appState.viewBackgroundColor,
        frames: { name: false, outline: false, clip: true },
      },
    });

    const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
    const b64 = dataUrl.split(",")[1];
    pages.push({
      bytes: base64ToUint8Array(b64),
      widthPx: canvas.width,
      heightPx: canvas.height,
    });
    onProgress?.(i + 1, activeSlides.length);
  }

  const pdfBytes = buildPdfFromJpegPages(pages);
  downloadBlob(
    new Blob([pdfBytes.buffer as ArrayBuffer], { type: "application/pdf" }),
    safeFilename(settings.title, "pdf"),
  );
};

// ============================================================================
// Batch PNG Pack (.zip) & Vector SVG Pack (.zip)
// ============================================================================

export const exportDeckToPngZip = async (
  api: ExcalidrawImperativeAPI,
  slides: ResolvedSlide[],
  settings: DeckSettings,
  onProgress?: (done: number, total: number) => void,
) => {
  const activeSlides = slides.filter((s) => !s.data.skip);
  if (!activeSlides.length) {
    throw new Error("No visible slides to export.");
  }
  const appState = api.getAppState();
  const files = api.getFiles();
  const entries: ZipEntryInput[] = [];

  for (let i = 0; i < activeSlides.length; i++) {
    const slide = activeSlides[i];
    const canvas = await exportScene({
      type: "canvas",
      data: {
        elements: [...slide.elements, slide.frame],
        appState,
        files,
      },
      config: {
        exportingFrame: slide.frame,
        padding: 0,
        maxWidthOrHeight: 2560,
        theme: appState.theme,
        canvasBackgroundColor:
          slide.data.backgroundColor || appState.viewBackgroundColor,
        frames: { name: false, outline: false, clip: true },
      },
    });
    const b64 = canvas.toDataURL("image/png").split(",")[1];
    entries.push({
      name: `${String(i + 1).padStart(2, "0")}-${safeFilename(
        slide.title,
        "png",
      )}`,
      data: base64ToUint8Array(b64),
    });
    onProgress?.(i + 1, activeSlides.length);
  }

  const zipBytes = buildZipArchive(entries);
  downloadBlob(
    new Blob([zipBytes.buffer as ArrayBuffer], { type: "application/zip" }),
    safeFilename(`${settings.title}-png-slides`, "zip"),
  );
};

export const exportDeckToSvgZip = async (
  api: ExcalidrawImperativeAPI,
  slides: ResolvedSlide[],
  settings: DeckSettings,
  onProgress?: (done: number, total: number) => void,
) => {
  const activeSlides = slides.filter((s) => !s.data.skip);
  if (!activeSlides.length) {
    throw new Error("No visible slides to export.");
  }
  const appState = api.getAppState();
  const files = api.getFiles();
  const entries: ZipEntryInput[] = [];

  for (let i = 0; i < activeSlides.length; i++) {
    const slide = activeSlides[i];
    const svgEl = await exportScene({
      type: "svg",
      data: {
        elements: [...slide.elements, slide.frame],
        appState,
        files,
      },
      config: {
        exportingFrame: slide.frame,
        padding: 0,
        theme: appState.theme,
        canvasBackgroundColor:
          slide.data.backgroundColor || appState.viewBackgroundColor,
        frames: { name: false, outline: false, clip: true },
      },
    });
    entries.push({
      name: `${String(i + 1).padStart(2, "0")}-${safeFilename(
        slide.title,
        "svg",
      )}`,
      data: serializeSvg(svgEl),
    });
    onProgress?.(i + 1, activeSlides.length);
  }

  const zipBytes = buildZipArchive(entries);
  downloadBlob(
    new Blob([zipBytes.buffer as ArrayBuffer], { type: "application/zip" }),
    safeFilename(`${settings.title}-svg-slides`, "zip"),
  );
};

// ============================================================================
// Standalone Offline Interactive HTML5 Presentation
// ============================================================================

export const exportDeckToStandaloneHtml = async (
  api: ExcalidrawImperativeAPI,
  slides: ResolvedSlide[],
  settings: DeckSettings,
  onProgress?: (done: number, total: number) => void,
) => {
  const activeSlides = slides.filter((s) => !s.data.skip);
  if (!activeSlides.length) {
    throw new Error("No visible slides to export.");
  }

  const appState = api.getAppState();
  const files = api.getFiles();
  const theme = getDeckTheme(settings.themeId);

  const exportedSlides: {
    title: string;
    notes: string;
    svg: string;
    bg: string;
  }[] = [];

  for (let i = 0; i < activeSlides.length; i++) {
    const slide = activeSlides[i];
    const svgEl = await exportScene({
      type: "svg",
      data: {
        elements: [...slide.elements, slide.frame],
        appState,
        files,
      },
      config: {
        exportingFrame: slide.frame,
        padding: 0,
        theme: appState.theme,
        canvasBackgroundColor:
          slide.data.backgroundColor || appState.viewBackgroundColor,
        frames: { name: false, outline: false, clip: true },
      },
    });
    svgEl.setAttribute("width", "100%");
    svgEl.setAttribute("height", "100%");
    svgEl.style.maxWidth = "100%";
    svgEl.style.maxHeight = "100%";

    exportedSlides.push({
      title: slide.title,
      notes: slide.data.notes || "",
      svg: serializeSvg(svgEl),
      bg: slide.data.backgroundColor || theme.slideBg,
    });
    onProgress?.(i + 1, activeSlides.length);
  }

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

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(settings.title)} — Excalideck</title>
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

  downloadBlob(
    new Blob([html], { type: "text/html;charset=utf-8" }),
    safeFilename(settings.title, "html"),
  );
};

// ============================================================================
// Native .excalideck.json, Markdown Notes & Single-Slide PNG
// ============================================================================

export const exportDeckToJson = (
  api: ExcalidrawImperativeAPI,
  settings: DeckSettings,
) => {
  const baseJson = JSON.parse(
    serializeAsJSON(
      api.getSceneElements(),
      api.getAppState(),
      api.getFiles(),
      "local",
    ),
  );
  const payload = {
    ...baseJson,
    excalideck: {
      version: 1,
      settings,
    },
  };
  downloadBlob(
    new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    }),
    safeFilename(settings.title, "excalideck.json"),
  );
};

export const exportSpeakerNotesMarkdown = (
  slides: ResolvedSlide[],
  settings: DeckSettings,
) => {
  const md = [
    `# ${settings.title} — Speaker Notes`,
    "",
    ...slides.map(
      (s, i) =>
        `## Slide ${i + 1}: ${s.title}\n\n${
          s.data.notes?.trim() || "_No speaker notes._"
        }\n`,
    ),
  ].join("\n");
  downloadBlob(
    new Blob([md], { type: "text/markdown;charset=utf-8" }),
    safeFilename(`${settings.title}-notes`, "md"),
  );
};

export const importDeckFromJsonFile = async (
  api: ExcalidrawImperativeAPI,
  file: File,
): Promise<Partial<DeckSettings> | null> => {
  const text = await file.text();
  const parsed = JSON.parse(text);
  const elements = restoreElements(parsed.elements, null, {
    repairBindings: true,
    deleteInvisibleElements: true,
  });
  if (parsed.files) {
    api.addFiles(Object.values(parsed.files));
  }
  api.updateScene({
    elements: syncInvalidIndices(elements as OrderedExcalidrawElement[]),
    appState: parsed.appState
      ? {
          viewBackgroundColor: parsed.appState.viewBackgroundColor,
          theme: parsed.appState.theme,
        }
      : undefined,
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  });
  return parsed.excalideck?.settings ?? null;
};

export const exportSlideToPng = async (
  api: ExcalidrawImperativeAPI,
  slide: ResolvedSlide,
) => {
  const appState = api.getAppState();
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
      maxWidthOrHeight: 2560,
      theme: appState.theme,
      canvasBackgroundColor:
        slide.data.backgroundColor || appState.viewBackgroundColor,
      frames: { name: false, outline: false, clip: true },
    },
  });

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/png"),
  );
  if (blob) {
    downloadBlob(blob, safeFilename(slide.title, "png"));
  }
};
