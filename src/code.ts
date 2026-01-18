// ============================================================================
// Figbar Assistant - Main Plugin Code
// Runs in Figma's main thread with access to the document API
// ============================================================================

import {
  ScanScope,
  DiscoveredColor,
  VariableCandidate,
  MatchRow,
  IgnoredPaint,
  ScanResults,
  MessageToCode,
  MessageToUI,
  UserPreferences,
  DEFAULT_PREFERENCES,
  ColorSource,
  NodeRef,
} from './shared/types';

import {
  rgbToHex,
  hexToRgb,
  generateColorId,
  generateVariableName,
  calculateMatchPercentage,
  getColorName,
} from './shared/color-utils';

// ============================================================================
// Plugin Initialization
// ============================================================================

figma.showUI(__html__, {
  width: 816,
  height: 600,
  themeColors: true,
});

// Track selection changes
figma.on('selectionchange', () => {
  const selection = figma.currentPage.selection;
  sendToUI({
    type: 'SELECTION_CHANGED',
    hasSelection: selection.length > 0,
    count: selection.length,
  });
});

// ============================================================================
// Message Handling
// ============================================================================

figma.ui.onmessage = async (msg: MessageToCode) => {
  try {
    switch (msg.type) {
      case 'START_SCAN':
        await handleScan(msg.scope, msg.threshold, msg.includeTransparent ?? false);
        break;

      case 'APPLY_MATCHES':
        await handleApply(msg.matches);
        break;

      case 'GET_PREFERENCES':
        await handleGetPreferences();
        break;

      case 'SAVE_PREFERENCES':
        await handleSavePreferences(msg.preferences);
        break;

      case 'EXPORT_JSON':
        handleExportJson(msg.matches);
        break;

      case 'SELECT_NODES':
        handleSelectNodes(msg.nodeIds);
        break;

      case 'CLOSE_PLUGIN':
        figma.closePlugin();
        break;

      case 'CANCEL':
        figma.closePlugin();
        break;
    }
  } catch (error) {
    console.error('Plugin error:', error);
    sendToUI({
      type: 'SCAN_ERROR',
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    });
  }
};

function sendToUI(message: MessageToUI) {
  figma.ui.postMessage(message);
}

// ============================================================================
// Preferences
// ============================================================================

async function handleGetPreferences() {
  const stored = await figma.clientStorage.getAsync('preferences');
  const preferences: UserPreferences = stored
    ? { ...DEFAULT_PREFERENCES, ...stored }
    : DEFAULT_PREFERENCES;

  sendToUI({ type: 'PREFERENCES_LOADED', preferences });
}

async function handleSavePreferences(preferences: UserPreferences) {
  await figma.clientStorage.setAsync('preferences', preferences);
}

// ============================================================================
// Scanning
// ============================================================================

async function handleScan(scope: ScanScope, threshold: number, includeTransparent: boolean) {
  const startTime = Date.now();

  // Get nodes to scan based on scope
  const nodesToScan = getNodesToScan(scope);

  if (nodesToScan.length === 0) {
    sendToUI({
      type: 'SCAN_ERROR',
      error: scope === 'selection'
        ? 'No nodes selected. Please select some layers and try again.'
        : 'No nodes found on the current page.',
    });
    return;
  }

  // Phase 1: Get existing variables
  sendToUI({ type: 'SCAN_PROGRESS', current: 0, total: nodesToScan.length, phase: 'Loading variables...' });
  const variables = await getColorVariables();

  // Phase 2: Scan nodes for colors
  sendToUI({ type: 'SCAN_PROGRESS', current: 0, total: nodesToScan.length, phase: `Scanning nodes (0/${nodesToScan.length})...` });
  const { colors, ignored } = await scanNodesForColors(nodesToScan, includeTransparent, (current, total) => {
    sendToUI({ type: 'SCAN_PROGRESS', current, total, phase: `Scanning nodes (${current}/${total})...` });
  });

  // Phase 3: Match colors to variables
  sendToUI({ type: 'SCAN_PROGRESS', current: 70, total: 100, phase: 'Matching colors...' });
  const matches = matchColorsToVariables(colors, variables, threshold);

  // Phase 4: Complete
  sendToUI({ type: 'SCAN_PROGRESS', current: 100, total: 100, phase: 'Complete' });

  const results: ScanResults = {
    colors,
    variables,
    matches,
    ignored,
    metadata: {
      scope,
      totalNodesScanned: nodesToScan.length,
      totalColorsFound: colors.length,
      totalVariablesFound: variables.length,
      scanTimestamp: startTime,
    },
  };

  sendToUI({ type: 'SCAN_COMPLETE', results });
}

