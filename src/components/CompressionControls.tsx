import React from 'react';
import { PipelineSettings, CompressionPreset } from '../types';

interface Props {
  settings: PipelineSettings;
  onChange: (updated: PipelineSettings) => void;
  disabled?: boolean;
}

export const CompressionControls: React.FC<Props> = ({ settings, onChange, disabled }) => {
  const selectPreset = (preset: CompressionPreset) => {
    let targetDpi = 150;
    let jpegQuality = 82;
    let jbig2Scans = true;

    if (preset === 'print') {
      targetDpi = 300;
      jpegQuality = 92;
      jbig2Scans = false;
    } else if (preset === 'extreme') {
      targetDpi = 100;
      jpegQuality = 65;
      jbig2Scans = true;
    }

    onChange({
      ...settings,
      preset,
      targetDpi,
      jpegQuality,
      jbig2Scans,
    });
  };

  return (
    <div className="bg-[#1c1b1b] border border-[#2E2E2E] p-4 space-y-4 rounded">
      <div className="flex items-center justify-between border-b border-[#2E2E2E] pb-2">
        <h4 className="font-mono text-xs font-bold text-[#e3c374] tracking-wider uppercase">
          PROFILE_SELECT
        </h4>
        <span className="font-mono text-[10px] text-[#8e9192]">
          PRESET: {settings.preset.toUpperCase()}
        </span>
      </div>

      <div className="space-y-2">
        {/* Visually Lossless Preset */}
        <button
          type="button"
          disabled={disabled}
          onClick={() => selectPreset('lossless')}
          className={`w-full text-left p-3 flex items-center gap-3 transition-all rounded ${
            settings.preset === 'lossless'
              ? 'bg-[#e3c374] text-[#241a00] font-bold shadow-md shadow-[#e3c374]/10'
              : 'bg-[#1F1F1F] border border-[#2E2E2E] text-[#e5e2e1] hover:border-[#e3c374]'
          }`}
        >
          <span className="material-symbols-outlined text-xl">high_quality</span>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-bold leading-none">Visually Lossless</div>
            <div
              className={`text-[10px] font-mono mt-1 ${
                settings.preset === 'lossless' ? 'text-[#3e2e00]' : 'text-[#8e9192]'
              }`}
            >
              150 DPI • Prepress Grade • Imperceptible visual delta
            </div>
          </div>
          {settings.preset === 'lossless' && (
            <span className="material-symbols-outlined text-xl">check_circle</span>
          )}
        </button>

        {/* High Quality Print */}
        <button
          type="button"
          disabled={disabled}
          onClick={() => selectPreset('print')}
          className={`w-full text-left p-3 flex items-center gap-3 transition-all rounded ${
            settings.preset === 'print'
              ? 'bg-[#e3c374] text-[#241a00] font-bold shadow-md shadow-[#e3c374]/10'
              : 'bg-[#1F1F1F] border border-[#2E2E2E] text-[#e5e2e1] hover:border-[#e3c374]'
          }`}
        >
          <span className="material-symbols-outlined text-xl">print</span>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-bold leading-none">High Quality Print</div>
            <div
              className={`text-[10px] font-mono mt-1 ${
                settings.preset === 'print' ? 'text-[#3e2e00]' : 'text-[#8e9192]'
              }`}
            >
              300 DPI • Optimized for Paper & Press
            </div>
          </div>
          {settings.preset === 'print' && (
            <span className="material-symbols-outlined text-xl">check_circle</span>
          )}
        </button>

        {/* Extreme Compression */}
        <button
          type="button"
          disabled={disabled}
          onClick={() => selectPreset('extreme')}
          className={`w-full text-left p-3 flex items-center gap-3 transition-all rounded ${
            settings.preset === 'extreme'
              ? 'bg-[#e3c374] text-[#241a00] font-bold shadow-md shadow-[#e3c374]/10'
              : 'bg-[#1F1F1F] border border-[#2E2E2E] text-[#e5e2e1] hover:border-[#e3c374]'
          }`}
        >
          <span className="material-symbols-outlined text-xl">compress</span>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-bold leading-none">Extreme Compression</div>
            <div
              className={`text-[10px] font-mono mt-1 ${
                settings.preset === 'extreme' ? 'text-[#3e2e00]' : 'text-[#8e9192]'
              }`}
            >
              100 DPI • Mobile & Low-bandwidth Attachments
            </div>
          </div>
          {settings.preset === 'extreme' && (
            <span className="material-symbols-outlined text-xl">check_circle</span>
          )}
        </button>
      </div>

      <hr className="border-[#2E2E2E]" />

      {/* Range Sliders */}
      <div className="space-y-3 pt-1">
        <div className="space-y-1.5">
          <div className="flex justify-between font-mono text-xs">
            <span className="text-[#c4c7c7]">TARGET_DPI</span>
            <span className="text-[#e3c374] font-bold">{settings.targetDpi} DPI</span>
          </div>
          <input
            type="range"
            min={72}
            max={300}
            step={10}
            value={settings.targetDpi}
            disabled={disabled}
            onChange={(e) =>
              onChange({
                ...settings,
                preset: 'custom',
                targetDpi: Number(e.target.value),
              })
            }
            className="w-full h-1 bg-[#2E2E2E] rounded appearance-none cursor-pointer accent-[#e3c374]"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between font-mono text-xs">
            <span className="text-[#c4c7c7]">JPEG_QUALITY</span>
            <span className="text-[#e3c374] font-bold">{settings.jpegQuality}%</span>
          </div>
          <input
            type="range"
            min={40}
            max={98}
            step={2}
            value={settings.jpegQuality}
            disabled={disabled}
            onChange={(e) =>
              onChange({
                ...settings,
                preset: 'custom',
                jpegQuality: Number(e.target.value),
              })
            }
            className="w-full h-1 bg-[#2E2E2E] rounded appearance-none cursor-pointer accent-[#e3c374]"
          />
        </div>
      </div>

      {/* Checkboxes Grid */}
      <div className="grid grid-cols-2 gap-2 pt-2">
        <label className="flex items-center justify-between p-2.5 bg-[#1F1F1F] border border-[#2E2E2E] hover:border-[#e3c374] cursor-pointer rounded">
          <span className="text-[11px] font-mono text-[#e5e2e1]">JBIG2</span>
          <input
            type="checkbox"
            checked={settings.jbig2Scans}
            onChange={(e) => onChange({ ...settings, jbig2Scans: e.target.checked })}
            className="form-checkbox bg-[#2E2E2E] border-none text-[#e3c374] rounded focus:ring-0"
          />
        </label>

        <label className="flex items-center justify-between p-2.5 bg-[#1F1F1F] border border-[#2E2E2E] hover:border-[#e3c374] cursor-pointer rounded">
          <span className="text-[11px] font-mono text-[#e5e2e1]">OCR</span>
          <input
            type="checkbox"
            checked={settings.ocrEnabled}
            onChange={(e) => onChange({ ...settings, ocrEnabled: e.target.checked })}
            className="form-checkbox bg-[#2E2E2E] border-none text-[#e3c374] rounded focus:ring-0"
          />
        </label>

        <label className="flex items-center justify-between p-2.5 bg-[#1F1F1F] border border-[#2E2E2E] hover:border-[#e3c374] cursor-pointer rounded">
          <span className="text-[11px] font-mono text-[#e5e2e1]">GS_CLEAN</span>
          <input
            type="checkbox"
            checked={settings.ghostscriptOptimization}
            onChange={(e) => onChange({ ...settings, ghostscriptOptimization: e.target.checked })}
            className="form-checkbox bg-[#2E2E2E] border-none text-[#e3c374] rounded focus:ring-0"
          />
        </label>

        <label className="flex items-center justify-between p-2.5 bg-[#1F1F1F] border border-[#2E2E2E] hover:border-[#e3c374] cursor-pointer rounded">
          <span className="text-[11px] font-mono text-[#e5e2e1]">QPDF</span>
          <input
            type="checkbox"
            checked={settings.qpdfLinearize}
            onChange={(e) => onChange({ ...settings, qpdfLinearize: e.target.checked })}
            className="form-checkbox bg-[#2E2E2E] border-none text-[#e3c374] rounded focus:ring-0"
          />
        </label>
      </div>
    </div>
  );
};
