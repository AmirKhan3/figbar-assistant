// ============================================================================
// Figbar Assistant - Main App Component (Radix UI)
// ============================================================================

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import * as Checkbox from '@radix-ui/react-checkbox';
import * as ScrollArea from '@radix-ui/react-scroll-area';
import * as Switch from '@radix-ui/react-switch';
import * as Slider from '@radix-ui/react-slider';
import * as Tabs from '@radix-ui/react-tabs';
import {
  ScanScope,
  ScanResults,
  MatchRow,
  UserPreferences,
  DEFAULT_PREFERENCES,
  MessageToUI,
  FeatureId,
} from '../shared/types';

// ============================================================================
// Icons (inline SVG)
// ============================================================================
const ChevronLeftIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
    <path d="M10 12L6 8L10 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const ChevronDownIcon = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
    <path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const ChevronRightIcon = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
    <path d="M4.5 3L7.5 6L4.5 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const CheckIcon = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
    <path d="M2.5 6L5 8.5L9.5 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const MinusIcon = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
    <path d="M2.5 6H9.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
  </svg>
);

// Puzzle/Settings icon for Variable Match (matching Pic 1)
const PuzzleIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
    <path d="M5.5 2.5V4H3.5C2.95 4 2.5 4.45 2.5 5V7H4C4.55 4 5 7.45 5 8C5 8.55 4.55 9 4 9H2.5V11C2.5 11.55 2.95 12 3.5 12H5.5V10.5C5.5 9.95 5.95 9.5 6.5 9.5C7.05 9.5 7.5 9.95 7.5 10.5V12H9.5C10.05 12 10.5 11.55 10.5 11V9H12C12.55 9 13 8.55 13 8C13 7.45 12.55 7 12 7H10.5V5C10.5 4.45 10.05 4 9.5 4H7.5V2.5C7.5 1.95 7.05 1.5 6.5 1.5C5.95 1.5 5.5 1.95 5.5 2.5Z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const InfoIcon = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
    <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1"/>
    <path d="M7 6V10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    <circle cx="7" cy="4" r="0.75" fill="currentColor"/>
  </svg>
);

const SortIcon = ({ active, direction }: { active: boolean; direction: 'asc' | 'desc' }) => (
  <svg width="10" height="10" viewBox="0 0 10 10" fill={active ? 'currentColor' : '#94a3b8'}>
    {direction === 'asc' ? (
      <path d="M5 2L8 6H2L5 2Z"/>
    ) : (
      <path d="M5 8L2 4H8L5 8Z"/>
    )}
  </svg>
);

const CloseIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
    <path d="M4 4L12 12M12 4L4 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
  </svg>
);

// ============================================================================
// Types
// ============================================================================
type AppView = 'home' | 'feature' | 'thinking' | 'results';
type SortColumn = 'colors' | 'variables';
type SortDir = 'asc' | 'desc';

interface ScanProgress {
  current: number;
  total: number;
  phase: string;
}

interface ColorGroup {
  hex: string;
  displayHex: string;
  matches: MatchRow[];
  expanded: boolean;
  bestMatch: number;
  suggestedVariable: MatchRow['suggestedVariable'];
}