function getNodesToScan(scope: ScanScope): SceneNode[] {
  switch (scope) {
    case 'selection':
      return [...figma.currentPage.selection];

    case 'page':
      return figma.currentPage.findAll();

    case 'file':
      // For file scope, we scan all pages
      const allNodes: SceneNode[] = [];
      for (const page of figma.root.children) {
        allNodes.push(...page.findAll());
      }
      return allNodes;
  }
}

// ============================================================================
// Color Variable Reading
// ============================================================================

async function getColorVariables(): Promise<VariableCandidate[]> {
  const variables: VariableCandidate[] = [];

  try {
    const localVariables = await figma.variables.getLocalVariablesAsync('COLOR');
    const collections = await figma.variables.getLocalVariableCollectionsAsync();
    const collectionMap = new Map(collections.map(c => [c.id, c]));

    for (const variable of localVariables) {
      const collection = collectionMap.get(variable.variableCollectionId);
      if (!collection) continue;

      // Get the first mode's value
      const modeId = collection.modes[0]?.modeId;
      if (!modeId) continue;

      const value = variable.valuesByMode[modeId];
      if (!value || typeof value !== 'object' || !('r' in value)) continue;

      const colorValue = value as RGBA;
      const hex = rgbToHex(colorValue.r, colorValue.g, colorValue.b);

      variables.push({
        id: variable.id,
        name: variable.name,
        collectionName: collection.name,
        collectionId: collection.id,
        hex,
        r: colorValue.r,
        g: colorValue.g,
        b: colorValue.b,
        alpha: colorValue.a,
      });
    }
  } catch (error) {
    console.warn('Error loading variables:', error);
  }

  return variables;
}

// ============================================================================
// Node Scanning
// ============================================================================

async function scanNodesForColors(
  nodes: SceneNode[],
  includeTransparent: boolean,
  onProgress: (current: number, total: number) => void
): Promise<{ colors: DiscoveredColor[]; ignored: IgnoredPaint[] }> {
  const colors: DiscoveredColor[] = [];
  const ignored: IgnoredPaint[] = [];
  const seenIds = new Set<string>();

  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];

    // Report progress every 10 nodes
    if (i % 10 === 0) {
      onProgress(i, nodes.length);
      // Yield to prevent blocking
      await new Promise(resolve => setTimeout(resolve, 0));
    }

    // Check if node is inside a component
    const componentInfo = getComponentInfo(node);

    // Extract fills
    if ('fills' in node && Array.isArray(node.fills)) {
      extractColorsFromPaints(
        node.fills as Paint[],
        'fill',
        node,
        componentInfo,
        colors,
        ignored,
        seenIds,
        includeTransparent
      );
    }

    // Extract strokes
    if ('strokes' in node && Array.isArray(node.strokes)) {
      extractColorsFromPaints(
        node.strokes as Paint[],
        'stroke',
        node,
        componentInfo,
        colors,
        ignored,
        seenIds,
        includeTransparent
      );
    }
  }

  onProgress(nodes.length, nodes.length);
  return { colors, ignored };
}

