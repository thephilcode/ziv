export type CompressionPreset = 'lossless' | 'print' | 'extreme' | 'custom';

export type FileStatus = 'queued' | 'analyzing' | 'compressing' | 'completed' | 'failed';

export interface PipelineStep {
  id: string;
  name: string;
  description: string;
  commandSnippet: string;
  tool: 'pdf-parser' | 'jpeg-optimizer' | 'optipng' | 'jbig2' | 'ghostscript' | 'qpdf' | 'ocrmypdf' | 'pandoc';
  status: 'idle' | 'running' | 'done' | 'skipped' | 'error';
  executionTimeMs?: number;
}

export type FlowType = 'convert' | 'compress';

export interface PipelineSettings {
  preset: CompressionPreset;
  targetDpi: number; // e.g. 150 for screen, 300 for print, 100 for extreme
  jpegQuality: number; // 1-100
  jbig2Scans: boolean; // JBIG2 bi-level compression for text scans
  pngOptimization: boolean;
  ocrEnabled: boolean;
  ocrLanguage: string;
  ghostscriptOptimization: boolean;
  qpdfLinearize: boolean;
  fontSubsetting: boolean;
}

export interface DocumentFile {
  id: string;
  name: string;
  path?: string; // filesystem path when sourced from native dialog; mock data has no real path
  originalSize: number; // bytes
  compressedSize?: number; // bytes
  format: 'PDF' | 'EPUB' | 'MOBI' | 'DOCX' | 'CBZ' | 'TXT';
  pageCount: number;
  imageCount: number;
  scannedPages: number;
  status: FileStatus;
  progress: number; // 0-100
  currentStepIndex: number;
  pipelineSteps: PipelineStep[];
  logs: string[];
  thumbnailUrl?: string;
  compressedUrl?: string;
}
