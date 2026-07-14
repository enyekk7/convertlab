// Client-side document conversion engine.
// Documents flow through a paragraph-based intermediate representation (DocIR);
// spreadsheets flow through a SheetJS workbook. All processing stays in the browser.

import type { WorkBook } from "xlsx"

export type DocFormat =
  | "pdf"
  | "docx"
  | "xlsx"
  | "csv"
  | "ods"
  | "pptx"
  | "txt"
  | "html"
  | "md"
  | "epub"
  | "rtf"

export interface FormatInfo {
  label: string
  ext: string
  mime: string
  kind: "doc" | "sheet"
}

export const FORMATS: Record<DocFormat, FormatInfo> = {
  pdf: { label: "PDF", ext: "pdf", mime: "application/pdf", kind: "doc" },
  docx: {
    label: "Word (DOCX)",
    ext: "docx",
    mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    kind: "doc",
  },
  xlsx: {
    label: "Excel (XLSX)",
    ext: "xlsx",
    mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    kind: "sheet",
  },
  csv: { label: "CSV", ext: "csv", mime: "text/csv", kind: "sheet" },
  ods: {
    label: "ODS",
    ext: "ods",
    mime: "application/vnd.oasis.opendocument.spreadsheet",
    kind: "sheet",
  },
  pptx: {
    label: "PowerPoint (PPTX)",
    ext: "pptx",
    mime: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    kind: "doc",
  },
  txt: { label: "Text (TXT)", ext: "txt", mime: "text/plain", kind: "doc" },
  html: { label: "HTML", ext: "html", mime: "text/html", kind: "doc" },
  md: { label: "Markdown", ext: "md", mime: "text/markdown", kind: "doc" },
  epub: { label: "EPUB", ext: "epub", mime: "application/epub+zip", kind: "doc" },
  rtf: { label: "RTF", ext: "rtf", mime: "application/rtf", kind: "doc" },
}

// Which targets each source format can convert to
export const TARGETS: Record<DocFormat, DocFormat[]> = {
  docx: ["pdf", "rtf", "txt", "html", "md"],
  pdf: ["docx", "xlsx", "pptx", "txt", "html", "md", "epub"],
  xlsx: ["pdf", "csv", "ods"],
  csv: ["xlsx", "pdf"],
  ods: ["xlsx", "csv", "pdf"],
  pptx: ["pdf", "txt"],
  txt: ["pdf", "docx", "html", "md"],
  html: ["pdf", "docx", "txt", "md"],
  md: ["pdf", "docx", "html", "txt"],
  epub: ["pdf", "txt"],
  rtf: ["docx", "pdf", "txt"],
}

export function detectFormat(filename: string): DocFormat | null {
  const ext = filename.split(".").pop()?.toLowerCase()
  if (!ext) return null
  const map: Record<string, DocFormat> = {
    pdf: "pdf",
    docx: "docx",
    doc: "docx",
    xlsx: "xlsx",
    xls: "xlsx",
    csv: "csv",
    ods: "ods",
    pptx: "pptx",
    txt: "txt",
    text: "txt",
    html: "html",
    htm: "html",
    md: "md",
    markdown: "md",
    epub: "epub",
    rtf: "rtf",
  }
  return map[ext] ?? null
}

// ---------- Intermediate representation ----------

export interface DocParagraph {
  text: string
  heading?: 1 | 2 | 3
}

export interface DocIR {
  title: string
  paragraphs: DocParagraph[]
}

// ---------- Extraction: file -> DocIR ----------

function htmlToIR(htmlStr: string, title: string): DocIR {
  const doc = new DOMParser().parseFromString(htmlStr, "text/html")
  const paragraphs: DocParagraph[] = []
  const walk = (el: Element) => {
    for (const child of Array.from(el.children)) {
      const tag = child.tagName.toLowerCase()
      if (/^h[1-3]$/.test(tag)) {
        const text = child.textContent?.trim()
        if (text) paragraphs.push({ text, heading: Number(tag[1]) as 1 | 2 | 3 })
      } else if (["p", "li", "blockquote", "pre", "td", "th"].includes(tag)) {
        const text = child.textContent?.trim()
        if (text) paragraphs.push({ text })
      } else {
        walk(child)
      }
    }
  }
  walk(doc.body)
  if (paragraphs.length === 0) {
    const text = doc.body.textContent?.trim()
    if (text) paragraphs.push({ text })
  }
  return { title: doc.title || title, paragraphs }
}

