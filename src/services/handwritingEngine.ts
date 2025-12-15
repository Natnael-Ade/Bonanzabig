import opentype from 'opentype.js';

export interface GlyphStroke {
  points: { x: number; y: number }[];
  duration: number;
}

export interface AnimatedGlyph {
  char: string;
  strokes: GlyphStroke[];
  bounds: { x: number; y: number; width: number; height: number };
  position: { x: number; y: number };
}

export interface TextAnimationData {
  glyphs: AnimatedGlyph[];
  totalDuration: number;
  bounds: { width: number; height: number };
}

export interface HandwritingEngineOptions {
  fontSize?: number;
  lineHeight?: number;
  maxLineWidth?: number;
  strokeSegmentLength?: number;
  baseStrokeDuration?: number;
  maxStrokeDuration?: number;
}

class HandwritingEngine {
  private fonts: Map<string, opentype.Font> = new Map();
  private loadingPromises: Map<string, Promise<opentype.Font>> = new Map();

  async loadFont(name: string, url: string): Promise<void> {
    if (this.fonts.has(name)) {
      return;
    }

    if (this.loadingPromises.has(name)) {
      await this.loadingPromises.get(name);
      return;
    }

    const loadPromise = opentype.load(url);
    this.loadingPromises.set(name, loadPromise);

    try {
      const font = await loadPromise;
      this.fonts.set(name, font);
      this.loadingPromises.delete(name);
    } catch (error) {
      this.loadingPromises.delete(name);
      throw new Error(`Failed to load font ${name}: ${error}`);
    }
  }

  private selectFont(char: string): opentype.Font | null {
    const codePoint = char.codePointAt(0) || 0;

    if (codePoint >= 0x1200 && codePoint <= 0x137F) {
      return this.fonts.get('noto-sans-ethiopic') || null;
    }

    if ((codePoint >= 0x2200 && codePoint <= 0x22FF) ||
        (codePoint >= 0x2A00 && codePoint <= 0x2AFF) ||
        (codePoint >= 0x27C0 && codePoint <= 0x27EF) ||
        (codePoint >= 0x2980 && codePoint <= 0x29FF)) {
      return this.fonts.get('noto-sans-math') || null;
    }

    return this.fonts.get('noto-sans') || null;
  }

  private pathToStrokes(path: opentype.Path, segmentLength: number): GlyphStroke[] {
    const commands = path.commands;
    const strokes: GlyphStroke[] = [];
    let currentStroke: { x: number; y: number }[] = [];

    for (let i = 0; i < commands.length; i++) {
      const cmd = commands[i];

      if (cmd.type === 'M') {
        if (currentStroke.length > 1) {
          strokes.push({
            points: currentStroke,
            duration: 0
          });
        }
        currentStroke = [{ x: cmd.x, y: cmd.y }];
      } else if (cmd.type === 'L') {
        currentStroke.push({ x: cmd.x, y: cmd.y });
      } else if (cmd.type === 'Q') {
        const lastPoint = currentStroke[currentStroke.length - 1] || { x: 0, y: 0 };
        const bezierPoints = this.sampleQuadraticBezier(
          lastPoint,
          { x: cmd.x1, y: cmd.y1 },
          { x: cmd.x, y: cmd.y },
          segmentLength
        );
        currentStroke.push(...bezierPoints);
      } else if (cmd.type === 'C') {
        const lastPoint = currentStroke[currentStroke.length - 1] || { x: 0, y: 0 };
        const bezierPoints = this.sampleCubicBezier(
          lastPoint,
          { x: cmd.x1, y: cmd.y1 },
          { x: cmd.x2, y: cmd.y2 },
          { x: cmd.x, y: cmd.y },
          segmentLength
        );
        currentStroke.push(...bezierPoints);
      } else if (cmd.type === 'Z') {
        if (currentStroke.length > 1) {
          const firstPoint = currentStroke[0];
          currentStroke.push({ x: firstPoint.x, y: firstPoint.y });
        }
      }
    }

    if (currentStroke.length > 1) {
      strokes.push({
        points: currentStroke,
        duration: 0
      });
    }

    return strokes;
  }

  private sampleQuadraticBezier(
    p0: { x: number; y: number },
    p1: { x: number; y: number },
    p2: { x: number; y: number },
    segmentLength: number
  ): { x: number; y: number }[] {
    const points: { x: number; y: number }[] = [];
    const approxLength = this.approximateQuadraticLength(p0, p1, p2);
    const numSamples = Math.max(2, Math.ceil(approxLength / segmentLength));

    for (let i = 1; i <= numSamples; i++) {
      const t = i / numSamples;
      const mt = 1 - t;
      const x = mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x;
      const y = mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y;
      points.push({ x, y });
    }

    return points;
  }

  private sampleCubicBezier(
    p0: { x: number; y: number },
    p1: { x: number; y: number },
    p2: { x: number; y: number },
    p3: { x: number; y: number },
    segmentLength: number
  ): { x: number; y: number }[] {
    const points: { x: number; y: number }[] = [];
    const approxLength = this.approximateCubicLength(p0, p1, p2, p3);
    const numSamples = Math.max(2, Math.ceil(approxLength / segmentLength));

    for (let i = 1; i <= numSamples; i++) {
      const t = i / numSamples;
      const mt = 1 - t;
      const x = mt * mt * mt * p0.x + 3 * mt * mt * t * p1.x + 3 * mt * t * t * p2.x + t * t * t * p3.x;
      const y = mt * mt * mt * p0.y + 3 * mt * mt * t * p1.y + 3 * mt * t * t * p2.y + t * t * t * p3.y;
      points.push({ x, y });
    }

    return points;
  }

