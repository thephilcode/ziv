import React from 'react';
import { PipelineStep } from '../types';

interface Props {
  steps: PipelineStep[];
  activeStepIndex: number;
  isProcessing: boolean;
}

export const PipelineVisualizer: React.FC<Props> = ({ steps, activeStepIndex, isProcessing }) => {
  return (
    <section className="space-y-3">
      <h3 className="font-mono text-xs text-[#e3c374] flex items-center gap-2 font-bold tracking-wider">
        <span className="w-2 h-2 bg-[#e3c374] rounded-full animate-pulse"></span>
        EXECUTION_PIPELINE_STATUS
      </h3>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {steps.map((step, idx) => {
          const isActive = isProcessing && idx === activeStepIndex;
          const isDone = isProcessing ? idx < activeStepIndex : step.status === 'done';

          return (
            <div
              key={step.id}
              className={`bg-[#1F1F1F] border p-3 relative group rounded transition-all ${
                isActive
                  ? 'border-[#e3c374] shadow-lg shadow-[#e3c374]/10 bg-[#25231c]'
                  : isDone
                  ? 'border-[#e3c374]/40 bg-[#141313]'
                  : 'border-[#2E2E2E]'
              }`}
            >
              <div className="text-[10px] font-mono text-[#8e9192] mb-1">
                STEP_0{idx + 1}
              </div>
              <div className="font-mono text-xs font-bold text-[#e5e2e1] truncate">
                {step.name}
              </div>

              <div className="h-1 w-full bg-[#2E2E2E] mt-2 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    isActive
                      ? 'bg-[#e3c374] w-3/4 animate-pulse'
                      : isDone
                      ? 'bg-[#e3c374] w-full'
                      : 'bg-transparent w-0'
                  }`}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
