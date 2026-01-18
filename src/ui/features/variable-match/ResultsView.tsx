// ============================================================================
// Results View - Table showing matched colors
// ============================================================================

import React, { useMemo, useState } from 'react';
import * as Checkbox from '@radix-ui/react-checkbox';
import * as ScrollArea from '@radix-ui/react-scroll-area';
import * as Tooltip from '@radix-ui/react-tooltip';
import { CheckIcon, ChevronLeftIcon, ChevronDownIcon, ChevronUpIcon, PlusIcon } from '@radix-ui/react-icons';
import { MatchRow, IgnoredPaint, VariableCandidate } from '../../../shared/types';

interface ResultsViewProps {
  matches: MatchRow[];
  ignored: IgnoredPaint[];
  variables: VariableCandidate[];
  onBack: () => void;
  onRowSelect: (rowId: string, selected: boolean) => void;
  onSelectAll: (selected: boolean) => void;
  onNameChange: (rowId: string, name: string) => void;
  onSendToFigma: () => void;
  onRescan: () => void;
  onExportJson: () => void;
  isApplying: boolean;
  applyProgress: { current: number; total: number };
}

export function ResultsView({
  matches,
  ignored,
  variables,
  onBack,
  onRowSelect,
  onSelectAll,
  onNameChange,
  onSendToFigma,
  onRescan,
  onExportJson,
  isApplying,
  applyProgress,
}: ResultsViewProps) {
  const [showIgnored, setShowIgnored] = useState(false);

  const selectedCount = useMemo(
    () => matches.filter((m) => m.selected).length,
    [matches]
  );

  const allSelected = selectedCount === matches.length && matches.length > 0;
  const someSelected = selectedCount > 0 && selectedCount < matches.length;

  const handleSelectAllChange = (checked: boolean | 'indeterminate') => {
    onSelectAll(checked === true);
  };

  if (matches.length === 0) {
    return (
      <div className="results-view">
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

        {/* Empty State */}
        <div className="empty-state">
          <span className="empty-state-icon">🎨</span>
          <h2 className="empty-state-title">No colors found</h2>
          <p className="empty-state-description">
            No solid colors were found in the scanned layers that match the threshold criteria.
          </p>
          <button className="btn btn-secondary" onClick={onRescan}>
            Scan again
          </button>
        </div>

        {/* Ignored Section */}
        {ignored.length > 0 && (
          <div className="ignored-section">
            <button
              className="ignored-header"
              onClick={() => setShowIgnored(!showIgnored)}
              style={{ width: '100%', border: 'none', background: 'transparent', cursor: 'pointer' }}
            >
              <span className="ignored-title">Ignored paints</span>
              <span className="ignored-count">
                {ignored.length} {showIgnored ? <ChevronUpIcon /> : <ChevronDownIcon />}
              </span>
            </button>
            {showIgnored && (
              <div className="ignored-list">
                {ignored.slice(0, 10).map((item, idx) => (
                  <span key={idx} className="ignored-item">
                    {item.nodeName} - {item.paintType.toLowerCase().replace('_', ' ')}
                  </span>
                ))}
                {ignored.length > 10 && (
                  <span className="ignored-item">...and {ignored.length - 10} more</span>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <Tooltip.Provider>
      <div className="results-view">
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
          <button
            className="btn btn-primary"
            onClick={onSendToFigma}
            disabled={selectedCount === 0 || isApplying}
          >
            {isApplying
              ? `Applying (${applyProgress.current}/${applyProgress.total})...`
              : 'Send to Figma'}
          </button>
        </div>

        {/* Table */}
        <ScrollArea.Root className="scroll-area-root" style={{ flex: 1 }}>
          <ScrollArea.Viewport className="scroll-area-viewport">
            <table className="results-table">
              <thead>
                <tr>
                  <th style={{ width: '40px' }}>
                    <Checkbox.Root
                      className="checkbox-root"
                      checked={allSelected ? true : someSelected ? 'indeterminate' : false}
                      onCheckedChange={handleSelectAllChange}
                    >
                      <Checkbox.Indicator className="checkbox-indicator">
                        <CheckIcon />
                      </Checkbox.Indicator>
                    </Checkbox.Root>
                  </th>
                  <th>Color</th>
                  <th>Suggested</th>
                  <th>Name</th>
                </tr>
              </thead>
              <tbody>
                {matches.map((match) => (
                  <ResultsTableRow
                    key={match.id}
                    match={match}
                    onSelect={(selected) => onRowSelect(match.id, selected)}
                    onNameChange={(name) => onNameChange(match.id, name)}
                  />
                ))}
              </tbody>
            </table>
          </ScrollArea.Viewport>
          <ScrollArea.Scrollbar className="scroll-area-scrollbar" orientation="vertical">
            <ScrollArea.Thumb className="scroll-area-thumb" />
          </ScrollArea.Scrollbar>
        </ScrollArea.Root>

        {/* Ignored Section */}
        {ignored.length > 0 && (
          <div className="ignored-section">
            <button
              className="ignored-header"
              onClick={() => setShowIgnored(!showIgnored)}
              style={{
                width: '100%',
                border: 'none',
                background: 'transparent',
                cursor: 'pointer',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span className="ignored-title">Ignored paints (gradients, images)</span>
              <span className="ignored-count" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                {ignored.length} {showIgnored ? <ChevronUpIcon /> : <ChevronDownIcon />}
              </span>
            </button>
            {showIgnored && (
              <div className="ignored-list">
                {ignored.slice(0, 10).map((item, idx) => (
                  <span key={idx} className="ignored-item">
                    {item.nodeName} - {item.paintType.toLowerCase().replace(/_/g, ' ')}
                  </span>
                ))}
                {ignored.length > 10 && (
                  <span className="ignored-item">...and {ignored.length - 10} more</span>
                )}
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="results-footer">
          <div className="footer-left">
            <span className="selection-count">
              {selectedCount} of {matches.length} selected
            </span>
          </div>
          <div className="footer-right">
            <button className="btn btn-ghost" onClick={onExportJson}>
              Export JSON
            </button>
            <button className="btn btn-secondary" onClick={onRescan}>
              Rescan
            </button>
          </div>
        </div>
      </div>
    </Tooltip.Provider>
  );
}

// ============================================================================
// Table Row Component
// ============================================================================

interface ResultsTableRowProps {
  match: MatchRow;
  onSelect: (selected: boolean) => void;
  onNameChange: (name: string) => void;
}

function ResultsTableRow({ match, onSelect, onNameChange }: ResultsTableRowProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(match.suggestedName);

  const handleBlur = () => {
    setIsEditing(false);
    if (editValue !== match.suggestedName) {
      onNameChange(editValue);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleBlur();
    } else if (e.key === 'Escape') {
      setEditValue(match.suggestedName);
      setIsEditing(false);
    }
  };

  const isHighMatch = match.matchPercentage >= 75;
  const hasVariable = match.suggestedVariable !== null;

  return (
    <tr>
      {/* Checkbox */}
      <td>
        <Checkbox.Root
          className="checkbox-root"
          checked={match.selected}
          onCheckedChange={(checked) => onSelect(checked === true)}
        >
          <Checkbox.Indicator className="checkbox-indicator">
            <CheckIcon />
          </Checkbox.Indicator>
        </Checkbox.Root>
      </td>

      {/* Color */}
      <td>
        <div className="color-cell">
          <Tooltip.Root>
            <Tooltip.Trigger asChild>
              <div
                className="color-swatch"
                style={{ backgroundColor: match.color.hex }}
              />
            </Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Content className="tooltip-content" sideOffset={5}>
                {match.color.hex}
                {match.color.alpha < 1 && ` (${Math.round(match.color.alpha * 100)}% opacity)`}
                <Tooltip.Arrow className="tooltip-arrow" />
              </Tooltip.Content>
            </Tooltip.Portal>
          </Tooltip.Root>
          <div className="color-info">
            <span className="color-hash">#</span>
            <span className="color-hex">{match.color.hex.replace('#', '')}</span>
            <Tooltip.Root>
              <Tooltip.Trigger asChild>
                <span className="layer-name" style={{
                  maxWidth: '100px',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  cursor: 'default',
                }}>
                  {match.color.styleName || match.color.node.name}
                </span>
              </Tooltip.Trigger>
              <Tooltip.Portal>
                <Tooltip.Content className="tooltip-content" sideOffset={5}>
                  {match.color.styleName ? (
                    <>Style: {match.color.styleName}</>
                  ) : (
                    <>Layer: {match.color.node.name}</>
                  )}
                  {match.isInsideComponent && <><br />Inside component</>}
                  <Tooltip.Arrow className="tooltip-arrow" />
                </Tooltip.Content>
              </Tooltip.Portal>
            </Tooltip.Root>
          </div>
        </div>
      </td>

      {/* Suggested Variable */}
      <td>
        <div className="suggested-cell">
          {hasVariable ? (
            <>
              <div
                className="color-swatch"
                style={{ backgroundColor: match.suggestedVariable!.hex }}
              />
              <div className="suggested-info">
                <span className="color-hash">#</span>
                <span className="color-hex">
                  {match.suggestedVariable!.hex.replace('#', '')}
                </span>
                <span
                  className={`match-badge ${isHighMatch ? 'match-badge-success' : 'match-badge-neutral'}`}
                >
                  {match.matchPercentage}%
                </span>
              </div>
            </>
          ) : (
            <span style={{ color: 'var(--slate-500)', fontStyle: 'italic' }}>
              New variable
            </span>
          )}
        </div>
      </td>

      {/* Variable Name */}
      <td>
        {isEditing ? (
          <input
            type="text"
            className="name-input"
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            autoFocus
            style={{
              borderBottom: '1px solid var(--pink-700)',
            }}
          />
        ) : (
          <Tooltip.Root>
            <Tooltip.Trigger asChild>
              <button
                className="name-input"
                onClick={() => setIsEditing(true)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  cursor: 'text',
                  textAlign: 'left',
                  maxWidth: '120px',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {hasVariable ? match.suggestedVariable!.name : match.suggestedName}
              </button>
            </Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Content className="tooltip-content" sideOffset={5}>
                Click to edit name
                <Tooltip.Arrow className="tooltip-arrow" />
              </Tooltip.Content>
            </Tooltip.Portal>
          </Tooltip.Root>
        )}
      </td>
    </tr>
  );
}
