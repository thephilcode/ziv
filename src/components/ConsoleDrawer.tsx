import React from 'react';

interface Props {
  logs: string[];
  isOpen: boolean;
  onToggle: () => void;
}

export const ConsoleDrawer: React.FC<Props> = ({ logs, isOpen, onToggle }) => {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(logs.join('\n'));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className={`fixed bottom-0 left-20 right-0 bg-[#0e0e0e] border-t border-[#2E2E2E] transition-all duration-300 z-30 ${
        isOpen ? 'h-52' : 'h-10'
      }`}
    >
      <div
        onClick={onToggle}
        className="flex items-center justify-between px-4 h-10 cursor-pointer select-none bg-[#141313] hover:bg-[#1c1b1b] border-b border-[#2E2E2E]"
      >
        <div className="flex items-center gap-2 font-mono text-xs text-[#e5e2e1]">
          <span className="material-symbols-outlined text-[#e3c374] text-base">terminal</span>
          <span className="font-bold">SYSTEM_LOGS // CONVERTER_CORE_V2.0</span>
        </div>

        <div className="flex items-center gap-4 font-mono text-[10px]">
          <span className="text-[#8e9192] uppercase">Buffer: 4096kb</span>

          {isOpen && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleCopy();
              }}
              className="px-2 py-0.5 bg-[#2E2E2E] hover:bg-[#353434] text-[#e5e2e1] rounded transition-all cursor-pointer"
            >
              {copied ? 'COPIED' : 'COPY_LOGS'}
            </button>
          )}

          <span className="material-symbols-outlined text-sm text-[#8e9192]">
            {isOpen ? 'expand_more' : 'expand_less'}
          </span>
        </div>
      </div>

      {isOpen && (
        <div className="p-4 h-[160px] overflow-y-auto custom-scrollbar font-mono text-[11px] space-y-1.5 text-[#c4c7c7]">
          {logs.length === 0 ? (
            <p className="text-[#555555] italic">&gt; Waiting for converter pipeline logs...</p>
          ) : (
            logs.map((log, idx) => {
              let colorClass = 'text-[#c4c7c7]';
              if (log.startsWith('[GS]') || log.startsWith('[SYS]')) colorClass = 'text-[#e3c374]';
              if (log.startsWith('[QPDF]')) colorClass = 'text-[#38bdf8]';
              if (log.startsWith('[OCR]')) colorClass = 'text-[#a78bfa]';
              if (log.startsWith('[SUCCESS]') || log.startsWith('[OK]')) colorClass = 'text-[#34d399] font-bold';
              if (log.startsWith('$')) colorClass = 'text-[#8e9192]';

              return (
                <div key={idx} className={`${colorClass} whitespace-pre-wrap`}>
                  {log}
                </div>
              );
            })
          )}
          <p className="text-[#8e9192] animate-pulse">&gt; _</p>
        </div>
      )}
    </div>
  );
};