async function extractDocx(buf: ArrayBuffer, title: string): Promise<DocIR> {
  const mammoth = await import("mammoth")
  const result = await mammoth.convertToHtml({ arrayBuffer: buf })
  return htmlToIR(result.value, title)
}

async function extractPdf(buf: ArrayBuffer, title: string): Promise<DocIR> {
  const pdfjs = await import("pdfjs-dist")
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs"
  const doc = await pdfjs.getDocument({ data: buf }).promise
  const paragraphs: DocParagraph[] = []
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p)
    const content = await page.getTextContent()
    // Group text items into lines by their vertical position
    const lines = new Map<number, { x: number; str: string }[]>()
    for (const item of content.items as { str: string; transform: number[] }[]) {
      if (!item.str) continue
      const y = Math.round(item.transform[5])
      const x = item.transform[4]
      if (!lines.has(y)) lines.set(y, [])
      lines.get(y)!.push({ x, str: item.str })
    }
    const sorted = Array.from(lines.entries()).sort((a, b) => b[0] - a[0])
    for (const [, items] of sorted) {
      const text = items
        .sort((a, b) => a.x - b.x)
        .map((i) => i.str)
        .join(" ")
        .replace(/\s+/g, " ")
        .trim()
      if (text) paragraphs.push({ text })
    }
  }
  return { title, paragraphs }
}

async function extractEpub(buf: ArrayBuffer, title: string): Promise<DocIR> {
  const JSZip = (await import("jszip")).default
  const zip = await JSZip.loadAsync(buf)
  const htmlFiles = Object.keys(zip.files)
    .filter((n) => /\.(x?html?)$/i.test(n) && !zip.files[n].dir)
    .sort()
  const paragraphs: DocParagraph[] = []
  for (const name of htmlFiles) {
    const content = await zip.files[name].async("string")
    const ir = htmlToIR(content, "")
    paragraphs.push(...ir.paragraphs)
  }
  return { title, paragraphs }
}

async function extractPptx(buf: ArrayBuffer, title: string): Promise<DocIR> {
  const JSZip = (await import("jszip")).default
  const zip = await JSZip.loadAsync(buf)
  const slideNames = Object.keys(zip.files)
    .filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n))
    .sort((a, b) => {
      const na = Number(a.match(/slide(\d+)/)?.[1] ?? 0)
      const nb = Number(b.match(/slide(\d+)/)?.[1] ?? 0)
      return na - nb
    })
  const paragraphs: DocParagraph[] = []
  for (let i = 0; i < slideNames.length; i++) {
    const xml = await zip.files[slideNames[i]].async("string")
    const texts = Array.from(xml.matchAll(/<a:t>([^<]*)<\/a:t>/g)).map((m) => m[1])
    if (texts.length === 0) continue
    paragraphs.push({ text: `Slide ${i + 1}`, heading: 2 })
    const joined = texts.join(" ").replace(/\s+/g, " ").trim()
    if (joined) paragraphs.push({ text: joined })
  }
  return { title, paragraphs }
}

