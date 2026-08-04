# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

---

## Project Overview

**Ziv** is a fully offline desktop utility for:
1. **Converting** ebooks (EPUB, MOBI, DOCX) to PDF
2. **Compressing** PDFs with visually lossless optimization (50–75% typical reduction)

Built with Tauri v2 (Rust core + native webview) wrapping a React 19 + TypeScript + Tailwind CSS v4 frontend. All processing is local — no network calls, no telemetry.

---

## Common Commands

```bash
pnpm install              # install deps (pnpm only — see Preferences)
pnpm tauri:dev            # run app in dev mode (hot-reload)
pnpm tauri:build          # build production binary
pnpm dev                  # vite only (no Tauri shell — for UI iteration)
pnpm build                # vite build only (outputs to dist/)
pnpm lint                 # tsc --noEmit — type-check the frontend
```

There is **no test suite yet**. The frontend is `tsc --noEmit`-clean.

---

## Architecture

### Two flows, not one
The app explicitly separates conversion and compression. The queue UI surfaces different buttons depending on input format:
- `CONVERT_TO_PDF` — only when EPUB/MOBI/DOCX is in the queue; calls `runConversionPipeline()` in `src/App.tsx`
- `COMPRESS_PDF` — only when PDF is in the queue; calls `runCompressionPipeline()` in `src/App.tsx`

After a successful conversion, the resulting PDF is **not** auto-compressed — the user explicitly chooses.

### Frontend (`src/`)
- `App.tsx` — top-level layout, owns all file/pipeline state. `runConversionPipeline()` and `runCompressionPipeline()` call Tauri `invoke()` (no more mocked `setInterval`).
- `types.ts` — single source of truth for `DocumentFile` (note the optional `path` field for native-dialog-sourced files), `PipelineStep`, `PipelineSettings`. **Mirror any schema additions in the Rust IPC command signatures.**
- `components/` — `FileQueue`, `PipelineVisualizer`, `CompressionControls`, `ConsoleDrawer`, `VisualComparisonModal`, `CubeLogo`.
- The pipeline steps are `INITIAL_PIPELINE_STEPS` in `App.tsx` — a static array used for UI display.

### Backend (`src-tauri/`)
- `src/lib.rs` — Tauri builder, registered plugins, and **IPC command handlers**:
  - `open_file_dialog(fileType)` → `Vec<String>` of absolute paths
  - `convert_to_pdf(inputPath)` → `{ output_path, page_count, file_size }` (shell out to `pandoc`)
  - `compress_pdf(inputPath, settings)` → `{ output_path, original_size, compressed_size, reduction_pct }` (shell out to `gs`, `qpdf`, optional `ocrmypdf`)
- `src/main.rs` — entry point that calls `ziv_lib::run()`.
- `tauri.conf.json` — window config, identifier, bundling. `frontendDist` must point to `../dist` (Vite output).
- `capabilities/default.json` — **list every plugin permission the app needs here** when adding shell-sidecar commands. Tauri v2 is permission-based; missing permissions = silent runtime errors.

### Mock vs. real
**Done.** `runConversionPipeline()` and `runCompressionPipeline()` in `App.tsx` invoke `convert_to_pdf` and `compress_pdf` Tauri commands. The pipeline visualizer still animates abstract steps (`activeStepIndex`), but the actual work happens via real OS processes.

The frontend **mock data** in `INITIAL_FILES` (the two demo entries with random sizes/page counts) still loads on app start — that's intentional demo state for visual review; the real path is when the user opens the native dialog or drops files.

---

## Native Sidecars (wired, system-install)

The compression pipeline shells out from `src-tauri/src/lib.rs` via `tauri-plugin-shell`:
- `pandoc` — EPUB/MOBI/DOCX → PDF conversion (`convert_to_pdf`)
- `gs` (Ghostscript) — stream cleanup, font subsetting, image downsampling (`compress_pdf` stage 1)
- `qpdf` — linearization, object stream merging (`compress_pdf` stage 2)
- `ocrmypdf` (with Tesseract backend) — OCR text layer overlay (`compress_pdf` stage 3, optional)

`mozjpeg`, `jbig2enc` are **not yet invoked** — Ghostscript's built-in JPEG encoder handles the JPG path today. `mozjpeg` direct invocation can replace it for finer quality control if needed later.

All binaries must be on `PATH` at runtime. Errors include a hint (`"...is it installed and on PATH?"`). For production, bundle as Tauri sidecars via `tauri.conf.json` `bundle.externalBin`.

---

## Conventions

- **Imports**: components use relative paths (`../types`, `./CubeLogo`).
- **Styling**: Tailwind utility classes only; dark theme by default (`bg-[#0B0B0B]`, gold accents `#e3c374`).
- **Icons**: `lucide-react` for icons, **not** Material Symbols (despite legacy usage in some components — see `file_format` icon in `FileQueue.tsx`). Material Symbols are still referenced as fallback; new code should prefer `lucide-react`.
- **State**: plain `useState` in `App.tsx`. No Redux/Zustand yet — keep it that way until a real need appears.
- **TS strictness**: `tsc --noEmit` must stay clean before any commit.

---

## Maintenance

This file should be kept current. When to update it:
- **Add a new Tauri IPC command** → update the Architecture section and list the new command.
- **Add a new npm dep** → update Common Commands if it adds a script.
- **Change the pipeline architecture** (e.g., add parallel batch processing) → update the "Two flows, not one" section.
- **Change compression defaults** (DPI, JPEG quality, presets) → update README's preset table.
- **Wire native sidecars** → update "Native Sidecars (planned, not yet wired)" to reflect what's live.

**To update CLAUDE.md mid-session** with learnings from what just happened, run:
```
/revise-claude-md
```
This invokes the `claude-md-management` plugin (already installed) which reflects on the session and proposes focused additions.

**For periodic audits** or larger rewrites, the `claude-md-management` plugin's `claude-md-improver` skill is available via the Skill tool.

Do **not** edit CLAUDE.md for:
- Generic best practices ("write good code", "test thoroughly")
- File-by-file listings already obvious from `tree`/`ls`
- Things already in README.md (project overview, presets, structure)