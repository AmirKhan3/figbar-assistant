# Figbar Assistant

A Figma plugin for design system management. The first feature is **Variable Match** - a utility for replacing hard-coded colors with Figma Variables.

## Features

### Variable Match (V1)

Replace hard-coded colors and color styles with **Figma Variables** (Color variables) across selections, components, and pages.

**Capabilities:**
- Scan selection, current page, or entire file for colors
- Find all solid fills and strokes (including text fills)
- Match discovered colors to existing variables using perceptual color matching (OKLab color space)
- Suggest the closest variable with match percentage
- Create new variables for unmatched colors
- Batch select and apply replacements
- Edit variable names before creating
- Export to JSON token format
- Full undo support via Figma's undo stack

**Coming Soon:**
- Prompt to Design - Generate designs from text prompts
- File Manager - Manage and organize Figma files

## Installation

### Development

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

3. Build the plugin:
   ```bash
   npm run build
   ```

4. In Figma Desktop:
   - Go to **Plugins** > **Development** > **Import plugin from manifest...**
   - Select the `manifest.json` file from this project

### Development Mode

For development with hot reload:

```bash
npm run dev
```

This runs both the UI and code builds in watch mode.

## Project Structure

```
figbar-assistant/
├── manifest.json          # Figma plugin manifest
├── package.json           # Node.js dependencies
├── tsconfig.json          # TypeScript config for UI
├── tsconfig.code.json     # TypeScript config for plugin code
├── vite.config.ts         # Vite bundler config
├── scripts/
│   └── inline-ui.js       # Post-build script
├── src/
│   ├── code.ts            # Main Figma plugin thread
│   ├── shared/
│   │   ├── types.ts       # Shared TypeScript interfaces
│   │   └── color-utils.ts # Color math utilities (OKLab)
│   └── ui/
│       ├── index.html     # UI entry point
│       ├── main.tsx       # React entry point
│       ├── App.tsx        # Main React component
│       ├── components/    # Shared UI components
│       ├── features/      # Feature modules
│       │   └── variable-match/
│       │       ├── LandingView.tsx
│       │       ├── ThinkingView.tsx
│       │       └── ResultsView.tsx
│       └── styles/
│           └── global.css # Global styles
└── dist/                  # Built output
    ├── code.js            # Compiled plugin code
    └── ui.html            # Bundled UI (single file)
```

## Tech Stack

- **Figma Plugin API** - Core plugin functionality
- **React 18** - UI framework
- **Radix UI** - Component primitives (Checkbox, Select, Slider, etc.)
- **TypeScript** - Type safety
- **Vite** - Build tool with single-file output
- **esbuild** - Fast TypeScript compilation for plugin code

## Architecture

### Plugin Code (`code.ts`)

Runs in Figma's main thread with access to the document API:
- Node traversal and color extraction
- Variable reading, creation, and binding
- Paint style detection
- Message passing to UI

### UI (`ui/`)

React application running in an iframe:
- State management with React hooks
- Radix UI components for accessible interactions
- Message protocol for communicating with plugin code

### Color Matching

Uses OKLab color space for perceptual color distance:
- Converts sRGB → Linear RGB → OKLab
- Calculates Euclidean distance in OKLab space
- Maps distance to match percentage (0 = different, 100 = identical)

## User Stories

1. **Scan Scope** - Scan selection, page, or entire file
2. **Component Colors** - Find colors inside components and instances
3. **Variable Matching** - Match to existing variables with percentage
4. **Threshold Control** - Adjust minimum match % for non-component colors
5. **Style Detection** - Show paint style names when colors come from styles
6. **Name Editing** - Edit suggested variable names before creation
7. **Batch Selection** - Select multiple rows for batch apply
8. **Send to Figma** - Create variables and apply bindings
9. **Undo Support** - Undo all changes via Cmd+Z
10. **Rescan** - Rescan without losing reviewed decisions

## Data Model

### Key Interfaces

```typescript
// Discovered color from scanning
interface DiscoveredColor {
  id: string;           // Stable ID
  hex: string;          // Hex value
  r, g, b: number;      // RGB 0-1
  alpha: number;        // Alpha 0-1
  source: 'fill' | 'stroke' | 'textFill';
  styleName?: string;   // Paint style name if from style
  node: NodeRef;        // Reference to source node
}

// Candidate variable for matching
interface VariableCandidate {
  id: string;
  name: string;
  collectionName: string;
  hex: string;
  r, g, b: number;
  alpha: number;
}

// Row in results table
interface MatchRow {
  id: string;
  color: DiscoveredColor;
  suggestedVariable: VariableCandidate | null;
  matchPercentage: number;
  suggestedName: string;
  selected: boolean;
  isInsideComponent: boolean;
  status: 'pending' | 'creating' | 'applied' | 'error';
}
```

### Storage

- **figma.clientStorage** - User preferences (threshold, scope)
- **In-memory** - Scan results, match rows, variable cache

## JSON Token Format

Export format compatible with Figma's token structure:

```json
{
  "Colors": {
    "primary-blue": {
      "$type": "color",
      "$value": {
        "r": 0.102,
        "g": 0.451,
        "b": 0.910,
        "a": 1,
        "hex": "#1A73E8"
      },
      "$extensions": {
        "com.figma.scopes": ["ALL_FILLS", "STROKE_COLOR"],
        "com.figma.variableId": "VariableID:123:456"
      }
    }
  }
}
```

## License

ISC