function extractColorsFromPaints(
  paints: Paint[],
  source: ColorSource,
  node: SceneNode,
  componentInfo: { isInside: boolean; componentId?: string },
  colors: DiscoveredColor[],
  ignored: IgnoredPaint[],
  seenIds: Set<string>,
  includeTransparent: boolean
) {
  for (let paintIndex = 0; paintIndex < paints.length; paintIndex++) {
    const paint = paints[paintIndex];

    // Skip invisible paints
    if (!paint.visible) continue;

    if (paint.type === 'SOLID') {
      const hex = rgbToHex(paint.color.r, paint.color.g, paint.color.b);
      // Calculate effective alpha: paint.opacity * paint.color.a (if exists)
      const paintOpacity = paint.opacity ?? 1;
      const colorAlpha = (paint.color as RGBA).a ?? 1;
      const effectiveAlpha = paintOpacity * colorAlpha;

      // Skip transparent colors if includeTransparent is OFF
      if (!includeTransparent && effectiveAlpha < 1) {
        ignored.push({
          nodeId: node.id,
          nodeName: node.name,
          paintType: 'TRANSPARENT' as IgnoredPaint['paintType'],
          source,
        });
        continue;
      }

      // Generate stable ID (use paintOpacity for ID, as that's what we store)
      const id = generateColorId(hex, paintOpacity, source, node.id, paintIndex);

      // Skip if we've already seen this exact color+location
      if (seenIds.has(id)) continue;
      seenIds.add(id);

      // Check if this paint comes from a style
      let styleName: string | undefined;
      let styleId: string | undefined;

      if (source === 'fill' && 'fillStyleId' in node && node.fillStyleId) {
        const style = figma.getStyleById(node.fillStyleId as string);
        if (style) {
          styleName = style.name;
          styleId = style.id;
        }
      } else if (source === 'stroke' && 'strokeStyleId' in node && node.strokeStyleId) {
        const style = figma.getStyleById(node.strokeStyleId as string);
        if (style) {
          styleName = style.name;
          styleId = style.id;
        }
      }

      const nodeRef: NodeRef = {
        id: node.id,
        name: node.name,
        type: node.type,
        isInsideComponent: componentInfo.isInside,
        parentComponentId: componentInfo.componentId,
      };

      colors.push({
        id,
        hex,
        r: paint.color.r,
        g: paint.color.g,
        b: paint.color.b,
        alpha: paintOpacity, // Store paint opacity, not effective alpha
        source,
        styleName,
        styleId,
        node: nodeRef,
        paintIndex,
      });
    } else {
      // Track ignored paints
      ignored.push({
        nodeId: node.id,
        nodeName: node.name,
        paintType: paint.type as IgnoredPaint['paintType'],
        source,
      });
    }
  }
}

function getComponentInfo(node: SceneNode): { isInside: boolean; componentId?: string } {
  let current: BaseNode | null = node;

  while (current) {
    if (current.type === 'COMPONENT' || current.type === 'COMPONENT_SET') {
      return { isInside: true, componentId: current.id };
    }
    if (current.type === 'INSTANCE') {
      return { isInside: true, componentId: (current as InstanceNode).mainComponent?.id };
    }
    current = current.parent;
  }

  return { isInside: false };
}

// ============================================================================
// Color Matching
// ============================================================================

