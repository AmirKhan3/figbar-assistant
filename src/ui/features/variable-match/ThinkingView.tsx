// ============================================================================
// Thinking View - Loading/scanning state
// ============================================================================

import React from 'react';
import * as Progress from '@radix-ui/react-progress';
import { ChevronLeftIcon } from '@radix-ui/react-icons';

interface ScanProgress {
  current: number;
  total: number;
  phase: string;
}

interface ThinkingViewProps {
  progress: ScanProgress | null;
  onBack: () => void;
}

export function ThinkingView({ progress, onBack }: ThinkingViewProps) {
  const percentage = progress ? Math.round((progress.current / progress.total) * 100) : 0;

  return (
    <div className="thinking-view">
      {/* Header */}
      <div className="header">
        <div className="header-left">
          <button className="back-button" onClick={onBack} aria-label="Cancel scan">
            <ChevronLeftIcon />
          </button>
          <span className="header-title">
            <span className="header-title-icon">🧩</span>
            Variable Match
          </span>
        </div>
        <span
          style={{
            fontSize: 'var(--font-size-xs)',
            color: 'var(--gray-600)',
          }}
        >
          Thinking...
        </span>
      </div>

      {/* Progress Content */}
      <div className="thinking-content">
        <div className="thinking-spinner" />

        {progress && (
          <div className="thinking-progress">
            <Progress.Root
              className="progress-root"
              value={percentage}
            >
              <Progress.Indicator
                className="progress-indicator"
                style={{ transform: `translateX(-${100 - percentage}%)` }}
              />
            </Progress.Root>
            <p className="thinking-phase">{progress.phase}</p>
          </div>
        )}
      </div>
    </div>
  );
}
