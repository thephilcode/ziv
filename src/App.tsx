import React, { useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import {
  DocumentFile,
  PipelineSettings,
  PipelineStep,
} from './types';
import { PipelineVisualizer } from './components/PipelineVisualizer';
import { CompressionControls } from './components/CompressionControls';
import { FileQueue } from './components/FileQueue';
import { VisualComparisonModal } from './components/VisualComparisonModal';
import { ConsoleDrawer } from './components/ConsoleDrawer';
import { CubeLogo } from './components/CubeLogo';

const INITIAL_PIPELINE_STEPS: PipelineStep[] = [
  {
    id: 'parse',
    name: 'Input Parser',
    description: 'Parse xref object tree, catalog indirect image streams & font references.',
    commandSnippet: 'pdf-parser --inspect --extract-streams input.pdf',
    tool: 'pdf-parser',
    status: 'idle',
  },
  {
    id: 'detect',
    name: 'Image Extractor',
    description: 'Identify color photographs, line art vector graphics, and bi-level scanned text.',
    commandSnippet: 'pdf-images -list input.pdf',
    tool: 'jpeg-optimizer',
    status: 'idle',
  },
  {
    id: 'jpeg-opt',
    name: 'Recompressor',
    description: 'Downsample rasters to target DPI (150 DPI) & recompress JPEG DCT tables.',
    commandSnippet: 'mozjpeg -quality 82 -scale 150dpi -outfile img_opt.jpg',
    tool: 'jpeg-optimizer',
    status: 'idle',
  },
  {
    id: 'ghostscript',
    name: 'Stream Cleaner',
    description: 'Perform stream cleanup, font subsetting, and PDF structure flattening.',
    commandSnippet: 'gs -sDEVICE=pdfwrite -dPDFSETTINGS=/ebook -dCompatibilityLevel=1.7',
    tool: 'ghostscript',
    status: 'idle',
  },
  {
    id: 'qpdf',
    name: 'Object Linearizer',
    description: 'Consolidate duplicate objects and enable fast web view byte-range streams.',
    commandSnippet: 'qpdf --linearize --object-streams=generate input.pdf output.pdf',
    tool: 'qpdf',
    status: 'idle',
  },
  {
    id: 'ocr',
    name: 'OCR Generator',
    description: 'Generate invisible searchable text sandwich layer using Tesseract 5.',
    commandSnippet: 'ocrmypdf --sidecar text.txt --skip-text input.pdf output_ocr.pdf',
    tool: 'ocrmypdf',
    status: 'idle',
  },
];

const INITIAL_FILES: DocumentFile[] = [
  {
    id: 'file-1',
    name: 'Q3_Financial_Review_Detailed.pdf',
    originalSize: 124500000, // 124.5 MB
    compressedSize: 18200000, // 18.2 MB (-85.3%)
    format: 'PDF',
    pageCount: 124,
    imageCount: 86,
    scannedPages: 38,
    status: 'completed',
    progress: 100,
    currentStepIndex: 5,
    pipelineSteps: INITIAL_PIPELINE_STEPS.map((s) => ({ ...s, status: 'done' })),
    logs: [
      '[SYS] Initializing Ghostscript Engine...',
      '[SYS] Local instance 01 active on localhost:4902',
      'ghostscript -sDEVICE=pdfwrite -dCompatibilityLevel=1.4 -dPDFSETTINGS=/printer -dNOPAUSE -dQUIET -dBATCH -sOutputFile=compressed.pdf original.pdf',
      '[PROC] Processing object stream 142/590...',
      '[PROC] Downsampling images to 150 DPI (Bicubic)',
      '[OK] Step 01: Input Parser Complete',
      '[PROC] Executing QPDF --linearize...',
      '[WARN] Non-embedded font "Helvetica-Bold" detected. Substitution active.',
      '[OK] Task finished in 4.2s',
    ],
  },
  {
    id: 'file-2',
    name: 'Project_Nebula_User_Manual.epub',
    originalSize: 22800000, // 22.8 MB
    compressedSize: 6100000, // 6.1 MB (-73%)
    format: 'EPUB',
    pageCount: 310,
    imageCount: 112,
    scannedPages: 0,
    status: 'completed',
    progress: 100,
    currentStepIndex: 5,
    pipelineSteps: INITIAL_PIPELINE_STEPS.map((s) => ({ ...s, status: 'done' })),
    logs: [
      '[PANDOC] Parsing EPUB XHTML content & metadata...',
      '[EXTRACT] Unpacked 112 embedded PNG/JPEG diagram assets.',
      '[PNG] Optimizing 64 diagram PNGs with palette quantification...',
      '[GS] Generating clean vector PDF layout with 150 DPI responsive images...',
      '[QPDF] Squeezed structural PDF streams and linearized web views.',
      '[OK] Task finished in 3.1s',
    ],
  },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<'workspace' | 'pipeline' | 'vault' | 'settings'>('workspace');
  const [activeNav, setActiveNav] = useState<'analyze' | 'extract' | 'process' | 'clean' | 'export'>('extract');

  const [files, setFiles] = useState<DocumentFile[]>(INITIAL_FILES);
  const [settings, setSettings] = useState<PipelineSettings>({
    preset: 'lossless',
    targetDpi: 150,
    jpegQuality: 82,
    jbig2Scans: true,
    pngOptimization: true,
    ocrEnabled: true,
    ocrLanguage: 'eng',
    ghostscriptOptimization: true,
    qpdfLinearize: true,
    fontSubsetting: true,
  });

  const [activeStepIndex, setActiveStepIndex] = useState<number>(0);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [comparingFile, setComparingFile] = useState<DocumentFile | null>(null);
  const [isConsoleOpen, setIsConsoleOpen] = useState<boolean>(true);
  const [globalLogs, setGlobalLogs] = useState<string[]>([
    '[SYS] Initializing Ghostscript Engine...',
    '[SYS] Local instance 01 active on localhost:4902',
    'ghostscript -sDEVICE=pdfwrite -dCompatibilityLevel=1.4 -dPDFSETTINGS=/printer -dNOPAUSE -dQUIET -dBATCH -sOutputFile=compressed.pdf original.pdf',
    '[PROC] Processing object stream 142/590...',
    '[PROC] Downsampling images to 150 DPI (Bicubic)',
    '[OK] Step 01: Input Parser Complete',
    '[PROC] Executing QPDF --linearize...',
    '[OK] Task finished in 4.2s',
  ]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement> | React.DragEvent) => {
    let uploadedFiles: File[] = [];

    if ('files' in e.target && e.target.files) {
      uploadedFiles = Array.from(e.target.files);
    } else if ('dataTransfer' in e && e.dataTransfer.files) {
      e.preventDefault();
      uploadedFiles = Array.from(e.dataTransfer.files);
    }

    if (uploadedFiles.length === 0) return;

    const newDocs: DocumentFile[] = uploadedFiles.map((file, idx) => {
      const ext = file.name.split('.').pop()?.toUpperCase() || 'PDF';
      const format = (['PDF', 'EPUB', 'MOBI', 'DOCX', 'TXT'].includes(ext) ? ext : 'PDF') as DocumentFile['format'];
      const pageCount = Math.floor(Math.random() * 80) + 12;

      return {
        id: `file-${Date.now()}-${idx}`,
        name: file.name,
        originalSize: file.size || Math.floor(Math.random() * 15000000) + 5000000,
        format,
        pageCount,
        imageCount: Math.floor(pageCount * 0.7),
        scannedPages: format === 'PDF' ? Math.floor(pageCount * 0.2) : 0,
        status: 'queued',
        progress: 0,
        currentStepIndex: 0,
        pipelineSteps: INITIAL_PIPELINE_STEPS.map((s) => ({ ...s, status: 'idle' })),
        logs: [`[SYS] ${file.name} queued for pipeline execution.`],
      };
    });

    setFiles((prev) => [...prev, ...newDocs]);
    setGlobalLogs((prev) => [...prev, `[PROC] Queued ${newDocs.length} new file(s) for compression.`]);
  };

  const openNativeDialog = async () => {
    try {
      const paths = await invoke<string[]>('open_file_dialog', { fileType: 'all' });
      if (paths.length === 0) return;

      const newDocs: DocumentFile[] = paths.map((p, idx) => {
        const path = p.replace(/\\/g, '/');
        const filename = path.split('/').pop() ?? 'file';
        const ext = filename.split('.').pop()?.toUpperCase() ?? 'PDF';
        const format = (['PDF', 'EPUB', 'MOBI', 'DOCX'].includes(ext) ? ext : 'PDF') as DocumentFile['format'];
        return {
          id: `file-${Date.now()}-${idx}`,
          name: filename,
          path,
          originalSize: 0, // populated after inspection; Tauri IPC can be extended to stat the file
          format,
          pageCount: 0,
          imageCount: 0,
          scannedPages: 0,
          status: 'queued',
          progress: 0,
          currentStepIndex: 0,
          pipelineSteps: INITIAL_PIPELINE_STEPS.map((s) => ({ ...s, status: 'idle' })),
          logs: [`[SYS] ${filename} queued (${path})`],
        };
      });

      setFiles((prev) => [...prev, ...newDocs]);
      setGlobalLogs((prev) => [...prev, `[PROC] Queued ${newDocs.length} file(s) from native dialog.`]);
    } catch (err) {
      setGlobalLogs((prev) => [...prev, `[ERR] ${String(err)}`]);
    }
  };

  const removeFile = (id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const runConversionPipeline = async () => {
    if (isProcessing) return;
    setIsProcessing(true);
    setActiveStepIndex(0);

    const queuedFiles = files.filter(
      (f) =>
        (f.format === 'EPUB' || f.format === 'MOBI' || f.format === 'DOCX') &&
        (f.status === 'queued' || f.status === 'completed')
    );
    if (queuedFiles.length === 0) {
      setIsProcessing(false);
      return;
    }

    setGlobalLogs((prev) => [...prev, `[CONVERT] Starting ${queuedFiles.length} file(s) via pandoc...`]);

    for (const file of queuedFiles) {
      setFiles((prev) =>
        prev.map((f) =>
          f.id === file.id
            ? {
                ...f,
                status: 'converting',
                progress: 5,
                logs: [...f.logs, `[PANDOC] Converting ${file.name} → PDF...`],
              }
            : f
        )
      );

      try {
        const result = await invoke<{ output_path: string; file_size: number; page_count: number }>(
          'convert_to_pdf',
          { inputPath: file.path ?? file.name }
        );

        setFiles((prev) =>
          prev.map((f) =>
            f.id === file.id
              ? {
                  ...f,
                  status: 'completed',
                  progress: 100,
                  format: 'PDF',
                  compressedSize: result.file_size,
                  logs: [...f.logs, `[OK] Wrote ${result.output_path}`],
                }
              : f
          )
        );
        setGlobalLogs((prev) => [...prev, `[OK] Converted ${file.name}`]);
      } catch (err) {
        setFiles((prev) =>
          prev.map((f) =>
            f.id === file.id
              ? {
                  ...f,
                  status: 'failed',
                  logs: [...f.logs, `[ERR] ${String(err)}`],
                }
              : f
          )
        );
        setGlobalLogs((prev) => [...prev, `[ERR] ${file.name}: ${String(err)}`]);
      }
    }

    setActiveStepIndex(5);
    setIsProcessing(false);
    setGlobalLogs((prev) => [...prev, `[OK] Conversion batch finished.`]);
  };

  const runCompressionPipeline = async () => {
    if (isProcessing) return;
    setIsProcessing(true);
    setActiveStepIndex(0);

    const queuedFiles = files.filter(
      (f) => f.format === 'PDF' && (f.status === 'queued' || f.status === 'completed')
    );
    if (queuedFiles.length === 0) {
      setIsProcessing(false);
      return;
    }

    setGlobalLogs((prev) => [...prev, `[PROC] Compressing ${queuedFiles.length} PDF(s)...`]);

    for (const file of queuedFiles) {
      setActiveStepIndex(0);
      setFiles((prev) =>
        prev.map((f) =>
          f.id === file.id
            ? {
                ...f,
                status: 'compressing',
                progress: 5,
                logs: [...f.logs, `[GS] Compressing ${file.name}...`],
              }
            : f
        )
      );

      try {
        const result = await invoke<{
          output_path: string;
          original_size: number;
          compressed_size: number;
          reduction_pct: number;
        }>('compress_pdf', {
          inputPath: file.path ?? file.name,
          settings: {
            target_dpi: settings.targetDpi,
            jpeg_quality: settings.jpegQuality,
            jbig2_scans: settings.jbig2Scans,
            png_optimization: settings.pngOptimization,
            ocr_enabled: settings.ocrEnabled,
            ocr_language: settings.ocrLanguage,
            ghostscript_optimization: settings.ghostscriptOptimization,
            qpdf_linearize: settings.qpdfLinearize,
            font_subsetting: settings.fontSubsetting,
          },
        });

        setActiveStepIndex(5);
        setFiles((prev) =>
          prev.map((f) =>
            f.id === file.id
              ? {
                  ...f,
                  status: 'completed',
                  progress: 100,
                  compressedSize: result.compressed_size,
                  logs: [
                    ...f.logs,
                    `[GS] ${file.name}: -${result.reduction_pct.toFixed(1)}%`,
                    `[OK] Output: ${result.output_path}`,
                  ],
                }
              : f
          )
        );
        setGlobalLogs((prev) => [
          ...prev,
          `[OK] ${file.name}: ${result.original_size} → ${result.compressed_size} (-${result.reduction_pct.toFixed(1)}%)`,
        ]);
      } catch (err) {
        setActiveStepIndex(5);
        setFiles((prev) =>
          prev.map((f) =>
            f.id === file.id
              ? {
                  ...f,
                  status: 'failed',
                  logs: [...f.logs, `[ERR] ${String(err)}`],
                }
              : f
          )
        );
        setGlobalLogs((prev) => [...prev, `[ERR] ${file.name}: ${String(err)}`]);
      }
    }

    setIsProcessing(false);
    setGlobalLogs((prev) => [...prev, `[OK] Compression batch finished.`]);
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#0B0B0B] text-[#e5e2e1] font-sans">
      {/* SideNavBar */}
      <aside className="flex flex-col h-full py-4 items-center bg-[#0e0e0e] border-r border-[#2E2E2E] w-20 shrink-0 z-30 select-none">
        <div className="mb-8 flex flex-col items-center gap-1.5 cursor-pointer">
          <CubeLogo className="w-9 h-9" />
          <span className="font-mono text-[10px] font-bold text-[#e3c374] tracking-tight">
            PDF.Core
          </span>
        </div>

        <nav className="flex flex-col gap-4 flex-1 w-full">
          {[
            { id: 'analyze', icon: 'analytics', label: 'Analyze' },
            { id: 'extract', icon: 'wallpaper', label: 'Extract' },
            { id: 'process', icon: 'settings_input_component', label: 'Process' },
            { id: 'clean', icon: 'cleaning_services', label: 'Clean' },
            { id: 'export', icon: 'output', label: 'Export' },
          ].map((item) => {
            const isActive = activeNav === item.id;
            return (
              <div
                key={item.id}
                onClick={() => setActiveNav(item.id as any)}
                className={`flex flex-col items-center gap-1 cursor-pointer transition-all py-1 w-full ${
                  isActive
                    ? 'text-[#e3c374] border-l-2 border-[#e3c374] bg-[#1c1b1b]'
                    : 'text-[#c4c7c7] hover:text-white'
                }`}
              >
                <div className="p-1.5 rounded">
                  <span className="material-symbols-outlined text-xl">{item.icon}</span>
                </div>
                <span className="font-mono text-[10px]">{item.label}</span>
              </div>
            );
          })}
        </nav>

        <div className="mt-auto flex flex-col gap-4 items-center">
          <span
            onClick={() => setIsConsoleOpen(!isConsoleOpen)}
            className="material-symbols-outlined text-[#c4c7c7] hover:text-[#e3c374] cursor-pointer text-xl"
            title="Terminal Console"
          >
            terminal
          </span>
        </div>
      </aside>

      {/* Main Canvas */}
      <main className="flex-1 flex flex-col overflow-hidden architect-grid bg-[#0B0B0B] relative">
        {/* TopNavBar */}
        <header className="flex justify-between items-center w-full px-6 h-16 bg-[#0B0B0B] border-b border-[#2E2E2E] shrink-0 z-20">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-extrabold text-[#e3c374] tracking-tight font-heading">
              Converter Engine
            </h1>
            <div className="flex items-center gap-2">
              <span className="bg-[#5c4600] text-[#e3c374] font-mono text-[10px] px-2.5 py-0.5 rounded border border-[#e3c374]/20 font-bold">
                Visually Lossless Engine
              </span>
            </div>
          </div>

          <div className="hidden md:flex gap-6 font-mono text-xs">
            {[
              { id: 'workspace', label: 'Workspace' },
              { id: 'pipeline', label: 'Pipeline' },
              { id: 'vault', label: 'Vault' },
              { id: 'settings', label: 'Settings' },
            ].map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`pb-1 transition-colors cursor-pointer ${
                    isActive
                      ? 'text-[#e3c374] border-b-2 border-[#e3c374] font-bold'
                      : 'text-[#c4c7c7] hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

        </header>

        {/* Scrollable Workspace */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-6 pb-28">
          {/* Hero Dropzone */}
          <section
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleFileUpload}
            className="relative w-full h-72 bg-[#0e0e0e] border border-[#2E2E2E] flex flex-col items-center justify-center group cursor-pointer overflow-hidden rounded transition-all hover:border-[#e3c374]/60"
          >
            <input
              type="file"
              multiple
              accept=".pdf,.epub,.mobi,.docx,.txt"
              onChange={handleFileUpload}
              className="absolute inset-0 opacity-0 cursor-pointer z-10"
            />

            {/* Corner marks */}
            <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-[#e3c374]/40"></div>
            <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-[#e3c374]/40"></div>
            <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-[#e3c374]/40"></div>
            <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-[#e3c374]/40"></div>

            <div className="relative z-10 flex flex-col items-center transition-transform duration-500 group-hover:scale-105">
              <div className="w-16 h-16 mb-3 flex items-center justify-center rounded-full border border-[#e3c374]/30 bg-[#e3c374]/5">
                <span className="material-symbols-outlined text-[#e3c374] text-4xl">
                  upload_file
                </span>
              </div>
              <h2 className="text-2xl font-black text-white tracking-widest font-heading mb-1">
                DROP_FILES_HERE
              </h2>
              <p className="font-mono text-xs text-[#555555] mb-4">
                LOCAL_PIPELINE_ACTIVE
              </p>
              <div className="flex gap-3 items-center">
                {['.PDF', '.EPUB', '.MOBI', '.DOCX'].map((fmt) => (
                  <span
                    key={fmt}
                    className="font-mono text-xs px-3 py-1 bg-[#1F1F1F] border border-[#2E2E2E] text-[#c4c7c7] rounded"
                  >
                    {fmt}
                  </span>
                ))}
                <button
                  type="button"
                  onClick={(ev) => {
                    ev.stopPropagation();
                    openNativeDialog();
                  }}
                  className="font-mono text-xs px-3 py-1 bg-[#e3c374] hover:bg-[#ffdf93] text-[#241a00] font-bold rounded transition-all z-20"
                >
                  OPEN_FILE
                </button>
              </div>
            </div>
          </section>

          {/* Execution Pipeline Status */}
          <PipelineVisualizer
            steps={INITIAL_PIPELINE_STEPS}
            activeStepIndex={activeStepIndex}
            isProcessing={isProcessing}
          />

          {/* Controls + Batch Queue Split Grid */}
          <div className="grid grid-cols-12 gap-6">
            {/* Left Column: Controls */}
            <div className="col-span-12 lg:col-span-4 space-y-4">
              <CompressionControls
                settings={settings}
                onChange={setSettings}
                disabled={isProcessing}
              />
            </div>

            {/* Right Column: Queue & Interactive Comparison */}
            <div className="col-span-12 lg:col-span-8 space-y-6">
              {/* Batch Queue */}
              <FileQueue
                files={files}
                onRemoveFile={removeFile}
                onSelectCompare={(file) => setComparingFile(file)}
                onConvertAll={runConversionPipeline}
                onCompressAll={runCompressionPipeline}
                isProcessing={isProcessing}
              />
            </div>
          </div>
        </div>

        {/* Console Drawer */}
        <ConsoleDrawer
          logs={globalLogs}
          isOpen={isConsoleOpen}
          onToggle={() => setIsConsoleOpen(!isConsoleOpen)}
        />
      </main>

      {/* Visual Side-by-Side Comparison Modal */}
      <VisualComparisonModal
        file={comparingFile}
        onClose={() => setComparingFile(null)}
      />
    </div>
  );
}