function extractRtf(text: string, title: string): DocIR {
  // Basic RTF stripper: handles \par breaks, unicode escapes, control words
  let s = text
    .replace(/\{\\\*[^{}]*\}/g, "")
    .replace(/\\'([0-9a-fA-F]{2})/g, (_, h) => String.fromCharCode(Number.parseInt(h, 16)))
    .replace(/\\u(-?\d+)\??/g, (_, n) => String.fromCharCode((Number(n) + 65536) % 65536))
    .replace(/\\par[d]?\b/g, "\n")
    .replace(/\\[a-zA-Z]+-?\d*\s?/g, "")
    .replace(/[{}]/g, "")
  const paragraphs = s
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((text) => ({ text }))
  return { title, paragraphs }
}

async function extractMd(text: string, title: string): Promise<DocIR> {
  const { marked } = await import("marked")
  const html = await marked.parse(text)
  return htmlToIR(html, title)
}

function extractTxt(text: string, title: string): DocIR {
  const paragraphs = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((t) => ({ text: t }))
  return { title, paragraphs }
}

// ---------- Generation: DocIR -> Blob ----------

async function generatePdf(ir: DocIR): Promise<Blob> {
  const { jsPDF } = await import("jspdf")
  const pdf = new jsPDF({ unit: "pt", format: "a4" })
  const margin = 48
  const pageW = pdf.internal.pageSize.getWidth()
  const pageH = pdf.internal.pageSize.getHeight()
  const maxW = pageW - margin * 2
  let y = margin
  for (const p of ir.paragraphs) {
    const size = p.heading === 1 ? 20 : p.heading === 2 ? 16 : p.heading === 3 ? 13 : 11
    const lineH = size * 1.45
    pdf.setFontSize(size)
    pdf.setFont("helvetica", p.heading ? "bold" : "normal")
    const lines: string[] = pdf.splitTextToSize(p.text, maxW)
    for (const line of lines) {
      if (y + lineH > pageH - margin) {
        pdf.addPage()
        y = margin
      }
      pdf.text(line, margin, y)
      y += lineH
    }
    y += p.heading ? lineH * 0.5 : lineH * 0.35
  }
  return pdf.output("blob")
}

async function generateDocx(ir: DocIR): Promise<Blob> {
  const { Document, Packer, Paragraph, HeadingLevel, TextRun } = await import("docx")
  const headingMap = {
    1: HeadingLevel.HEADING_1,
    2: HeadingLevel.HEADING_2,
    3: HeadingLevel.HEADING_3,
  } as const
  const doc = new Document({
    sections: [
      {
        children: ir.paragraphs.map(
          (p) =>
            new Paragraph({
              heading: p.heading ? headingMap[p.heading] : undefined,
              children: [new TextRun(p.text)],
              spacing: { after: 160 },
            }),
        ),
      },
    ],
  })
  return Packer.toBlob(doc)
}

function generateTxt(ir: DocIR): Blob {
  const text = ir.paragraphs.map((p) => p.text).join("\n\n")
  return new Blob([text], { type: "text/plain;charset=utf-8" })
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
}

function irToHtmlBody(ir: DocIR): string {
  return ir.paragraphs
    .map((p) =>
      p.heading ? `<h${p.heading}>${escapeHtml(p.text)}</h${p.heading}>` : `<p>${escapeHtml(p.text)}</p>`,
    )
    .join("\n")
}

function generateHtml(ir: DocIR): Blob {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(ir.title)}</title>
<style>body{font-family:Georgia,serif;max-width:680px;margin:2rem auto;padding:0 1rem;line-height:1.6;color:#1a1a1a}</style>
</head>
<body>
${irToHtmlBody(ir)}
</body>
</html>`
  return new Blob([html], { type: "text/html;charset=utf-8" })
}

function generateMd(ir: DocIR): Blob {
  const md = ir.paragraphs
    .map((p) => (p.heading ? `${"#".repeat(p.heading)} ${p.text}` : p.text))
    .join("\n\n")
  return new Blob([md], { type: "text/markdown;charset=utf-8" })
}

function generateRtf(ir: DocIR): Blob {
  const esc = (s: string) =>
    s.replace(/[\\{}]/g, (c) => "\\" + c).replace(/[^\x20-\x7E]/g, (c) => `\\u${c.charCodeAt(0)}?`)
  const body = ir.paragraphs
    .map((p) => {
      if (p.heading) {
        const size = p.heading === 1 ? 40 : p.heading === 2 ? 32 : 28
        return `{\\b\\fs${size} ${esc(p.text)}}\\par\\par`
      }
      return `${esc(p.text)}\\par\\par`
    })
    .join("\n")
  const rtf = `{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0 Helvetica;}}\\fs22\n${body}\n}`
  return new Blob([rtf], { type: "application/rtf" })
}

async function generateEpub(ir: DocIR): Promise<Blob> {
  const JSZip = (await import("jszip")).default
  const zip = new JSZip()
  const title = ir.title || "Document"
  zip.file("mimetype", "application/epub+zip", { compression: "STORE" })
  zip.file(
    "META-INF/container.xml",
    `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
<rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>`,
  )
  const bodyXhtml = ir.paragraphs
    .map((p) =>
      p.heading ? `<h${p.heading}>${escapeHtml(p.text)}</h${p.heading}>` : `<p>${escapeHtml(p.text)}</p>`,
    )
    .join("\n")
  zip.file(
    "OEBPS/chapter1.xhtml",
    `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml"><head><title>${escapeHtml(title)}</title></head>
