# Ziv — Local PDF & Ebook Converter

A high-performance, fully offline desktop utility for converting ebooks (EPUB, MOBI, DOCX) to PDF and compressing PDFs with visually lossless optimization. Inspired by iLovePDF Desktop and Adobe Acrobat.

Built with Tauri v2 (Rust core + native webview), React 19, TypeScript, and Tailwind CSS v4.

---

## Tech Stack

- **Shell**: Tauri v2 (Rust binary + native OS webview) — small footprint, native file dialogs, IPC for local CLI tools
- **Frontend**: React 19 + TypeScript + Tailwind CSS v4 + lucide-react
- **Native CLI sidecars** (invoked via Tauri IPC): `ghostscript`, `qpdf`, `mozjpeg`, `jbig2enc`, `ocrmypdf`, `tesseract`, `pandoc`

---

## Features

- **Convert** EPUB / MOBI / DOCX → PDF (via Pandoc)
- **Compress** PDF with visually lossless optimization:
  - Image classification (color photos, line art, scanned text)
  - JPEG / PNG / JBIG2 recompression at target DPI
  - Ghostscript stream cleanup + QPDF linearization
  - Optional OCR text layer (Tesseract via OCRmyPDF)
- **Before / after** visual comparison modal
- **Live console** showing native CLI output

---

## Compression Pipeline

```
       [ Input Document: PDF / EPUB / MOBI / DOCX ]
                          │
                          ▼
            ┌───────────────────────────┐
            │ 1. Format & Stream Parser │ ← qpdf / pdf-parser
            └─────────────┬─────────────┘
                          │
                          ▼
            ┌───────────────────────────┐
            │ 2. Image Classifier       │ ← pdf-images (color / line art / scanned)
            └─────────────┬─────────────┘
                          │
            ┌─────────────┼─────────────┐
            ▼             ▼             ▼
      ┌──────────┐  ┌──────────┐  ┌──────────┐
      │ Color    │  │ Line Art │  │ Scanned  │
      │ Photos   │  │ Graphics │  │ Text     │
      └────┬─────┘  └────┬─────┘  └────┬─────┘
           ▼             ▼             ▼
      ┌──────────┐  ┌──────────┐  ┌──────────┐
      │ MozJPEG  │  │ PNG Opt  │  │ JBIG2    │
      │ 150 DPI  │  │ Palette  │  │ + OCR    │
      │ 82% Q    │  │ Quant    │  │ Overlay  │
      └────┬─────┘  └────┬─────┘  └────┬─────┘
           └─────────────┼─────────────┘
                         ▼
            ┌───────────────────────────┐
            │ 3. Stream Replacement     │ ← merge recompressed streams back into PDF
            └─────────────┬─────────────┘
                          ▼
            ┌───────────────────────────┐
            │ 4. Ghostscript Cleanup    │ ← -sDEVICE=pdfwrite, font subsetting
            └─────────────┬─────────────┘
                          ▼
            ┌───────────────────────────┐
            │ 5. QPDF Linearization     │ ← --linearize --object-streams=generate
            └─────────────┬─────────────┘
                          ▼
            ┌───────────────────────────┐
            │ 6. OCRmyPDF Text Layer    │ ← optional, Tesseract 5
            └─────────────┬─────────────┘
                          ▼
            [ Visually Lossless Output PDF ]
```

---

## Compression Presets

| Preset | DPI | JPEG Q | Target Reduction | Use Case |
| --- | --- | --- | --- | --- |
| **Visually Lossless** | 150 | 82% | 50–75% | Archiving, sharing, screen reading |
| **Print** | 300 | 92% | 25–40% | Commercial printing |
| **Extreme** | 100 | 60% | 80–92% | Email attachments |
| **Custom** | Variable | Variable | Dynamic | Power users |

---

## Development

### Prerequisites
- Node.js 20+
- pnpm
- Rust toolchain (`rustup` — install from https://rustup.rs)
- Tauri v2 system deps: see https://tauri.app/start/prerequisites/
- Native CLI tools (for production use): `ghostscript`, `qpdf`, `mozjpeg`, `jbig2enc`, `ocrmypdf`, `tesseract`, `pandoc` — must be on `PATH`

### Install
```bash
pnpm install
```

### Run in dev mode
```bash
pnpm tauri:dev
```

### Build production binary
```bash
pnpm tauri:build
```

### Lint
```bash
pnpm lint
```

---

## Project Structure

```
.
├── src/                      # React + TypeScript frontend
│   ├── App.tsx               # Main layout
│   ├── components/           # UI components
│   │   ├── CubeLogo.tsx
│   │   ├── CompressionControls.tsx
│   │   ├── ConsoleDrawer.tsx
│   │   ├── FileQueue.tsx
│   │   ├── PipelineVisualizer.tsx
│   │   └── VisualComparisonModal.tsx
│   ├── types.ts              # Shared TS types
│   └── main.tsx
├── src-tauri/                # Rust backend + Tauri config
│   ├── Cargo.toml
│   ├── tauri.conf.json
│   ├── capabilities/
│   └── src/
│       ├── main.rs
│       └── lib.rs            # Tauri commands (IPC handlers)
├── index.html
├── vite.config.ts
├── tsconfig.json
└── package.json
```

---

## Privacy

All processing happens locally on the user's machine. No files, telemetry, or metadata leave the device.
