"use client";

// Reads uploaded slides in the browser: PDF (pdf.js renders each page) and PowerPoint .pptx (JSZip
// reads the slide XML, pictures and speaker notes). Nothing is uploaded until Sage writes the lesson.

export type ParsedSlide = { page: number; text: string; image?: { src: string; w: number; h: number } };
export type ParsedDeck = { file: string; slides: ParsedSlide[]; totalPages: number };

export const MAX_PAGES = 40;
const IMG_W = 1024;

export function slideKind(file: File): "pdf" | "pptx" | null {
  const n = file.name.toLowerCase();
  if (n.endsWith(".pdf") || file.type === "application/pdf") return "pdf";
  if (n.endsWith(".pptx")) return "pptx";
  return null;
}

export async function readSlides(file: File, onProgress?: (done: number, total: number) => void): Promise<ParsedDeck> {
  const kind = slideKind(file);
  if (kind === "pdf") return readPdf(file, onProgress);
  if (kind === "pptx") return readPptx(file, onProgress);
  throw new Error("Sage can read PDF and PowerPoint (.pptx) files. Older .ppt files need saving as .pptx or PDF first.");
}

async function readPdf(file: File, onProgress?: (done: number, total: number) => void): Promise<ParsedDeck> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const n = Math.min(doc.numPages, MAX_PAGES);
  const slides: ParsedSlide[] = [];
  for (let p = 1; p <= n; p++) {
    const page = await doc.getPage(p);
    const base = page.getViewport({ scale: 1 });
    const vp = page.getViewport({ scale: IMG_W / base.width });
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(vp.width);
    canvas.height = Math.round(vp.height);
    await page.render({ canvas, viewport: vp }).promise;
    const content = await page.getTextContent();
    const text = content.items
      .map((it) => ("str" in it ? it.str + (it.hasEOL ? "\n" : " ") : ""))
      .join("")
      .replace(/[ \t]+/g, " ")
      .trim();
    slides.push({ page: p, text: text.slice(0, 6000), image: { src: canvas.toDataURL("image/jpeg", 0.8), w: canvas.width, h: canvas.height } });
    onProgress?.(p, n);
  }
  return { file: file.name, slides, totalPages: doc.numPages };
}

const A = "http://schemas.openxmlformats.org/drawingml/2006/main";
const REL = "http://schemas.openxmlformats.org/package/2006/relationships";

function paragraphs(xml: string) {
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  return Array.from(doc.getElementsByTagNameNS(A, "p"))
    .map((p) => Array.from(p.getElementsByTagNameNS(A, "t")).map((t) => t.textContent ?? "").join(""))
    .map((t) => t.trim())
    .filter(Boolean);
}

function rels(xml: string | undefined, base: string) {
  if (!xml) return [];
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  return Array.from(doc.getElementsByTagNameNS(REL, "Relationship")).map((r) => {
    const target = r.getAttribute("Target") ?? "";
    // targets are relative to the slide's folder, e.g. ../media/image3.png
    const parts = (base + "/" + target).split("/");
    const out: string[] = [];
    for (const p of parts) p === ".." ? out.pop() : p && p !== "." && out.push(p);
    return { type: r.getAttribute("Type") ?? "", path: out.join("/") };
  });
}

async function readPptx(file: File, onProgress?: (done: number, total: number) => void): Promise<ParsedDeck> {
  const JSZip = (await import("jszip")).default;
  const zip = await JSZip.loadAsync(file);
  const slidePaths = Object.keys(zip.files)
    .filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f))
    .sort((a, b) => Number(a.match(/\d+/g)!.pop()) - Number(b.match(/\d+/g)!.pop()));
  const n = Math.min(slidePaths.length, MAX_PAGES);
  const slides: ParsedSlide[] = [];
  for (let i = 0; i < n; i++) {
    const sp = slidePaths[i];
    const lines = paragraphs(await zip.file(sp)!.async("string"));
    const name = sp.split("/").pop()!;
    const links = rels(await zip.file(`ppt/slides/_rels/${name}.rels`)?.async("string"), "ppt/slides");
    const notesPath = links.find((l) => l.type.endsWith("/notesSlide"))?.path;
    const notes = notesPath && zip.file(notesPath) ? paragraphs(await zip.file(notesPath)!.async("string")).filter((t) => !/^\d+$/.test(t)) : [];
    // the biggest picture on the slide is usually the one that matters
    let image: ParsedSlide["image"];
    const pics = links.filter((l) => l.type.endsWith("/image") && /\.(png|jpe?g|gif|webp|bmp)$/i.test(l.path) && zip.file(l.path));
    let best: { path: string; size: number } | null = null;
    for (const p of pics) {
      const size = (await zip.file(p.path)!.async("uint8array")).length;
      if (!best || size > best.size) best = { path: p.path, size };
    }
    if (best && best.size > 6000) image = await shrink(await zip.file(best.path)!.async("blob"));
    if (!image && lines.length) image = textCard(lines);
    const text = [...lines, ...(notes.length ? ["Speaker notes: " + notes.join(" ")] : [])].join("\n");
    slides.push({ page: i + 1, text: text.slice(0, 6000), image });
    onProgress?.(i + 1, n);
  }
  return { file: file.name, slides, totalPages: slidePaths.length };
}

async function shrink(blob: Blob): Promise<ParsedSlide["image"]> {
  try {
    const bmp = await createImageBitmap(blob);
    const s = Math.min(1, IMG_W / bmp.width);
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * s);
    c.height = Math.round(bmp.height * s);
    const g = c.getContext("2d")!;
    g.fillStyle = "#fff";
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(bmp, 0, 0, c.width, c.height);
    return { src: c.toDataURL("image/jpeg", 0.82), w: c.width, h: c.height };
  } catch {
    return undefined;
  }
}

/** A plain picture of a slide's words, for slides that have no image of their own. */
function textCard(lines: string[]): ParsedSlide["image"] {
  const c = document.createElement("canvas");
  c.width = IMG_W;
  c.height = 576;
  const g = c.getContext("2d")!;
  g.fillStyle = "#fbfaf6";
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = "#1d2a25";
  g.font = "700 46px system-ui, sans-serif";
  g.fillText(lines[0].slice(0, 40), 60, 100);
  g.font = "30px system-ui, sans-serif";
  lines.slice(1, 9).forEach((l, i) => g.fillText("• " + l.slice(0, 62), 70, 180 + i * 46));
  return { src: c.toDataURL("image/jpeg", 0.85), w: c.width, h: c.height };
}
