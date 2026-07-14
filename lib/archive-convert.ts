import JSZip from 'jszip'

export interface ZipEntry {
  path: string
  size: number
  dir: boolean
}

export interface ExtractedFile {
  path: string
  blob: Blob
  size: number
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function isZipFile(name: string): boolean {
  return /\.zip$/i.test(name)
}

/** Bundle multiple files into a single compressed ZIP archive. */
export async function createZip(
  files: File[],
  onProgress?: (pct: number) => void,
): Promise<{ blob: Blob; filename: string }> {
  const zip = new JSZip()
  for (const file of files) {
    zip.file(file.name, file)
  }
  const blob = await zip.generateAsync(
    { type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } },
    (meta) => onProgress?.(meta.percent),
  )
  return { blob, filename: 'convertlab-archive.zip' }
}

/** List every entry inside a ZIP without extracting the contents yet. */
export async function listZip(file: File): Promise<ZipEntry[]> {
  const zip = await JSZip.loadAsync(await file.arrayBuffer())
  const entries: ZipEntry[] = []
  zip.forEach((path, entry) => {
    entries.push({
      path,
      dir: entry.dir,
      // JSZip does not expose uncompressed size publicly on the entry type;
      // size is filled in during extraction instead.
      size: 0,
    })
  })
  return entries.filter((e) => !e.dir)
}

/** Extract every file from a ZIP into downloadable blobs. */
export async function extractZip(
  file: File,
  onProgress?: (pct: number) => void,
): Promise<ExtractedFile[]> {
  const zip = await JSZip.loadAsync(await file.arrayBuffer())
  const entries = Object.values(zip.files).filter((e) => !e.dir)
  const out: ExtractedFile[] = []
  let done = 0
  for (const entry of entries) {
    const blob = await entry.async('blob')
    out.push({ path: entry.name, blob, size: blob.size })
    done += 1
    onProgress?.((done / entries.length) * 100)
  }
  return out
}
