# Handwriting Animation Engine

This project now includes a comprehensive handwriting-style text animation engine that supports multi-script content.

## Features

- **Multi-script Support**: Animates Latin, Amharic (Geʽez script), mathematical symbols, and special characters
- **Smooth Animation**: Uses requestAnimationFrame for smooth, non-blocking animations
- **Adjustable Speed**: Control animation speed from 0.1x to 3x
- **Normalized Duration**: Long passages maintain consistent pacing without feeling slow
- **Glyph Shaping**: Correct glyph shaping for complex scripts like Geʽez
- **Progress Tracking**: Programmatic access to animation progress (0-100%)
- **Full Control**: Play, Pause, Stop, and Restart capabilities

## Architecture

### 1. Handwriting Engine (`src/services/handwritingEngine.ts`)

The core engine that converts text to animatable stroke paths:

- Loads and manages fonts using `opentype.js`
- Automatically selects appropriate font based on character Unicode ranges:
  - Latin: Noto Sans (U+0000 - U+024F)
  - Amharic/Geʽez: Noto Sans Ethiopic (U+1200 - U+137F)
  - Math: Noto Sans Math (U+2200 - U+22FF, U+2A00 - U+2AFF, etc.)
- Converts font glyphs to stroke paths
- Samples Bézier curves for smooth animation
- Batches text per word/line
- Normalizes animation durations

### 2. Animation Hook (`src/hooks/useHandwritingAnimation.ts`)

React hook that orchestrates the animation:

- Uses `requestAnimationFrame` for smooth rendering
- Exposes controls: `play()`, `pause()`, `stop()`, `setSpeed()`
- Tracks animation state:
  - `isPlaying`, `isPaused`, `progress` (0-1)
  - Current glyph and stroke indices
  - Stroke progress within current stroke
- Returns visible strokes for rendering

### 3. Rendering Layer (`src/components/TextAnimationLayer.tsx`)

Konva-based rendering component:

- Renders animated glyphs using react-konva
- Progressive stroke revelation based on animation progress
- Configurable stroke color and width
- Efficient rendering with minimal re-renders

### 4. Whiteboard Page (`src/components/pages/WhiteboardPage.tsx`)

User interface for text animation:

- Text input with sample texts (Latin, Amharic, Math, Mixed)
- Font size, speed, and stroke width controls
- Play/Pause/Stop/Restart buttons
- Real-time progress display
- 800x400 canvas for animation

### 5. Demo/Test Component (`src/components/HandwritingAnimationDemo.tsx`)

Comprehensive test suite:

- Automated test cases for different scripts
- Visual validation checklist
- Test results tracking
- Quick test switching

## Usage

### Basic Example

```tsx
import { handwritingEngine } from './services/handwritingEngine';
import { useHandwritingAnimation } from './hooks/useHandwritingAnimation';
import TextAnimationLayer from './components/TextAnimationLayer';
import { Stage } from 'react-konva';

// Load fonts
await handwritingEngine.loadFont('noto-sans', '/fonts/noto-sans-latin-400-normal.woff');

// Convert text to animation data
const animationData = await handwritingEngine.convertTextToAnimation('Hello World', {
  fontSize: 48,
  lineHeight: 72,
  maxLineWidth: 600
});

// Use in component
function MyComponent() {
  const { state, controls, visibleStrokes } = useHandwritingAnimation(animationData, {
    speed: 1,
    autoPlay: true
  });

  return (
    <Stage width={800} height={400}>
      <TextAnimationLayer
        animationData={animationData}
        visibleStrokes={visibleStrokes}
      />
    </Stage>
  );
}
```

### Navigation

Access the handwriting animation features via:
- **Whiteboard Page**: Click "Draw" in the bottom navigation
- **Demo Page**: Navigate to `activePage='demo'` for automated tests

## Dependencies

### Core Dependencies
- `opentype.js@^1.3.4` - Font parsing and glyph path extraction
- `konva@^9.3.16` - Canvas rendering engine
- `react-konva@^18.2.10` - React bindings for Konva

### Font Dependencies
- `@fontsource/noto-sans@^5.1.0` - Latin characters
- `@fontsource/noto-sans-ethiopic@^5.1.0` - Amharic/Geʽez script
- `@fontsource/noto-sans-math@^5.1.0` - Mathematical symbols

### Dev Dependencies
- `@types/opentype.js@^1.3.8` - TypeScript definitions

## Configuration Options

### HandwritingEngineOptions

```typescript
{
  fontSize?: number;           // Default: 48
  lineHeight?: number;         // Default: 72
  maxLineWidth?: number;       // Default: 600
  strokeSegmentLength?: number; // Default: 5 (px)
  baseStrokeDuration?: number;  // Default: 50 (ms)
  maxStrokeDuration?: number;   // Default: 200 (ms)
}
```

### UseHandwritingAnimationOptions

```typescript
{
  speed?: number;              // Default: 1 (0.1 - 5)
  autoPlay?: boolean;          // Default: false
  onComplete?: () => void;     // Callback when animation finishes
}
```

## Testing

The animation engine includes comprehensive test coverage:

1. **Latin - Simple**: Basic characters (Hello World)
2. **Latin - Complex**: Pangram with varied shapes
3. **Amharic - Greeting**: ሰላም ዓለም (Hello World in Amharic)
4. **Amharic - Sentence**: Complex Ethiopic glyphs
5. **Math Symbols**: Unicode mathematical operators
6. **Mixed Content**: Combined Latin, Amharic, and numbers

### Validation Checklist
- ✓ Fonts loaded successfully
- ✓ Latin text animates smoothly
- ✓ Amharic/Geʽez script renders correctly
- ✓ Math symbols display properly
- ✓ Mixed content handles correctly
- ✓ Animation progress observable
- ✓ Play/Pause controls work
- ✓ Animations are non-blocking

## Performance

- Animations run at 60 FPS using requestAnimationFrame
- Non-blocking: UI remains responsive during animation
- Efficient font loading with caching
- Stroke batching minimizes render calls
- Duration normalization prevents slow animations on long text

## Browser Compatibility

- Modern browsers with Canvas support
- Requires ES6+ for async/await
- Tested on Chrome, Firefox, Safari, Edge

## Acceptance Criteria ✓

- [x] Entering sample texts triggers smooth handwriting animation
- [x] Adjustable speed control (0.1x - 3x)
- [x] Correct glyph shaping for Geʽez script
- [x] Animation progress observable programmatically
- [x] Multi-script support (Latin, Amharic, Math)
- [x] Play/Pause/Stop controls
- [x] Non-blocking animations
- [x] Consistent pacing for long passages

## Future Enhancements

- Custom font support
- More script support (Arabic, CJK, etc.)
- Stroke color animation
- Pressure-sensitive strokes
- Export to video/GIF
- Real-time handwriting recognition
