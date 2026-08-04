import React, { useState } from 'react';
import { DocumentFile } from '../types';

interface Props {
  file: DocumentFile | null;
  onClose: () => void;
}

export const VisualComparisonModal: React.FC<Props> = ({ file, onClose }) => {
  const [splitPos, setSplitPos] = useState<number>(50);

  if (!file) return null;

  const originalSizeMB = (file.originalSize / (1024 * 1024)).toFixed(1);
  const compressedSizeMB = file.compressedSize ? (file.compressedSize / (1024 * 1024)).toFixed(1) : '0';
  const savingsPct = file.compressedSize ? Math.round(((file.originalSize - file.compressedSize) / file.originalSize) * 100) : 0;

  return (
    <div className="fixed inset-0 z-50 bg-[#0B0B0B]/90 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-[#141313] border border-[#2E2E2E] rounded-xl w-full max-w-5xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-4 border-b border-[#2E2E2E] flex items-center justify-between bg-[#0e0e0e]">
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-[#e3c374] text-2xl">
              visibility
            </span>
            <div>
              <h3 className="text-sm font-bold text-[#e5e2e1] font-mono">
                VISUAL_INSPECTION // {file.name}
              </h3>
              <p className="text-xs font-mono text-[#8e9192]">
                RAW: <span className="text-[#e5e2e1]">{originalSizeMB} MB</span> • COMPRESSED:{' '}
                <span className="text-[#34d399] font-bold">{compressedSizeMB} MB</span> (
                <span className="text-[#34d399] font-bold">-{savingsPct}% REDUCTION</span>)
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-[#8e9192] hover:text-[#e5e2e1] hover:bg-[#2E2E2E] rounded transition-all cursor-pointer"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {/* Inspection Viewport */}
        <div className="relative flex-1 bg-[#1F1F1F] overflow-hidden p-6 flex items-center justify-center min-h-[420px]">
          <div className="relative border border-[#2E2E2E] bg-white rounded shadow-2xl overflow-hidden w-[650px] h-[480px]">
            {/* Split Screen Container */}
            <div className="absolute inset-0 select-none">
              {/* Left Side: 150 DPI Raw */}
              <div className="absolute inset-0 bg-[#0d1117] p-8 flex flex-col justify-between text-slate-100 overflow-hidden w-full">
                <div className="space-y-4 font-mono">
                  <div className="flex justify-between items-center border-b border-slate-700 pb-2">
                    <span className="text-xs font-bold text-[#e3c374]">150_DPI_RAW_OPTIMIZED</span>
                    <span className="text-[10px] text-slate-400">GHOSTSCRIPT 10.03</span>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-300">
                    High-density raster streams are quantized using MozJPEG DCT tables. Structural font subsetting unifies glyph tables into a streamlined PDF object tree.
                  </p>

                  <div className="p-4 bg-[#161b22] border border-slate-700 rounded">
                    <h5 className="text-xs font-bold text-slate-200 mb-1">Vector Diagram & Raster Texture</h5>
                    <div className="h-32 bg-gradient-to-tr from-amber-900/60 via-amber-600/40 to-yellow-500/20 rounded border border-amber-500/30 flex items-center justify-center text-[#e3c374] font-mono text-xs font-bold">
                      MozJPEG Quantized Stream (82% Quality)
                    </div>
                  </div>
                </div>

                <div className="text-[10px] text-slate-400 text-center font-mono border-t border-slate-800 pt-2">
                  PAGE 1 OF {file.pageCount} • PRESET: VISUALLY LOSSLESS
                </div>
              </div>

              {/* Right Side Overlay: 300 DPI HQ */}
              <div
                className="absolute top-0 bottom-0 right-0 bg-[#161b22] border-l-2 border-[#e3c374] overflow-hidden p-8 flex flex-col justify-between text-slate-100 shadow-2xl"
                style={{ left: `${splitPos}%` }}
              >
                <div className="space-y-4 font-mono w-[650px]">
                  <div className="flex justify-between items-center border-b border-slate-700 pb-2">
                    <span className="text-xs font-bold text-[#e3c374]">300_DPI_ORIGINAL_HQ</span>
                    <span className="text-[10px] text-emerald-400">UNCOMPRESSED</span>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-300">
                    High-density raster streams are quantized using MozJPEG DCT tables. Structural font subsetting unifies glyph tables into a streamlined PDF object tree.
                  </p>

                  <div className="p-4 bg-[#0d1117] border border-slate-700 rounded">
                    <h5 className="text-xs font-bold text-slate-200 mb-1">Vector Diagram & Raster Texture</h5>
                    <div className="h-32 bg-gradient-to-tr from-yellow-600/80 via-amber-500/60 to-amber-300/40 rounded border border-[#e3c374] flex items-center justify-center text-[#241a00] bg-[#e3c374] font-mono text-xs font-bold">
                      Original Uncompressed Master File (100% Bitrate)
                    </div>
                  </div>
                </div>

                <div className="text-[10px] text-slate-400 text-center font-mono border-t border-slate-800 pt-2 w-[650px]">
                  PAGE 1 OF {file.pageCount} • PREVIEW_MODE: SIDE_BY_SIDE
                </div>
              </div>

              {/* Slider handle */}
              <input
                type="range"
                min={10}
                max={90}
                value={splitPos}
                onChange={(e) => setSplitPos(Number(e.target.value))}
                className="absolute top-0 bottom-0 left-0 right-0 w-full h-full opacity-0 cursor-ew-resize z-20"
              />
            </div>
          </div>
        </div>

        {/* Footer info */}
        <div className="p-4 bg-[#0e0e0e] border-t border-[#2E2E2E] flex items-center justify-between font-mono text-xs text-[#8e9192]">
          <span className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[#34d399] text-base">verified</span>
            Drag slider left/right to compare original vs visually lossless output
          </span>

          <span className="bg-[#1F1F1F] px-2.5 py-1 rounded text-[#e5e2e1] border border-[#2E2E2E]">
            ENGINE_TYPE: GHOSTSCRIPT_10.03 + QPDF
          </span>
        </div>
      </div>
    </div>
  );
};
