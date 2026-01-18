// ============================================================================
// Landing View - Variable Match feature landing page
// ============================================================================

import React from 'react';
import * as Select from '@radix-ui/react-select';
import * as Slider from '@radix-ui/react-slider';
import { ChevronLeftIcon, ChevronDownIcon } from '@radix-ui/react-icons';
import { ScanScope } from '../../../shared/types';

interface LandingViewProps {
  scope: ScanScope;
  threshold: number;
  hasSelection: boolean;
  selectionCount: number;
  error: string | null;
  onScopeChange: (scope: ScanScope) => void;
  onThresholdChange: (threshold: number) => void;
  onStartScan: () => void;
  onBack: () => void;
}

export function LandingView({
  scope,
  threshold,
  hasSelection,
  selectionCount,
  error,
  onScopeChange,
  onThresholdChange,
  onStartScan,
  onBack,
}: LandingViewProps) {
  const canScan = scope !== 'selection' || hasSelection;

  return (
    <div className="landing-view">
      {/* Header */}
      <div className="header">
        <div className="header-left">
          <button className="back-button" onClick={onBack} aria-label="Go back">
            <ChevronLeftIcon />
          </button>
          <span className="header-title">
            <span className="header-title-icon">🧩</span>
            Variable Match
          </span>
        </div>
      </div>

      {/* Description */}
      <div className="landing-content">
        <div className="landing-feature">
          <span className="feature-description">
            Replace hard-coded colors with Figma variables. Scan your selection, page, or file to find colors and match them to existing variables or create new ones.
          </span>
        </div>
      </div>

      {/* Controls */}
      <div className="landing-controls">
        {/* Scope Selector */}
        <div className="control-group">
          <label className="control-label">Scan scope</label>
          <Select.Root value={scope} onValueChange={(v) => onScopeChange(v as ScanScope)}>
            <Select.Trigger className="select-trigger" aria-label="Scan scope">
              <Select.Value />
              <Select.Icon>
                <ChevronDownIcon />
              </Select.Icon>
            </Select.Trigger>
            <Select.Portal>
              <Select.Content className="select-content" position="popper" sideOffset={4}>
                <Select.Viewport>
                  <Select.Item value="selection" className="select-item">
                    <Select.ItemText>
                      Selection {hasSelection && `(${selectionCount} layer${selectionCount !== 1 ? 's' : ''})`}
                    </Select.ItemText>
                  </Select.Item>
                  <Select.Item value="page" className="select-item">
                    <Select.ItemText>Current page</Select.ItemText>
                  </Select.Item>
                  <Select.Item value="file" className="select-item">
                    <Select.ItemText>Entire file</Select.ItemText>
                  </Select.Item>
                </Select.Viewport>
              </Select.Content>
            </Select.Portal>
          </Select.Root>
          {scope === 'selection' && !hasSelection && (
            <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--slate-500)', marginTop: 'var(--spacing-1)' }}>
              Select some layers to scan
            </span>
          )}
        </div>

        {/* Threshold Slider */}
        <div className="control-group">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <label className="control-label">Match threshold</label>
            <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--slate-700)' }}>
              {threshold}%
            </span>
          </div>
          <Slider.Root
            className="slider-root"
            value={[threshold]}
            onValueChange={(v) => onThresholdChange(v[0])}
            min={50}
            max={100}
            step={5}
          >
            <Slider.Track className="slider-track">
              <Slider.Range className="slider-range" />
            </Slider.Track>
            <Slider.Thumb className="slider-thumb" aria-label="Match threshold" />
          </Slider.Root>
          <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--slate-500)', marginTop: 'var(--spacing-1)' }}>
            Colors outside components need ≥{threshold}% match to appear
          </span>
        </div>

        {/* Error Message */}
        {error && (
          <div
            style={{
              padding: 'var(--spacing-3)',
              background: '#FEF2F2',
              border: '1px solid #FCA5A5',
              borderRadius: 'var(--radius-sm)',
              color: '#991B1B',
              fontSize: 'var(--font-size-xs)',
            }}
          >
            {error}
          </div>
        )}

        {/* Start Button */}
        <button
          className="btn btn-primary btn-lg"
          onClick={onStartScan}
          disabled={!canScan}
          style={{ width: '100%', marginTop: 'var(--spacing-2)' }}
        >
          Run scan
        </button>
      </div>
    </div>
  );
}
