import React from 'react';
import { DocumentFile } from '../types';

interface Props {
  files: DocumentFile[];
  onRemoveFile: (id: string) => void;
  onSelectCompare: (file: DocumentFile) => void;
  onConvertAll: () => void;
  onCompressAll: () => void;
  isProcessing: boolean;
}

export const FileQueue: React.FC<Props> = ({
  files,
  onRemoveFile,
  onSelectCompare,
  onConvertAll,
  onCompressAll,
  isProcessing,
}) => {
  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const hasEbookFiles = files.some(
    (f) => f.format === 'EPUB' || f.format === 'MOBI' || f.format === 'DOCX'
  );
  const hasPdfFiles = files.some((f) => f.format === 'PDF');

  return (
    <div className="space-y-3">
      <div className="flex justify-between items-center px-1 font-mono text-xs">
        <h4 className="text-[#8e9192] uppercase font-bold tracking-wider">
          BATCH_QUEUE ({files.length < 10 ? `0${files.length}` : files.length})
        </h4>

        <div className="flex items-center gap-3">
          {hasEbookFiles && (
            <button
              type="button"
              disabled={files.length === 0 || isProcessing}
              onClick={onConvertAll}
              className="px-3.5 py-1.5 bg-[#1F1F1F] hover:bg-[#2E2E2E] disabled:opacity-50 text-[#e3c374] font-bold rounded font-mono text-xs flex items-center gap-2 transition-all border border-[#e3c374]/30 cursor-pointer"
            >
              <span className="material-symbols-outlined text-sm">transform</span>
              {isProcessing ? 'CONVERTING...' : 'CONVERT_TO_PDF'}
            </button>
          )}
          {hasPdfFiles && (
            <button
              type="button"
              disabled={files.length === 0 || isProcessing}
              onClick={onCompressAll}
              className="px-3.5 py-1.5 bg-[#e3c374] hover:bg-[#ffdf93] disabled:opacity-50 text-[#241a00] font-bold rounded font-mono text-xs flex items-center gap-2 transition-all shadow-md shadow-[#e3c374]/10 cursor-pointer"
            >
              <span className="material-symbols-outlined text-sm">compress</span>
              {isProcessing ? 'COMPRESSING...' : 'COMPRESS_PDF'}
            </button>
          )}
        </div>
      </div>

      {files.length === 0 ? (
        <div className="bg-[#1c1b1b] border border-[#2E2E2E] p-8 text-center rounded">
          <span className="material-symbols-outlined text-3xl text-[#555555] mb-2">
            description
          </span>
          <p className="font-mono text-xs text-[#8e9192]">NO_DOCUMENTS_IN_QUEUE</p>
          <p className="text-[11px] text-[#555555] mt-1">
            Drag & drop PDF, EPUB, MOBI, or DOCX files into the dropzone above.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {files.map((file) => {
            const savingsPct =
              file.compressedSize && file.originalSize
                ? Math.round(((file.originalSize - file.compressedSize) / file.originalSize) * 100)
                : 0;

            return (
              <div
                key={file.id}
                className="bg-[#1c1b1b] border border-[#2E2E2E] hover:border-[#e3c374]/50 p-4 rounded flex items-center gap-4 transition-all"
              >
                <div className="w-10 h-12 bg-[#1F1F1F] border border-[#2E2E2E] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[#8e9192]">
                    {file.format === 'EPUB' || file.format === 'MOBI' ? 'book' : 'description'}
                  </span>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold text-[#e5e2e1] truncate">{file.name}</div>
                  <div className="flex gap-3 text-[10px] font-mono text-[#8e9192] mt-1">
                    <span>ORIGINAL: {formatBytes(file.originalSize)}</span>
                    {file.compressedSize ? (
                      <span className="text-[#e5e2e1] font-bold">
                        COMPRESSED: {formatBytes(file.compressedSize)}
                      </span>
                    ) : (
                      <span className="text-[#e3c374]">QUEUED_FOR_PIPELINE</span>
                    )}
                  </div>

                  {(file.status === 'converting' || file.status === 'compressing') && (
                    <div className="w-full bg-[#0e0e0e] h-1.5 rounded-full mt-2 overflow-hidden border border-[#2E2E2E]">
                      <div
                        className="bg-[#e3c374] h-full transition-all duration-300"
                        style={{ width: `${file.progress}%` }}
                      />
                    </div>
                  )}
                </div>

                {file.compressedSize && (
                  <div className="bg-[#0F2318] text-[#34d399] font-mono text-xs px-2.5 py-1 rounded border border-[#34d399]/20 font-bold shrink-0">
                    -{savingsPct}%
                  </div>
                )}

                <div className="flex items-center gap-2 shrink-0">
                  {file.status === 'completed' && (
                    <button
                      type="button"
                      onClick={() => onSelectCompare(file)}
                      title="Inspect Visually"
                      className="p-1.5 text-[#8e9192] hover:text-[#e5e2e1] hover:bg-[#2E2E2E] rounded transition-all cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-lg">visibility</span>
                    </button>
                  )}

                  {file.status === 'completed' && (
                    <a
                      href={file.compressedUrl || '#'}
                      download={`compressed_${file.name}`}
                      title="Save Output"
                      className="p-1.5 text-[#8e9192] hover:text-[#e3c374] hover:bg-[#2E2E2E] rounded transition-all cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-lg">folder_open</span>
                    </a>
                  )}

                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => onRemoveFile(file.id)}
                    title="Remove"
                    className="p-1.5 text-[#8e9192] hover:text-[#ffb4ab] hover:bg-[#2E2E2E] rounded transition-all cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-lg">close</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};