function matchColorsToVariables(
  colors: DiscoveredColor[],
  variables: VariableCandidate[],
  threshold: number
): MatchRow[] {
  const matches: MatchRow[] = [];

  for (const color of colors) {
    let bestMatch: VariableCandidate | null = null;
    let bestMatchPercentage = 0;

    // Find best matching variable
    for (const variable of variables) {
      const matchPercent = calculateMatchPercentage(
        color.r, color.g, color.b,
        variable.r, variable.g, variable.b
      );

      if (matchPercent > bestMatchPercentage) {
        bestMatchPercentage = matchPercent;
        bestMatch = variable;
      }
    }

    // For colors not inside components, only include if above threshold
    // For colors inside components, include all but mark low matches
    const isInsideComponent = color.node.isInsideComponent;
    const shouldInclude = isInsideComponent || bestMatchPercentage >= threshold;

    if (!shouldInclude && variables.length > 0) continue;

    // Generate suggested name for new variable
    const suggestedName = generateVariableName(
      color.hex,
      color.styleName
    ) || `color/${getColorName(color.r, color.g, color.b)}`;

    matches.push({
      id: color.id,
      color,
      suggestedVariable: bestMatch,
      matchPercentage: bestMatchPercentage,
      suggestedName,
      selected: bestMatchPercentage >= threshold,
      isInsideComponent,
      status: 'pending',
    });
  }

  // Sort by match percentage (descending) then by whether inside component
  matches.sort((a, b) => {
    if (a.isInsideComponent !== b.isInsideComponent) {
      return a.isInsideComponent ? -1 : 1;
    }
    return b.matchPercentage - a.matchPercentage;
  });

  return matches;
}

// ============================================================================
// Apply Matches
// ============================================================================

async function handleApply(matches: MatchRow[]) {
  const selectedMatches = matches.filter(m => m.selected);

  if (selectedMatches.length === 0) {
    sendToUI({
      type: 'APPLY_COMPLETE',
      applied: 0,
      created: 0,
      errors: ['No rows selected'],
    });
    return;
  }

  let applied = 0;
  let created = 0;
  const errors: string[] = [];

  // Group matches by whether they need new variables
  const needNewVariable = selectedMatches.filter(m => !m.suggestedVariable && !m.overrideVariableId);
  const useExistingVariable = selectedMatches.filter(m => m.suggestedVariable || m.overrideVariableId);

  // Create new variables first
  const newVariableMap = new Map<string, Variable>();

  if (needNewVariable.length > 0) {
    try {
      // Get or create collection
      const collections = await figma.variables.getLocalVariableCollectionsAsync();
      let collection = collections.find(c => c.name === 'Colors');

      if (!collection) {
        collection = figma.variables.createVariableCollection('Colors');
      }

      for (const match of needNewVariable) {
        sendToUI({
          type: 'APPLY_PROGRESS',
          current: created,
          total: needNewVariable.length,
        });

        try {
          const variable = figma.variables.createVariable(
            match.suggestedName,
            collection.id,
            'COLOR'
          );

          const modeId = collection.modes[0].modeId;
          variable.setValueForMode(modeId, {
            r: match.color.r,
            g: match.color.g,
            b: match.color.b,
            a: match.color.alpha,
          });

          // Set scopes
          variable.scopes = ['ALL_FILLS', 'STROKE_COLOR'];

          newVariableMap.set(match.id, variable);
          created++;
        } catch (err) {
          errors.push(`Failed to create variable "${match.suggestedName}": ${err}`);
        }
      }
    } catch (err) {
      errors.push(`Failed to create variable collection: ${err}`);
    }
  }

  // Apply variable bindings
  const allToApply = [...useExistingVariable, ...needNewVariable];

  for (const match of allToApply) {
    sendToUI({
      type: 'APPLY_PROGRESS',
      current: applied,
      total: allToApply.length,
    });

    try {
      // Get the variable to apply
      let variableId: string | undefined;

      if (match.overrideVariableId) {
        variableId = match.overrideVariableId;
      } else if (match.suggestedVariable) {
        variableId = match.suggestedVariable.id;
      } else {
        const newVar = newVariableMap.get(match.id);
        variableId = newVar?.id;
      }

      if (!variableId) {
        errors.push(`No variable found for ${match.color.hex}`);
        continue;
      }

      // Get the node
      const node = figma.getNodeById(match.color.node.id) as SceneNode;
      if (!node) {
        errors.push(`Node not found: ${match.color.node.name}`);
        continue;
      }

      // Apply the variable binding
      await applyVariableBinding(node, match.color, variableId);
      applied++;
    } catch (err) {
      errors.push(`Failed to apply to ${match.color.node.name}: ${err}`);
    }
  }

  sendToUI({
    type: 'APPLY_COMPLETE',
    applied,
    created,
    errors,
  });
}

