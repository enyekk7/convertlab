<div align="center">

# ⚡ ConvertLab

**Convert files. No cloud. No limits.**

Image, video, audio, document, and archive conversion that runs **100% in your browser.**
No uploads. No servers. No accounts. No file size limits.

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-38BDF8?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

</div>

---

## 🧩 Why ConvertLab

Every other converter you've used sends your file to a server. ConvertLab doesn't.

- 🔒 **Files never leave your device** — everything runs client-side
- ⚡ **No upload wait** — conversion starts the instant you drop a file
- 🚫 **No sign-up, no accounts**
- 📦 **No file size limits**
- ✈️ **Works offline** once loaded
- 🕵️ **Zero telemetry**

## 🛠️ Tools

| Tool | Converts | Engine |
|---|---|---|
| 📄 **Document** | DOCX, PDF, XLSX, CSV, ODS, PPTX, TXT, HTML, Markdown, EPUB, RTF | jsPDF · pdf.js · mammoth · SheetJS · JSZip |
| 🎵 **Audio** | MP3, WAV, OGG, M4A/AAC, FLAC, Opus → MP3 / WAV | Web Audio API · lamejs |
| 🎬 **Video** | MP4, MOV, MKV, AVI ↔ WebM, MP4* | Canvas · MediaRecorder · Web Audio API |
| 🗜️ **Archive** | Create & extract ZIP files | JSZip |
| 🖼️ **Image** | JPG, PNG, WebP, GIF, BMP — compress & resize | Canvas API |

<sub>*MP4 output depends on your browser's MediaRecorder support for H.264.</sub>

### 📄 Document Converter
Word ↔ PDF, Excel ↔ PDF/CSV, PowerPoint → PDF, EPUB ↔ PDF, HTML ↔ PDF, Markdown ↔ PDF, ODS ↔ XLSX, RTF ↔ DOCX, and more. Layout-heavy files are simplified — text, headings, tables, and lists are preserved.

### 🎵 Audio Converter
Decodes anything your browser can play via the Web Audio API, then re-encodes on-device. MP3 output is 192 kbps stereo; WAV is lossless 16-bit PCM.

### 🎬 Video Converter
Plays your video through a canvas + `MediaRecorder` pipeline and records a new file in real time. Scale resolution (100/75/50%), mute the audio track, or extract the soundtrack straight to MP3.

### 🗜️ Archive Tool
Bundle multiple files into a compressed ZIP with adjustable DEFLATE compression, or open an existing ZIP and pull out exactly the files you need.

### 🖼️ Image Converter
The original ConvertLab tool. Re-encodes images on a canvas with a live preview, quality slider, and proportional resize.

## 🚀 Getting Started

```bash
# install dependencies
pnpm install

# run the dev server
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) 🎉

| Command | Description |
|---|---|
| `pnpm dev` | Start the development server |
| `pnpm build` | Production build |
| `pnpm start` | Run the production build |
| `pnpm lint` | Run ESLint |

## 🏗️ Tech Stack

- **[Next.js 16](https://nextjs.org)** — App Router
- **[React 19](https://react.dev)** + TypeScript
- **[Tailwind CSS 4](https://tailwindcss.com)**
- **[shadcn/ui](https://ui.shadcn.com)** components

## 📁 Project Structure

```
app/
  convert/        # per-category converter pages
    document/
    audio/
    video/
    archive/
    image/
  tools/          # all-tools overview page
components/       # UI components & per-category converter widgets
lib/              # conversion engines
  doc-convert.ts
  audio-convert.ts
  video-convert.ts
  archive-convert.ts
public/           # static assets (icons, PDF worker, etc.)
```

## 🤝 Contributing

Issues and pull requests are welcome. If you spot a bug or have an idea for a new conversion, feel free to open one.

## 📜 License

MIT — see [LICENSE](./LICENSE).

---

<div align="center">
<sub>Built with the belief that your files are yours. 🔐</sub>
</div>
