// ============================================================================
// Figbar Assistant - Shared Types
// ============================================================================

// Scan scope options
export type ScanScope = 'selection' | 'page' | 'file';

// Paint types we support
export type SupportedPaintType = 'SOLID';
export type UnsupportedPaintType = 'GRADIENT_LINEAR' | 'GRADIENT_RADIAL' | 'GRADIENT_ANGULAR' | 'GRADIENT_DIAMOND' | 'IMAGE' | 'VIDEO' | 'TRANSPARENT';

// Source of the color (fill, stroke, or text fill)
export type ColorSource = 'fill' | 'stroke' | 'textFill';

// ============================================================================
// Core Data Models
// ============================================================================

/**
 * Reference to a Figma node
 */
export interface NodeRef {
  id: string;
  name: string;
  type: string;
  isInsideComponent: boolean;
  parentComponentId?: string;
}

/**
 * A discovered color from scanning
 */
export interface DiscoveredColor {
  /** Unique ID: normalized hex + alpha + source + nodeId */
  id: string;
  /** Hex color value (e.g., "#FF5733") */
  hex: string;
  /** RGB values 0-1 */
  r: number;
  g: number;
  b: number;
  /** Alpha 0-1 */
  alpha: number;
  /** Where this color was found */
  source: ColorSource;
  /** Paint style name if from a style */
  styleName?: string;
  /** Paint style ID if from a style */
  styleId?: string;
  /** Node where this color was found */
  node: NodeRef;
  /** Index in the fills/strokes array */
  paintIndex: number;
}

/**
 * A candidate variable that could replace a color
 */
export interface VariableCandidate {
  /** Variable ID in Figma */
  id: string;
  /** Variable name */
  name: string;
  /** Collection name */
  collectionName: string;
  /** Collection ID */
  collectionId: string;
  /** Hex value */
  hex: string;
  /** RGB values 0-1 */
  r: number;
  g: number;
  b: number;
  /** Alpha 0-1 */
  alpha: number;
}

/**
 * A row in the results table showing a match
 */
export interface MatchRow {
  /** Unique row ID */
  id: string;
  /** The discovered color */
  color: DiscoveredColor;
  /** Best matching variable (null if creating new) */
  suggestedVariable: VariableCandidate | null;
  /** Match percentage 0-100 */
  matchPercentage: number;
  /** User-editable name for new variable */
  suggestedName: string;
  /** Whether this row is selected for apply */
  selected: boolean;
  /** Whether this is inside a component */
  isInsideComponent: boolean;
  /** User override: different variable selection */
  overrideVariableId?: string;
  /** Status: pending, creating, applied, error */
  status: 'pending' | 'creating' | 'applied' | 'error';
  /** Error message if status is error */
  errorMessage?: string;
}

/**
 * Ignored paint (gradients, images)
 */
export interface IgnoredPaint {
  nodeId: string;
  nodeName: string;
  paintType: UnsupportedPaintType;
  source: ColorSource;
}

// ============================================================================
// User Preferences (stored in clientStorage)
// ============================================================================

export interface UserPreferences {
  /** Minimum match percentage for suggestions (default 75) */
  matchThreshold: number;
  /** Default scan scope */
  defaultScope: ScanScope;
  /** Default collection name for new variables */
  defaultCollectionName: string;
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  matchThreshold: 75,
  defaultScope: 'selection',
  defaultCollectionName: 'Colors',
};

// ============================================================================
// Scan Results
// ============================================================================

export interface ScanResults {
  /** All discovered colors */
  colors: DiscoveredColor[];
  /** All existing color variables */
  variables: VariableCandidate[];
  /** Computed match rows */
  matches: MatchRow[];
  /** Ignored paints (gradients, images) */
  ignored: IgnoredPaint[];
  /** Scan metadata */
  metadata: {
    scope: ScanScope;
    totalNodesScanned: number;
    totalColorsFound: number;
    totalVariablesFound: number;
    scanTimestamp: number;
  };
}

// ============================================================================
// Message Protocol (UI <-> Code)
// ============================================================================

export type MessageToCode =
  | { type: 'START_SCAN'; scope: ScanScope; threshold: number; includeTransparent?: boolean }
  | { type: 'APPLY_MATCHES'; matches: MatchRow[] }
  | { type: 'GET_PREFERENCES' }
  | { type: 'SAVE_PREFERENCES'; preferences: UserPreferences }
  | { type: 'CANCEL' }
  | { type: 'EXPORT_JSON'; matches: MatchRow[] }
  | { type: 'SELECT_NODES'; nodeIds: string[] }
  | { type: 'CLOSE_PLUGIN' };

export type MessageToUI =
  | { type: 'SCAN_PROGRESS'; current: number; total: number; phase: string }
  | { type: 'SCAN_COMPLETE'; results: ScanResults }
  | { type: 'SCAN_ERROR'; error: string }
  | { type: 'APPLY_PROGRESS'; current: number; total: number }
  | { type: 'APPLY_COMPLETE'; applied: number; created: number; errors: string[] }
  | { type: 'PREFERENCES_LOADED'; preferences: UserPreferences }
  | { type: 'SELECTION_CHANGED'; hasSelection: boolean; count: number };

// ============================================================================
// Variable Token Format (for JSON export)
// ============================================================================

export interface VariableTokenValue {
  $type: 'color';
  $value: {
    r: number;
    g: number;
    b: number;
    a: number;
    hex: string;
  };
  $extensions: {
    'com.figma.scopes': string[];
    'com.figma.variableId'?: string;
    'com.figma.modeName'?: string;
  };
}

export interface VariableTokenFile {
  [collectionName: string]: {
    [variableName: string]: VariableTokenValue;
  };
}

// ============================================================================
// Feature Module Types (for extensibility)
// ============================================================================

export type FeatureId = 'variable-match' | 'prompt-to-design' | 'file-manager';

export interface Feature {
  id: FeatureId;
  name: string;
  description: string;
  icon: string;
  enabled: boolean;
}

export const FEATURES: Feature[] = [
  {
    id: 'variable-match',
    name: 'Variable Match',
    description: 'Replace colors with known variables',
    icon: '🧩',
    enabled: true,
  },
  {
    id: 'prompt-to-design',
    name: 'Prompt to Design',
    description: 'Generate designs from text prompts',
    icon: '✨',
    enabled: false,
  },
  {
    id: 'file-manager',
    name: 'File Manager',
    description: 'Manage and organize Figma files',
    icon: '📁',
    enabled: false,
  },
];