<body>${bodyXhtml}</body></html>`,
  )
  zip.file(
    "OEBPS/content.opf",
    `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" unique-identifier="bookid" version="3.0">
<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
<dc:identifier id="bookid">urn:uuid:${crypto.randomUUID()}</dc:identifier>
<dc:title>${escapeHtml(title)}</dc:title>
<dc:language>en</dc:language>
<meta property="dcterms:modified">${new Date().toISOString().replace(/\.\d+Z$/, "Z")}</meta>
</metadata>
<manifest>
<item id="ch1" href="chapter1.xhtml" media-type="application/xhtml+xml"/>
<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
</manifest>
<spine><itemref idref="ch1"/></spine>
</package>`,
  )
  zip.file(
    "OEBPS/nav.xhtml",
    `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops">
<head><title>Navigation</title></head>
<body><nav epub:type="toc"><ol><li><a href="chapter1.xhtml">${escapeHtml(title)}</a></li></ol></nav></body></html>`,
  )
  return zip.generateAsync({ type: "blob", mimeType: "application/epub+zip" })
}

async function generatePptx(ir: DocIR): Promise<Blob> {
  const PptxGenJS = (await import("pptxgenjs")).default
  const pptx = new PptxGenJS()
  // Chunk paragraphs into slides: headings start a new slide
  const chunks: { title: string; body: string[] }[] = []
  let current: { title: string; body: string[] } = { title: ir.title || "Document", body: [] }
  for (const p of ir.paragraphs) {
    if (p.heading) {
      if (current.body.length > 0 || chunks.length === 0) chunks.push(current)
      current = { title: p.text, body: [] }
    } else {
      current.body.push(p.text)
      if (current.body.length >= 7) {
        chunks.push(current)
        current = { title: "", body: [] }
      }
    }
  }
  if (current.body.length > 0 || current.title) chunks.push(current)
  for (const chunk of chunks.length > 0 ? chunks : [{ title: ir.title, body: [""] }]) {
    const slide = pptx.addSlide()
    if (chunk.title) {
      slide.addText(chunk.title, { x: 0.5, y: 0.35, w: 9, h: 0.8, fontSize: 24, bold: true })
    }
    if (chunk.body.length > 0) {
      slide.addText(chunk.body.join("\n"), {
        x: 0.5,
        y: chunk.title ? 1.3 : 0.5,
        w: 9,
        h: 4.2,
        fontSize: 13,
        valign: "top",
      })
    }
  }
  return (await pptx.write({ outputType: "blob" })) as Blob
}

// ---------- Spreadsheets ----------

async function readWorkbook(buf: ArrayBuffer): Promise<WorkBook> {
  const XLSX = await import("xlsx")
  return XLSX.read(buf, { type: "array" })
}

async function writeWorkbook(wb: WorkBook, format: "xlsx" | "csv" | "ods"): Promise<Blob> {
  const XLSX = await import("xlsx")
  if (format === "csv") {
    const first = wb.SheetNames[0]
    const csv = XLSX.utils.sheet_to_csv(wb.Sheets[first])
    return new Blob([csv], { type: "text/csv;charset=utf-8" })
  }
  const out = XLSX.write(wb, { bookType: format, type: "array" })
  return new Blob([out], { type: FORMATS[format].mime })
}

async function workbookToPdf(wb: WorkBook): Promise<Blob> {
  const XLSX = await import("xlsx")
  const { jsPDF } = await import("jspdf")
  const pdf = new jsPDF({ unit: "pt", format: "a4", orientation: "landscape" })
  const margin = 36
  const pageW = pdf.internal.pageSize.getWidth()
  const pageH = pdf.internal.pageSize.getHeight()
  let first = true
  for (const name of wb.SheetNames) {
    const rows: unknown[][] = XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1 })
    if (rows.length === 0) continue
    if (!first) pdf.addPage()
    first = false
    pdf.setFontSize(13)
    pdf.setFont("helvetica", "bold")
    pdf.text(name, margin, margin)
    let y = margin + 22
    const colCount = Math.max(...rows.map((r) => r.length), 1)
    const colW = Math.min(120, (pageW - margin * 2) / colCount)
    pdf.setFontSize(8)
    for (let ri = 0; ri < rows.length; ri++) {
      if (y > pageH - margin) {
        pdf.addPage()
        y = margin
      }
      pdf.setFont("helvetica", ri === 0 ? "bold" : "normal")
      const row = rows[ri]
      for (let ci = 0; ci < colCount; ci++) {
        const val = row[ci] == null ? "" : String(row[ci])
        pdf.text(val.length > 24 ? val.slice(0, 23) + "…" : val, margin + ci * colW, y, {
          maxWidth: colW - 6,
        })
      }
      y += 14
    }
  }
  if (first) {
    pdf.setFontSize(11)
    pdf.text("Empty spreadsheet", margin, margin)
  }
  return pdf.output("blob")
}

async function irToWorkbook(ir: DocIR): Promise<WorkBook> {
  const XLSX = await import("xlsx")
  // Split each extracted line into cells on tabs or runs of 2+ spaces
  const aoa = ir.paragraphs.map((p) => p.text.split(/\t|\s{2,}/).map((c) => c.trim()))
  const ws = XLSX.utils.aoa_to_sheet(aoa.length > 0 ? aoa : [[""]])
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, "Extracted")
  return wb
}

// ---------- Main entry ----------

export interface ConvertResult {
  blob: Blob
  filename: string
}

export async function convertDocument(
  file: File,
  source: DocFormat,
  target: DocFormat,
  onProgress?: (step: string) => void,
): Promise<ConvertResult> {
  const baseName = file.name.replace(/\.[^.]+$/, "")
  const outName = `${baseName}.${FORMATS[target].ext}`

  const sourceInfo = FORMATS[source]
  const targetInfo = FORMATS[target]

  // Spreadsheet-to-spreadsheet or spreadsheet-to-pdf path
  if (sourceInfo.kind === "sheet") {
    onProgress?.("Reading spreadsheet")
    const wb = await readWorkbook(await file.arrayBuffer())
    onProgress?.(`Generating ${targetInfo.label}`)
    if (target === "pdf") return { blob: await workbookToPdf(wb), filename: outName }
    if (target === "xlsx" || target === "csv" || target === "ods") {
      return { blob: await writeWorkbook(wb, target), filename: outName }
    }
    throw new Error(`Cannot convert ${sourceInfo.label} to ${targetInfo.label}`)
  }

  // Document path: extract to IR first
  onProgress?.(`Extracting ${sourceInfo.label}`)
  const title = baseName
  let ir: DocIR
  switch (source) {
    case "docx":
      ir = await extractDocx(await file.arrayBuffer(), title)
      break
    case "pdf":
      ir = await extractPdf(await file.arrayBuffer(), title)
      break
    case "epub":
      ir = await extractEpub(await file.arrayBuffer(), title)
      break
    case "pptx":
      ir = await extractPptx(await file.arrayBuffer(), title)
      break
    case "rtf":
      ir = extractRtf(await file.text(), title)
      break
    case "md":
      ir = await extractMd(await file.text(), title)
      break
    case "html":
      ir = htmlToIR(await file.text(), title)
      break
    case "txt":
      ir = extractTxt(await file.text(), title)
      break
    default:
      throw new Error(`Unsupported source format: ${source}`)
  }

  if (ir.paragraphs.length === 0) {
    throw new Error("No readable text found in this file")
  }

  onProgress?.(`Generating ${targetInfo.label}`)
  switch (target) {
    case "pdf":
      return { blob: await generatePdf(ir), filename: outName }
    case "docx":
      return { blob: await generateDocx(ir), filename: outName }
    case "txt":
      return { blob: generateTxt(ir), filename: outName }
    case "html":
      return { blob: generateHtml(ir), filename: outName }
    case "md":
      return { blob: generateMd(ir), filename: outName }
    case "rtf":
      return { blob: generateRtf(ir), filename: outName }
    case "epub":
      return { blob: await generateEpub(ir), filename: outName }
    case "pptx":
      return { blob: await generatePptx(ir), filename: outName }
    case "xlsx": {
      const wb = await irToWorkbook(ir)
      return { blob: await writeWorkbook(wb, "xlsx"), filename: outName }
    }
    default:
      throw new Error(`Unsupported target format: ${target}`)
  }
}