async function applyVariableBinding(
  node: SceneNode,
  color: DiscoveredColor,
  variableId: string
) {
  const variable = await figma.variables.getVariableByIdAsync(variableId);
  if (!variable) throw new Error('Variable not found');

  if (color.source === 'fill' && 'fills' in node) {
    const fills = [...(node.fills as Paint[])];
    const paint = fills[color.paintIndex];

    if (paint && paint.type === 'SOLID') {
      // CRITICAL: Preserve the original paint opacity to maintain visual appearance
      const originalOpacity = paint.opacity ?? 1;

      // Bind the variable for the color (RGB only)
      let newPaint = figma.variables.setBoundVariableForPaint(
        paint,
        'color',
        variable
      );

      // Ensure the opacity is preserved after binding
      // setBoundVariableForPaint may reset opacity, so we restore it
      if (newPaint.type === 'SOLID' && newPaint.opacity !== originalOpacity) {
        newPaint = { ...newPaint, opacity: originalOpacity };
      }

      fills[color.paintIndex] = newPaint;
      (node as GeometryMixin).fills = fills;
    }
  } else if (color.source === 'stroke' && 'strokes' in node) {
    const strokes = [...(node.strokes as Paint[])];
    const paint = strokes[color.paintIndex];

    if (paint && paint.type === 'SOLID') {
      // CRITICAL: Preserve the original paint opacity to maintain visual appearance
      const originalOpacity = paint.opacity ?? 1;

      // Bind the variable for the color (RGB only)
      let newPaint = figma.variables.setBoundVariableForPaint(
        paint,
        'color',
        variable
      );

      // Ensure the opacity is preserved after binding
      if (newPaint.type === 'SOLID' && newPaint.opacity !== originalOpacity) {
        newPaint = { ...newPaint, opacity: originalOpacity };
      }

      strokes[color.paintIndex] = newPaint;
      (node as GeometryMixin).strokes = strokes;
    }
  }
}

// ============================================================================
// Node Selection
// ============================================================================

function handleSelectNodes(nodeIds: string[]) {
  const nodes: SceneNode[] = [];

  for (const nodeId of nodeIds) {
    const node = figma.getNodeById(nodeId);
    if (node && 'type' in node && node.type !== 'DOCUMENT' && node.type !== 'PAGE') {
      nodes.push(node as SceneNode);
    }
  }

  if (nodes.length > 0) {
    figma.currentPage.selection = nodes;
    figma.viewport.scrollAndZoomIntoView(nodes);
  }
}

// ============================================================================
// Export JSON
// ============================================================================

function handleExportJson(matches: MatchRow[]) {
  const selectedMatches = matches.filter(m => m.selected);

  const tokens: Record<string, Record<string, unknown>> = {
    Colors: {},
  };

  for (const match of selectedMatches) {
    const name = match.suggestedVariable?.name || match.suggestedName;

    const extensions: Record<string, unknown> = {
      'com.figma.scopes': ['ALL_FILLS', 'STROKE_COLOR'],
    };

    if (match.suggestedVariable) {
      extensions['com.figma.variableId'] = match.suggestedVariable.id;
    }

    tokens.Colors[name] = {
      $type: 'color',
      $value: {
        r: match.color.r,
        g: match.color.g,
        b: match.color.b,
        a: match.color.alpha,
        hex: match.color.hex,
      },
      $extensions: extensions,
    };
  }

  // Copy to clipboard via UI
  figma.ui.postMessage({
    type: 'EXPORT_JSON_RESULT',
    json: JSON.stringify(tokens, null, 2),
  });
}

// Initial selection state
sendToUI({
  type: 'SELECTION_CHANGED',
  hasSelection: figma.currentPage.selection.length > 0,
  count: figma.currentPage.selection.length,
});