  private approximateQuadraticLength(
    p0: { x: number; y: number },
    p1: { x: number; y: number },
    p2: { x: number; y: number }
  ): number {
    const chord = Math.hypot(p2.x - p0.x, p2.y - p0.y);
    const controlNetLength = Math.hypot(p1.x - p0.x, p1.y - p0.y) + Math.hypot(p2.x - p1.x, p2.y - p1.y);
    return (controlNetLength + chord) / 2;
  }

  private approximateCubicLength(
    p0: { x: number; y: number },
    p1: { x: number; y: number },
    p2: { x: number; y: number },
    p3: { x: number; y: number }
  ): number {
    const chord = Math.hypot(p3.x - p0.x, p3.y - p0.y);
    const controlNetLength = Math.hypot(p1.x - p0.x, p1.y - p0.y) +
                            Math.hypot(p2.x - p1.x, p2.y - p1.y) +
                            Math.hypot(p3.x - p2.x, p3.y - p2.y);
    return (controlNetLength + chord) / 2;
  }

  private layoutText(
    text: string,
    fontSize: number,
    lineHeight: number,
    maxLineWidth: number
  ): { chars: string[]; positions: { x: number; y: number }[] } {
    const chars: string[] = [];
    const positions: { x: number; y: number }[] = [];
    const words = text.split(/\s+/);

    let currentX = 0;
    let currentY = 0;

    for (let i = 0; i < words.length; i++) {
      const word = words[i];
      let wordWidth = 0;

      for (const char of word) {
        const font = this.selectFont(char);
        if (!font) continue;

        const glyph = font.charToGlyph(char);
        const advance = (glyph.advanceWidth || 0) * fontSize / font.unitsPerEm;
        wordWidth += advance;
      }

      if (currentX + wordWidth > maxLineWidth && currentX > 0) {
        currentX = 0;
        currentY += lineHeight;
      }

      for (const char of word) {
        const font = this.selectFont(char);
        if (!font) continue;

        const glyph = font.charToGlyph(char);
        const advance = (glyph.advanceWidth || 0) * fontSize / font.unitsPerEm;

        chars.push(char);
        positions.push({ x: currentX, y: currentY });

        currentX += advance;
      }

      if (i < words.length - 1) {
        const font = this.selectFont(' ');
        if (font) {
          const spaceGlyph = font.charToGlyph(' ');
          const spaceAdvance = (spaceGlyph.advanceWidth || 0) * fontSize / font.unitsPerEm;
          currentX += spaceAdvance;
        }
      }
    }

    return { chars, positions };
  }

  async convertTextToAnimation(
    text: string,
    options: HandwritingEngineOptions = {}
  ): Promise<TextAnimationData> {
    const {
      fontSize = 48,
      lineHeight = 72,
      maxLineWidth = 600,
      strokeSegmentLength = 5,
      baseStrokeDuration = 50,
      maxStrokeDuration = 200
    } = options;

    if (this.fonts.size === 0) {
      throw new Error('No fonts loaded. Please load fonts before converting text.');
    }

    const { chars, positions } = this.layoutText(text, fontSize, lineHeight, maxLineWidth);
    const glyphs: AnimatedGlyph[] = [];

    let totalPoints = 0;
    const glyphData: Array<{
      char: string;
      position: { x: number; y: number };
      strokes: GlyphStroke[];
      bounds: { x: number; y: number; width: number; height: number };
      points: number;
    }> = [];

    for (let i = 0; i < chars.length; i++) {
      const char = chars[i];
      const position = positions[i];
      const font = this.selectFont(char);

      if (!font) continue;

      const glyph = font.charToGlyph(char);
      const path = glyph.getPath(position.x, position.y, fontSize);
      const strokes = this.pathToStrokes(path, strokeSegmentLength);

      const bounds = path.getBoundingBox();
      const glyphPoints = strokes.reduce((sum, stroke) => sum + stroke.points.length, 0);
      
      totalPoints += glyphPoints;

      glyphData.push({
        char,
        position,
        strokes,
        bounds: {
          x: bounds.x1,
          y: bounds.y1,
          width: bounds.x2 - bounds.x1,
          height: bounds.y2 - bounds.y1
        },
        points: glyphPoints
      });
    }

    let totalDuration = 0;

    for (const data of glyphData) {
      const normalizedStrokes = data.strokes.map(stroke => {
        const strokePoints = stroke.points.length;
        const relativeDuration = totalPoints > 0 ? strokePoints / totalPoints : 0;
        const duration = Math.max(
          baseStrokeDuration,
          Math.min(maxStrokeDuration, relativeDuration * 1000)
        );

        totalDuration += duration;

        return {
          ...stroke,
          duration
        };
      });

      glyphs.push({
        char: data.char,
        strokes: normalizedStrokes,
        bounds: data.bounds,
        position: data.position
      });
    }

    const maxX = Math.max(...positions.map(p => p.x), 0);
    const maxY = Math.max(...positions.map(p => p.y), 0) + lineHeight;

    return {
      glyphs,
      totalDuration,
      bounds: { width: maxX, height: maxY }
    };
  }
}

export const handwritingEngine = new HandwritingEngine();