// ============================================================================
// Main App
// ============================================================================
export function App() {
  const [view, setView] = useState<AppView>('home'); // Start on landing screen
  const [, setActiveFeature] = useState<FeatureId | null>(null);
  const [, setPreferences] = useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [scope, setScope] = useState<ScanScope>('page');
  const [threshold, setThreshold] = useState(75);
  const [includeTransparent, setIncludeTransparent] = useState(false);
  const [progress, setProgress] = useState<ScanProgress | null>(null);
  const [results, setResults] = useState<ScanResults | null>(null);
  const [matches, setMatches] = useState<MatchRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [hasSelection, setHasSelection] = useState(false);
  const [selectionCount, setSelectionCount] = useState(0);
  const [isApplying, setIsApplying] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());

  // Sorting state
  const [sortColumn, setSortColumn] = useState<SortColumn>('variables');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  const postMessage = useCallback((message: unknown) => {
    parent.postMessage({ pluginMessage: message }, '*');
  }, []);

  useEffect(() => {
    postMessage({ type: 'GET_PREFERENCES' });
  }, [postMessage]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const msg = event.data.pluginMessage as MessageToUI;
      if (!msg) return;

      switch (msg.type) {
        case 'PREFERENCES_LOADED':
          setPreferences(msg.preferences);
          setScope(msg.preferences.defaultScope);
          setThreshold(msg.preferences.matchThreshold);
          break;
        case 'SELECTION_CHANGED':
          setHasSelection(msg.hasSelection);
          setSelectionCount(msg.count);
          break;
        case 'SCAN_PROGRESS':
          setProgress({ current: msg.current, total: msg.total, phase: msg.phase });
          break;
        case 'SCAN_COMPLETE':
          setResults(msg.results);
          setMatches(msg.results.matches);
          setProgress(null);
          setView('results');
          // Groups collapsed by default
          setExpandedGroups(new Set());
          break;
        case 'SCAN_ERROR':
          setError(msg.error);
          setProgress(null);
          setView('feature');
          break;
        case 'APPLY_COMPLETE':
          setIsApplying(false);
          break;
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  // Group matches by color hex
  const groupedMatches = useMemo(() => {
    const groups = new Map<string, MatchRow[]>();

    for (const match of matches) {
      const hex = match.color.hex;
      if (!groups.has(hex)) {
        groups.set(hex, []);
      }
      groups.get(hex)!.push(match);
    }

    const sortedGroups: ColorGroup[] = [];
    for (const [hex, groupMatches] of groups) {
      const bestMatch = Math.max(...groupMatches.map(m => m.matchPercentage));
      const bestMatchRow = groupMatches.find(m => m.matchPercentage === bestMatch);

      sortedGroups.push({
        hex,
        displayHex: hex.replace('#', ''),
        matches: groupMatches,
        expanded: expandedGroups.has(hex),
        bestMatch,
        suggestedVariable: bestMatchRow?.suggestedVariable || null,
      });
    }

    // Sort groups based on current sort column
    sortedGroups.sort((a, b) => {
      if (sortColumn === 'colors') {
        const countDiff = a.matches.length - b.matches.length;
        if (countDiff !== 0) {
          return sortDir === 'desc' ? -countDiff : countDiff;
        }
        return sortDir === 'desc' ? b.hex.localeCompare(a.hex) : a.hex.localeCompare(b.hex);
      } else {
        return sortDir === 'desc' ? b.bestMatch - a.bestMatch : a.bestMatch - b.bestMatch;
      }
    });

    return sortedGroups;
  }, [matches, sortColumn, sortDir, expandedGroups]);

  const handleSort = (column: SortColumn) => {
    if (sortColumn === column) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(column);
      setSortDir('desc');
    }
  };

  const handleStartScan = () => {
    setError(null);
    setView('thinking');
    postMessage({ type: 'START_SCAN', scope, threshold, includeTransparent });
    // Save preferences
    postMessage({
      type: 'SAVE_PREFERENCES',
      preferences: { matchThreshold: threshold, defaultScope: scope, defaultCollectionName: 'Colors' }
    });
  };

  const handleBack = () => {
    if (view === 'results') setView('feature');
    else if (view === 'feature' || view === 'thinking') {
      setView('home');
    }
  };

  const handleClose = () => {
    postMessage({ type: 'CLOSE_PLUGIN' });
  };

  const handleFeatureClick = (feature: FeatureId) => {
    setActiveFeature(feature);
    setView('feature');
  };

  const handleRowSelect = (rowId: string, selected: boolean) => {
    setMatches(prev => prev.map(m => m.id === rowId ? { ...m, selected } : m));
  };

  const handleGroupSelect = (hex: string, selected: boolean) => {
    setMatches(prev => prev.map(m => m.color.hex === hex ? { ...m, selected } : m));
  };

  const handleSelectAll = (selected: boolean) => {
    setMatches(prev => prev.map(m => ({ ...m, selected })));
  };

  const handleToggleGroup = (hex: string) => {
    setExpandedGroups(prev => {
      const next = new Set(prev);
      if (next.has(hex)) {
        next.delete(hex);
      } else {
        next.add(hex);
      }
      return next;
    });
  };

  const handleSelectNodesInGroup = (hex: string) => {
    const nodeIds = matches
      .filter(m => m.color.hex === hex)
      .map(m => m.color.node.id);
    postMessage({ type: 'SELECT_NODES', nodeIds });
  };

  const handleSelectNode = (nodeId: string) => {
    postMessage({ type: 'SELECT_NODES', nodeIds: [nodeId] });
  };

  const handleInsertVariables = () => {
    setIsApplying(true);
    postMessage({ type: 'APPLY_MATCHES', matches });
  };

  const selectedCount = useMemo(() => matches.filter(m => m.selected).length, [matches]);
  const totalCount = matches.length;

  // ========================================
  // THINKING VIEW (Progress Bar Only)
  // ========================================
  if (view === 'thinking') {
    const progressPercent = progress ? Math.round((progress.current / progress.total) * 100) : 0;

    return (
      <div style={styles.container}>
        <div style={styles.setupHeader}>
          <button style={styles.backBtn} onClick={handleBack}><ChevronLeftIcon /></button>
          <PuzzleIcon />
          <span style={styles.setupHeaderTitle}>Variable Match</span>
        </div>
        <div style={styles.thinkingContent}>
          <div style={styles.progressWrapper}>
            <div style={styles.progressBar}>
              <div style={{ ...styles.progressFill, width: `${progressPercent}%` }} />
            </div>
            {progress && (
              <span style={styles.progressText}>{progress.phase}</span>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ========================================
  // RESULTS VIEW (Pic 1 - No duplicate dark bar)
  // ========================================
  if (view === 'results' && results) {
    const allSelected = selectedCount === totalCount && totalCount > 0;
    const someSelected = selectedCount > 0 && selectedCount < totalCount;

    return (
      <div style={styles.container}>
        {/* Single header row - white background, same height as body rows */}
        <div style={styles.resultsHeader}>
          <div style={styles.resultsHeaderLeft}>
            <button style={styles.backBtnResults} onClick={handleBack}>
              <ChevronLeftIcon />
            </button>
            <PuzzleIcon />
            <span style={styles.resultsHeaderTitle}>Variable Match</span>
          </div>
          <div style={styles.resultsHeaderRight}>
            <span style={styles.selectionCountText}>{selectedCount} of {totalCount}</span>
            <button
              style={styles.secondaryBtn}
              onClick={handleStartScan}
              onMouseEnter={(e) => e.currentTarget.style.background = '#f1f5f9'}
              onMouseLeave={(e) => e.currentTarget.style.background = '#fff'}
            >
              Rescan
            </button>
            <button
              style={{
                ...styles.primaryBtn,
                opacity: selectedCount === 0 || isApplying ? 0.5 : 1,
                cursor: selectedCount === 0 || isApplying ? 'not-allowed' : 'pointer',
              }}
              onClick={handleInsertVariables}
              disabled={selectedCount === 0 || isApplying}
              onMouseEnter={(e) => {
                if (selectedCount > 0 && !isApplying) {
                  e.currentTarget.style.background = '#9d174d';
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = '#be185d';
              }}
            >
              {isApplying ? 'Inserting...' : 'Insert variables'}
            </button>
          </div>
        </div>

        {/* Table with white header */}
        {matches.length === 0 ? (
          <div style={styles.emptyState}>
            <span style={{ fontSize: '32px' }}>🎨</span>
            <h3 style={{ margin: 0, fontWeight: 600, fontSize: '12px' }}>No colors found</h3>
            <p style={{ margin: 0, color: '#64748b', fontSize: '12px' }}>No solid colors matched the threshold.</p>
          </div>
        ) : (
          <ScrollArea.Root style={styles.scrollRoot}>
            <ScrollArea.Viewport style={styles.scrollViewport}>
              <table style={styles.table}>
                <thead>
                  <tr style={styles.tableHeaderRow}>
                    <th style={styles.thCheckbox}>
                      <Checkbox.Root
                        style={styles.checkbox}
                        checked={allSelected ? true : someSelected ? 'indeterminate' : false}
                        onCheckedChange={(checked) => handleSelectAll(checked === true)}
                      >
                        <Checkbox.Indicator style={styles.checkboxIndicator}>
                          {someSelected ? <MinusIcon /> : <CheckIcon />}
                        </Checkbox.Indicator>
                      </Checkbox.Root>
                    </th>
                    <th style={styles.thColors} onClick={() => handleSort('colors')}>
                      <div style={styles.thContent}>
                        <span>Colors</span>
                        <SortIcon active={sortColumn === 'colors'} direction={sortColumn === 'colors' ? sortDir : 'desc'} />
                      </div>
                    </th>
                    <th style={styles.thVariables} onClick={() => handleSort('variables')}>
                      <div style={styles.thContent}>
                        <span>Variables</span>
                        <SortIcon active={sortColumn === 'variables'} direction={sortColumn === 'variables' ? sortDir : 'desc'} />
                      </div>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {groupedMatches.map((group) => {
                    const groupAllSelected = group.matches.every(m => m.selected);
                    const groupSomeSelected = group.matches.some(m => m.selected) && !groupAllSelected;

                    return (
                      <React.Fragment key={group.hex}>
                        <GroupRow
                          group={group}
                          groupAllSelected={groupAllSelected}
                          groupSomeSelected={groupSomeSelected}
                          onToggle={() => handleToggleGroup(group.hex)}
                          onSelect={(selected) => handleGroupSelect(group.hex, selected)}
                          onClickRow={() => handleSelectNodesInGroup(group.hex)}
                        />
                        {group.expanded && group.matches.map((match) => (
                          <ChildRow
                            key={match.id}
                            match={match}
                            onSelect={(selected) => handleRowSelect(match.id, selected)}
                            onClickRow={() => handleSelectNode(match.color.node.id)}
                          />
                        ))}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </ScrollArea.Viewport>
            <ScrollArea.Scrollbar style={styles.scrollbar} orientation="vertical">
              <ScrollArea.Thumb style={styles.scrollThumb} />
            </ScrollArea.Scrollbar>
          </ScrollArea.Root>
        )}
      </div>
    );
  }

  // ========================================
  // LANDING SCREEN (Home)
  // ========================================
  if (view === 'home') {
    return (
      <div style={styles.container}>
        {/* Header: "Figbar Assistant" + close button */}
        <div style={styles.landingHeader}>
          <span style={styles.landingTitle}>Figbar Assistant</span>
          <button
            style={styles.closeBtn}
            onClick={handleClose}
            onMouseEnter={(e) => e.currentTarget.style.background = '#f1f5f9'}
            onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
          >
            <CloseIcon />
          </button>
        </div>

        {/* Feature row */}
        <div
          style={styles.featureRow}
          onClick={() => handleFeatureClick('variable-match')}
          onMouseEnter={(e) => e.currentTarget.style.background = '#f8fafc'}
          onMouseLeave={(e) => e.currentTarget.style.background = '#fff'}
        >
          <span style={styles.featureEmoji}>🧩</span>
          <div style={styles.featureText}>
            <span style={styles.featureName}>Variable Match</span>
            <span style={styles.featureSubtitle}>Replace colors with known variables</span>
          </div>
          <ChevronRightIcon />
        </div>
      </div>
    );
  }

  // ========================================
  // SETUP SCREEN (Pic 2 - Radix native)
  // ========================================
  return (
    <div style={styles.container}>
      {/* Header: back + puzzle + "Variable Match" */}
      <div style={styles.setupHeader}>
        <button style={styles.backBtn} onClick={handleBack}><ChevronLeftIcon /></button>
        <PuzzleIcon />
        <span style={styles.setupHeaderTitle}>Variable Match</span>
      </div>

      <div style={styles.setupContent}>
        {/* Scope + Include transparent colors row */}
        <div style={styles.setupRow}>
          {/* Scope tabs */}
          <div style={styles.scopeSection}>
            <label style={styles.setupLabel}>Scope</label>
            <Tabs.Root
              value={scope}
              onValueChange={(v) => setScope(v as ScanScope)}
              style={styles.tabsRoot}
            >
              <Tabs.List style={styles.tabsList}>
                <Tabs.Trigger
                  value="selection"
                  style={{
                    ...styles.tabTrigger,
                    ...(scope === 'selection' ? styles.tabTriggerActive : {}),
                  }}
                >
                  Selection
                </Tabs.Trigger>
                <Tabs.Trigger
                  value="page"
                  style={{
                    ...styles.tabTrigger,
                    ...(scope === 'page' ? styles.tabTriggerActive : {}),
                  }}
                >
                  Current Page
                </Tabs.Trigger>
                <Tabs.Trigger
                  value="file"
                  style={{
                    ...styles.tabTrigger,
                    ...(scope === 'file' ? styles.tabTriggerActive : {}),
                  }}
                >
                  Entire File
                </Tabs.Trigger>
              </Tabs.List>
            </Tabs.Root>
          </div>

          {/* Include transparent colors */}
          <div style={styles.transparentSection}>
            <label style={styles.setupLabel}>Include transparent colors</label>
            <Switch.Root
              style={{
                ...styles.switchRoot,
                backgroundColor: includeTransparent ? '#1e293b' : '#e2e8f0',
              }}
              checked={includeTransparent}
              onCheckedChange={setIncludeTransparent}
            >
              <Switch.Thumb
                style={{
                  ...styles.switchThumb,
                  transform: includeTransparent ? 'translateX(18px)' : 'translateX(2px)',
                }}
              />
            </Switch.Root>
          </div>
        </div>

        {/* Transparent colors callout */}
        {includeTransparent && (
          <div style={styles.callout}>
            <InfoIcon />
            <span style={styles.calloutText}>Transparent colors will be rendered using solid colors</span>
          </div>
        )}

        {/* Divider */}
        <div style={styles.divider} />

        {/* Replacement Threshold */}
        <div style={styles.thresholdSection}>
          <div style={styles.thresholdHeader}>
            <label style={styles.setupLabel}>Replacement Threshold</label>
            <span style={styles.thresholdValue}>{threshold}%</span>
          </div>
          <Slider.Root
            style={styles.sliderRoot}
            value={[threshold]}
            onValueChange={(value) => setThreshold(value[0])}
            min={50}
            max={100}
            step={5}
          >
            <Slider.Track style={styles.sliderTrack}>
              <Slider.Range style={styles.sliderRange} />
            </Slider.Track>
            <Slider.Thumb style={styles.sliderThumb} />
          </Slider.Root>
        </div>

        {/* Error message */}
        {error && <div style={styles.error}>{error}</div>}

        {/* Run Match button */}
        <button
          style={{
            ...styles.runMatchBtn,
            opacity: scope === 'selection' && !hasSelection ? 0.5 : 1,
            cursor: scope === 'selection' && !hasSelection ? 'not-allowed' : 'pointer',
          }}
          onClick={handleStartScan}
          disabled={scope === 'selection' && !hasSelection}
          onMouseEnter={(e) => {
            if (!(scope === 'selection' && !hasSelection)) {
              e.currentTarget.style.background = '#9d174d';
            }
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = '#be185d';
          }}
        >
          Run Match
        </button>

        {scope === 'selection' && !hasSelection && (
          <span style={styles.hint}>Select some layers to scan</span>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// Group Row Component
// ============================================================================
interface GroupRowProps {
  group: ColorGroup;
  groupAllSelected: boolean;
  groupSomeSelected: boolean;
  onToggle: () => void;
  onSelect: (selected: boolean) => void;
  onClickRow: () => void;
}

function GroupRow({ group, groupAllSelected, groupSomeSelected, onToggle, onSelect, onClickRow }: GroupRowProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [expandHovered, setExpandHovered] = useState(false);

  return (
    <tr
      style={{
        ...styles.groupRow,
        backgroundColor: isHovered ? '#f8fafc' : '#fff',
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={onClickRow}
    >
      <td style={styles.tdCheckbox}>
        <Checkbox.Root
          style={styles.checkbox}
          checked={groupAllSelected ? true : groupSomeSelected ? 'indeterminate' : false}
          onCheckedChange={(checked) => onSelect(checked === true)}
          onClick={(e) => e.stopPropagation()}
        >
          <Checkbox.Indicator style={styles.checkboxIndicator}>
            {groupSomeSelected ? <MinusIcon /> : <CheckIcon />}
          </Checkbox.Indicator>
        </Checkbox.Root>
      </td>
      <td style={styles.tdColors}>
        <div style={styles.groupColorsCell}>
          <button
            style={{
              ...styles.expandBtn,
              backgroundColor: expandHovered ? '#e2e8f0' : 'transparent',
            }}
            onMouseEnter={() => setExpandHovered(true)}
            onMouseLeave={() => setExpandHovered(false)}
            onClick={(e) => {
              e.stopPropagation();
              onToggle();
            }}
          >
            {group.expanded ? <ChevronDownIcon /> : <ChevronRightIcon />}
          </button>
          <span style={styles.countText}>{group.matches.length} colors</span>
          <div style={styles.colorRight}>
            <span style={styles.hexText}>#{group.displayHex}</span>
            <div style={{ ...styles.colorSwatch, backgroundColor: group.hex }} />
          </div>
        </div>
      </td>
      <td style={styles.tdVariables}>
        <div style={styles.variablesCell}>
          <div style={styles.variableLeft}>
            {group.suggestedVariable && (
              <>
                <div style={{ ...styles.colorSwatch, backgroundColor: group.suggestedVariable.hex }} />
                <span style={styles.variableName}>{group.suggestedVariable.name}</span>
              </>
            )}
          </div>
          <span style={styles.matchBadge}>{group.bestMatch}%</span>
        </div>
      </td>
    </tr>
  );
}

// ============================================================================
// Child Row Component
// ============================================================================
interface ChildRowProps {
  match: MatchRow;
  onSelect: (selected: boolean) => void;
  onClickRow: () => void;
}

function ChildRow({ match, onSelect, onClickRow }: ChildRowProps) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <tr
      style={{
        ...styles.childRow,
        backgroundColor: isHovered ? '#f1f5f9' : '#f8fafc',
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={onClickRow}
    >
      <td style={styles.tdCheckboxChild}>
        <Checkbox.Root
          style={styles.checkbox}
          checked={match.selected}
          onCheckedChange={(checked) => onSelect(checked === true)}
          onClick={(e) => e.stopPropagation()}
        >
          <Checkbox.Indicator style={styles.checkboxIndicator}>
            <CheckIcon />
          </Checkbox.Indicator>
        </Checkbox.Root>
      </td>
      <td style={styles.tdColorsChild}>
        <span style={styles.layerName}>{match.color.node.name}</span>
      </td>
      <td style={styles.tdVariablesChild}>
        <div style={styles.variablesCell}>
          <div style={styles.variableLeft}>
            {match.suggestedVariable && (
              <>
                <div style={{ ...styles.colorSwatchSmall, backgroundColor: match.suggestedVariable.hex }} />
                <span style={styles.variableName}>{match.suggestedVariable.name}</span>
              </>
            )}
            {!match.suggestedVariable && (
              <span style={styles.newVariableName}>{match.suggestedName}</span>
            )}
          </div>
          <span style={styles.matchBadge}>{match.matchPercentage}%</span>
        </div>
      </td>
    </tr>
  );
}

// ============================================================================
// Styles
// ============================================================================
const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    height: '100vh',
    fontFamily: 'Inter, -apple-system, sans-serif',
    fontSize: '12px',
    lineHeight: '16px',
    color: '#1e293b',
    background: '#fff',
  },

  // Setup header (Pic 2)
  setupHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '12px 16px',
    borderBottom: '1px solid #e2e8f0',
    background: '#fff',
  },
  backBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '24px',
    height: '24px',
    border: 'none',
    background: 'transparent',
    cursor: 'pointer',
    color: '#64748b',
    padding: 0,
    borderRadius: '4px',
  },
  setupHeaderTitle: {
    fontSize: '13px',
    fontWeight: 600,
    color: '#1e293b',
  },

  // Setup content (Pic 2)
  setupContent: {
    display: 'flex',
    flexDirection: 'column',
    padding: '20px 16px',
    gap: '16px',
    flex: 1,
  },
  setupRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: '24px',
  },
  scopeSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  setupLabel: {
    fontSize: '12px',
    fontWeight: 500,
    color: '#374151',
  },
  tabsRoot: {
    display: 'flex',
  },
  tabsList: {
    display: 'flex',
    background: '#f1f5f9',
    borderRadius: '6px',
    padding: '2px',
  },
  tabTrigger: {
    padding: '6px 12px',
    fontSize: '12px',
    fontWeight: 500,
    color: '#64748b',
    background: 'transparent',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    transition: 'all 0.15s',
  },
  tabTriggerActive: {
    background: '#1e293b',
    color: '#fff',
  },
  transparentSection: {
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center',
    gap: '12px',
  },
  switchRoot: {
    width: '40px',
    height: '22px',
    borderRadius: '11px',
    position: 'relative',
    border: 'none',
    cursor: 'pointer',
    transition: 'background-color 0.2s',
  },
  switchThumb: {
    display: 'block',
    width: '18px',
    height: '18px',
    backgroundColor: '#fff',
    borderRadius: '9px',
    transition: 'transform 0.2s',
    boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
  },
  callout: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 12px',
    background: '#fef3c7',
    border: '1px solid #fcd34d',
    borderRadius: '6px',
    color: '#92400e',
  },
  calloutText: {
    fontSize: '11px',
    lineHeight: '14px',
  },
  divider: {
    height: '1px',
    background: '#e2e8f0',
    margin: '4px 0',
  },
  thresholdSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  thresholdHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  thresholdValue: {
    fontSize: '12px',
    fontWeight: 500,
    color: '#1e293b',
  },
  sliderRoot: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    width: '100%',
    height: '20px',
  },
  sliderTrack: {
    position: 'relative',
    flexGrow: 1,
    height: '4px',
    background: '#e2e8f0',
    borderRadius: '2px',
  },
  sliderRange: {
    position: 'absolute',
    height: '100%',
    background: '#be185d',
    borderRadius: '2px',
  },
  sliderThumb: {
    display: 'block',
    width: '16px',
    height: '16px',
    background: '#be185d',
    borderRadius: '50%',
    boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
    cursor: 'pointer',
    outline: 'none',
  },
  runMatchBtn: {
    width: '100%',
    padding: '12px 16px',
    background: '#be185d',
    color: '#fff',
    border: 'none',
    borderRadius: '6px',
    fontSize: '13px',
    fontWeight: 600,
    cursor: 'pointer',
    marginTop: 'auto',
    transition: 'background-color 0.15s',
  },
  hint: {
    fontSize: '11px',
    color: '#64748b',
    textAlign: 'center',
  },
  error: {
    padding: '10px',
    background: '#fef2f2',
    border: '1px solid #fca5a5',
    borderRadius: '4px',
    color: '#991b1b',
    fontSize: '12px',
  },

  // Results header (Pic 1 - no dark bar)
  resultsHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '8px 12px',
    background: '#fff',
    borderBottom: '1px solid #e2e8f0',
    minHeight: '40px',
  },
  resultsHeaderLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  backBtnResults: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '24px',
    height: '24px',
    border: 'none',
    background: 'transparent',
    cursor: 'pointer',
    color: '#64748b',
    padding: 0,
    borderRadius: '4px',
  },
  resultsHeaderTitle: {
    fontSize: '13px',
    fontWeight: 600,
    color: '#1e293b',
  },
  resultsHeaderRight: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  selectionCountText: {
    fontSize: '12px',
    color: '#64748b',
    marginRight: '4px',
  },
  secondaryBtn: {
    padding: '6px 12px',
    background: '#fff',
    color: '#374151',
    border: '1px solid #d1d5db',
    borderRadius: '4px',
    fontSize: '12px',
    fontWeight: 500,
    cursor: 'pointer',
    transition: 'background-color 0.15s',
  },
  primaryBtn: {
    padding: '6px 14px',
    background: '#be185d',
    color: '#fff',
    border: 'none',
    borderRadius: '4px',
    fontSize: '12px',
    fontWeight: 500,
    cursor: 'pointer',
    transition: 'background-color 0.15s',
  },

  // Thinking/Progress
  thinkingContent: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '16px',
    padding: '24px',
  },
  progressWrapper: {
    width: '100%',
    maxWidth: '400px',
    textAlign: 'center',
  },
  progressBar: {
    width: '100%',
    height: '6px',
    background: '#e2e8f0',
    borderRadius: '3px',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    background: '#be185d',
    transition: 'width 0.2s',
    borderRadius: '3px',
  },
  progressText: {
    marginTop: '12px',
    color: '#64748b',
    fontSize: '12px',
  },

  // Table
  scrollRoot: { flex: 1, overflow: 'hidden' },
  scrollViewport: { width: '100%', height: '100%' },
  scrollbar: {
    display: 'flex',
    userSelect: 'none',
    touchAction: 'none',
    padding: '2px',
    background: 'transparent',
    width: '8px',
  },
  scrollThumb: {
    flex: 1,
    background: '#cbd5e1',
    borderRadius: '4px',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    tableLayout: 'fixed',
  },

  // Table header (white, same height as rows)
  tableHeaderRow: {
    height: '36px',
  },
  thCheckbox: {
    width: '44px',
    padding: '0 12px',
    textAlign: 'center',
    background: '#fff',
    borderBottom: '1px solid #e2e8f0',
    verticalAlign: 'middle',
  },
  thColors: {
    width: '50%',
    padding: '0 12px',
    textAlign: 'left',
    background: '#fff',
    borderBottom: '1px solid #e2e8f0',
    borderRight: '1px solid #e2e8f0',
    cursor: 'pointer',
    fontWeight: 600,
    fontSize: '12px',
    color: '#374151',
    verticalAlign: 'middle',
  },
  thVariables: {
    padding: '0 12px',
    textAlign: 'left',
    background: '#fff',
    borderBottom: '1px solid #e2e8f0',
    cursor: 'pointer',
    fontWeight: 600,
    fontSize: '12px',
    color: '#374151',
    verticalAlign: 'middle',
  },
  thContent: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
  },

  // Group row
  groupRow: {
    height: '36px',
    cursor: 'pointer',
    transition: 'background-color 0.1s',
  },
  tdCheckbox: {
    width: '44px',
    padding: '0 12px',
    textAlign: 'center',
    borderBottom: '1px solid #e2e8f0',
    verticalAlign: 'middle',
  },
  tdColors: {
    padding: '0 12px',
    borderBottom: '1px solid #e2e8f0',
    borderRight: '1px solid #e2e8f0',
    verticalAlign: 'middle',
  },
  tdVariables: {
    padding: '0 12px',
    borderBottom: '1px solid #e2e8f0',
    verticalAlign: 'middle',
  },
  groupColorsCell: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  expandBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '20px',
    height: '20px',
    border: 'none',
    background: 'transparent',
    cursor: 'pointer',
    color: '#64748b',
    padding: 0,
    borderRadius: '4px',
    transition: 'background-color 0.1s',
  },
  countText: {
    fontSize: '12px',
    color: '#3b82f6',
  },
  colorRight: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginLeft: 'auto',
  },
  hexText: {
    fontSize: '12px',
    fontWeight: 500,
    color: '#1e293b',
    fontFamily: 'monospace',
  },
  colorSwatch: {
    width: '14px',
    height: '14px',
    borderRadius: '3px',
    border: '1px solid rgba(0,0,0,0.1)',
    flexShrink: 0,
  },
  colorSwatchSmall: {
    width: '12px',
    height: '12px',
    borderRadius: '2px',
    border: '1px solid rgba(0,0,0,0.1)',
    flexShrink: 0,
  },
  variablesCell: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  variableLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  variableName: {
    fontSize: '12px',
    color: '#374151',
  },
  matchBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '2px 8px',
    borderRadius: '4px',
    fontSize: '12px',
    fontWeight: 500,
    background: '#ccfbf1',
    color: '#0f766e',
  },

  // Child row
  childRow: {
    height: '36px',
    cursor: 'pointer',
    transition: 'background-color 0.1s',
  },
  tdCheckboxChild: {
    width: '44px',
    padding: '0 12px',
    textAlign: 'center',
    borderBottom: '1px solid #e2e8f0',
    verticalAlign: 'middle',
  },
  tdColorsChild: {
    padding: '0 12px 0 44px',
    borderBottom: '1px solid #e2e8f0',
    borderRight: '1px solid #e2e8f0',
    verticalAlign: 'middle',
  },
  tdVariablesChild: {
    padding: '0 12px',
    borderBottom: '1px solid #e2e8f0',
    verticalAlign: 'middle',
  },
  layerName: {
    fontSize: '12px',
    color: '#64748b',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  newVariableName: {
    fontSize: '12px',
    color: '#94a3b8',
    fontStyle: 'italic',
  },

  // Checkbox (fixed styling per Pic 1)
  checkbox: {
    width: '16px',
    height: '16px',
    background: '#fff',
    border: '1.5px solid #d1d5db',
    borderRadius: '4px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    transition: 'all 0.1s',
  },
  checkboxIndicator: {
    color: '#be185d',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },

  emptyState: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    textAlign: 'center',
    color: '#64748b',
  },

  // Landing screen
  landingHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '12px 16px',
    borderBottom: '1px solid #e2e8f0',
    background: '#fff',
  },
  landingTitle: {
    fontSize: '13px',
    fontWeight: 600,
    color: '#1e293b',
  },
  closeBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '28px',
    height: '28px',
    border: 'none',
    background: 'transparent',
    cursor: 'pointer',
    color: '#64748b',
    padding: 0,
    borderRadius: '4px',
    transition: 'background-color 0.15s',
  },
  featureRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '16px',
    cursor: 'pointer',
    transition: 'background-color 0.15s',
    borderBottom: '1px solid #e2e8f0',
  },
  featureEmoji: {
    fontSize: '20px',
    lineHeight: 1,
  },
  featureText: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    flex: 1,
  },
  featureName: {
    fontSize: '13px',
    fontWeight: 600,
    color: '#1e293b',
  },
  featureSubtitle: {
    fontSize: '12px',
    color: '#64748b',
  },
};
