import { useState, useRef, useCallback, useEffect } from 'react';
import { TextAnimationData, AnimatedGlyph } from '../services/handwritingEngine';

export interface AnimationState {
  isPlaying: boolean;
  isPaused: boolean;
  progress: number;
  currentGlyphIndex: number;
  currentStrokeIndex: number;
  currentStrokeProgress: number;
}

export interface AnimationControls {
  play: () => void;
  pause: () => void;
  stop: () => void;
  setSpeed: (speed: number) => void;
}

export interface UseHandwritingAnimationOptions {
  speed?: number;
  autoPlay?: boolean;
  onComplete?: () => void;
}

export interface UseHandwritingAnimationResult {
  state: AnimationState;
  controls: AnimationControls;
  visibleStrokes: Array<{
    glyphIndex: number;
    strokeIndex: number;
    points: { x: number; y: number }[];
    progress: number;
  }>;
}

export function useHandwritingAnimation(
  animationData: TextAnimationData | null,
  options: UseHandwritingAnimationOptions = {}
): UseHandwritingAnimationResult {
  const {
    speed = 1,
    autoPlay = false,
    onComplete
  } = options;

  const [state, setState] = useState<AnimationState>({
    isPlaying: false,
    isPaused: false,
    progress: 0,
    currentGlyphIndex: 0,
    currentStrokeIndex: 0,
    currentStrokeProgress: 0
  });

  const animationRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const elapsedTimeRef = useRef<number>(0);
  const speedRef = useRef<number>(speed);

  const [visibleStrokes, setVisibleStrokes] = useState<Array<{
    glyphIndex: number;
    strokeIndex: number;
    points: { x: number; y: number }[];
    progress: number;
  }>>([]);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    if (autoPlay && animationData) {
      play();
    }
    return () => {
      if (animationRef.current !== null) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [animationData, autoPlay]);

  const calculateAnimationState = useCallback((elapsed: number): AnimationState => {
    if (!animationData) {
      return {
        isPlaying: false,
        isPaused: false,
        progress: 0,
        currentGlyphIndex: 0,
        currentStrokeIndex: 0,
        currentStrokeProgress: 0
      };
    }

    const totalDuration = animationData.totalDuration;
    
    if (elapsed >= totalDuration) {
      return {
        isPlaying: false,
        isPaused: false,
        progress: 1,
        currentGlyphIndex: animationData.glyphs.length - 1,
        currentStrokeIndex: animationData.glyphs[animationData.glyphs.length - 1]?.strokes.length - 1 || 0,
        currentStrokeProgress: 1
      };
    }

    let accumulatedTime = 0;
    let currentGlyphIndex = 0;
    let currentStrokeIndex = 0;
    let currentStrokeProgress = 0;

    for (let gi = 0; gi < animationData.glyphs.length; gi++) {
      const glyph = animationData.glyphs[gi];
      
      for (let si = 0; si < glyph.strokes.length; si++) {
        const stroke = glyph.strokes[si];
        const strokeEndTime = accumulatedTime + stroke.duration;

        if (elapsed < strokeEndTime) {
          currentGlyphIndex = gi;
          currentStrokeIndex = si;
          currentStrokeProgress = (elapsed - accumulatedTime) / stroke.duration;
          
          return {
            isPlaying: true,
            isPaused: false,
            progress: elapsed / totalDuration,
            currentGlyphIndex,
            currentStrokeIndex,
            currentStrokeProgress
          };
        }

        accumulatedTime = strokeEndTime;
      }
    }

    return {
      isPlaying: true,
      isPaused: false,
      progress: elapsed / totalDuration,
      currentGlyphIndex: Math.max(0, animationData.glyphs.length - 1),
      currentStrokeIndex: 0,
      currentStrokeProgress: 1
    };
  }, [animationData]);

  const updateVisibleStrokes = useCallback((newState: AnimationState) => {
    if (!animationData) {
      setVisibleStrokes([]);
      return;
    }

    const visible: Array<{
      glyphIndex: number;
      strokeIndex: number;
      points: { x: number; y: number }[];
      progress: number;
    }> = [];

    for (let gi = 0; gi < animationData.glyphs.length; gi++) {
      const glyph = animationData.glyphs[gi];

      if (gi < newState.currentGlyphIndex) {
        for (let si = 0; si < glyph.strokes.length; si++) {
          visible.push({
            glyphIndex: gi,
            strokeIndex: si,
            points: glyph.strokes[si].points,
            progress: 1
          });
        }
      } else if (gi === newState.currentGlyphIndex) {
        for (let si = 0; si < glyph.strokes.length; si++) {
          if (si < newState.currentStrokeIndex) {
            visible.push({
              glyphIndex: gi,
              strokeIndex: si,
              points: glyph.strokes[si].points,
              progress: 1
            });
          } else if (si === newState.currentStrokeIndex) {
            visible.push({
              glyphIndex: gi,
              strokeIndex: si,
              points: glyph.strokes[si].points,
              progress: newState.currentStrokeProgress
            });
          }
        }
      }
    }

    setVisibleStrokes(visible);
  }, [animationData]);

  const animate = useCallback((timestamp: number) => {
    if (startTimeRef.current === 0) {
      startTimeRef.current = timestamp;
    }

    const deltaTime = (timestamp - startTimeRef.current) * speedRef.current;
    const elapsed = elapsedTimeRef.current + deltaTime;

    const newState = calculateAnimationState(elapsed);
    
    setState(newState);
    updateVisibleStrokes(newState);

    if (animationData && elapsed >= animationData.totalDuration) {
      animationRef.current = null;
      onComplete?.();
    } else {
      startTimeRef.current = timestamp;
      elapsedTimeRef.current = elapsed;
      animationRef.current = requestAnimationFrame(animate);
    }
  }, [animationData, calculateAnimationState, updateVisibleStrokes, onComplete]);

  const play = useCallback(() => {
    if (!animationData) return;

    if (state.progress >= 1) {
      elapsedTimeRef.current = 0;
      startTimeRef.current = 0;
    }

    setState(prev => ({ ...prev, isPlaying: true, isPaused: false }));
    
    if (animationRef.current === null) {
      animationRef.current = requestAnimationFrame(animate);
    }
  }, [animationData, state.progress, animate]);

  const pause = useCallback(() => {
    if (animationRef.current !== null) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }
    
    setState(prev => ({ ...prev, isPlaying: false, isPaused: true }));
  }, []);

  const stop = useCallback(() => {
    if (animationRef.current !== null) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }
    
    elapsedTimeRef.current = 0;
    startTimeRef.current = 0;
    
    setState({
      isPlaying: false,
      isPaused: false,
      progress: 0,
      currentGlyphIndex: 0,
      currentStrokeIndex: 0,
      currentStrokeProgress: 0
    });
    
    setVisibleStrokes([]);
  }, []);

  const setSpeed = useCallback((newSpeed: number) => {
    speedRef.current = Math.max(0.1, Math.min(5, newSpeed));
  }, []);

  return {
    state,
    controls: { play, pause, stop, setSpeed },
    visibleStrokes
  };
}
