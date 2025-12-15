import { useState, useEffect, useRef } from 'react';
import { Stage } from 'react-konva';
import { Play, Pause, Square, RotateCcw } from 'lucide-react';
import { Button } from '../ui/button';
import { Slider } from '../ui/slider';
import { Textarea } from '../ui/textarea';
import { Label } from '../ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import TextAnimationLayer from '../TextAnimationLayer';
import { handwritingEngine, TextAnimationData } from '../../services/handwritingEngine';
import { useHandwritingAnimation } from '../../hooks/useHandwritingAnimation';
import { useToast } from '../../hooks/use-toast';

const SAMPLE_TEXTS = {
  latin: 'Hello, World! The quick brown fox jumps over the lazy dog.',
  amharic: 'ሰላም ዓለም! እንኳን ደህና መጣህ።',
  math: '∑ ∫ √ π ∞ ≠ ≤ ≥ × ÷',
  mixed: 'Mixed: Hello ሰላም 123 + 456 = 579 ∑'
};

export default function WhiteboardPage() {
  const { toast } = useToast();
  const [inputText, setInputText] = useState(SAMPLE_TEXTS.latin);
  const [animationData, setAnimationData] = useState<TextAnimationData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [fontsLoaded, setFontsLoaded] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [strokeWidth, setStrokeWidth] = useState(2);
  const [fontSize, setFontSize] = useState(48);
  const stageRef = useRef<any>(null);

  const { state, controls, visibleStrokes } = useHandwritingAnimation(animationData, {
    speed,
    autoPlay: false,
    onComplete: () => {
      toast({
        title: 'Animation Complete',
        description: 'The handwriting animation has finished.'
      });
    }
  });

  useEffect(() => {
    loadFonts();
  }, []);

  const loadFonts = async () => {
    setIsLoading(true);
    try {
      await handwritingEngine.loadFont(
        'noto-sans',
        '/fonts/noto-sans-latin-400-normal.woff'
      );

      await handwritingEngine.loadFont(
        'noto-sans-ethiopic',
        '/fonts/noto-sans-ethiopic-ethiopic-400-normal.woff'
      );

      await handwritingEngine.loadFont(
        'noto-sans-math',
        '/fonts/noto-sans-math-math-400-normal.woff'
      );

      setFontsLoaded(true);
      toast({
        title: 'Fonts Loaded',
        description: 'All fonts have been loaded successfully.'
      });
    } catch (error) {
      console.error('Error loading fonts:', error);
      toast({
        title: 'Error Loading Fonts',
        description: 'Failed to load fonts. Please check console for details.',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleGenerateAnimation = async () => {
    if (!fontsLoaded) {
      toast({
        title: 'Fonts Not Loaded',
        description: 'Please wait for fonts to load.',
        variant: 'destructive'
      });
      return;
    }

    if (!inputText.trim()) {
      toast({
        title: 'Empty Text',
        description: 'Please enter some text to animate.',
        variant: 'destructive'
      });
      return;
    }

    setIsLoading(true);
    controls.stop();

    try {
      const data = await handwritingEngine.convertTextToAnimation(inputText, {
        fontSize,
        lineHeight: fontSize * 1.5,
        maxLineWidth: 700,
        strokeSegmentLength: 5,
        baseStrokeDuration: 50,
        maxStrokeDuration: 200
      });

      setAnimationData(data);
      
      toast({
        title: 'Animation Generated',
        description: `Generated animation for ${data.glyphs.length} characters.`
      });
    } catch (error) {
      console.error('Error generating animation:', error);
      toast({
        title: 'Error Generating Animation',
        description: String(error),
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSampleText = (sample: keyof typeof SAMPLE_TEXTS) => {
    setInputText(SAMPLE_TEXTS[sample]);
  };

  const formatProgress = (progress: number) => {
    return `${Math.round(progress * 100)}%`;
  };

  const formatDuration = (ms: number) => {
    return `${(ms / 1000).toFixed(1)}s`;
  };

  return (
    <div className="p-4 space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Handwriting Animation Engine</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="text-input">Enter Text to Animate</Label>
            <Textarea
              id="text-input"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Type text in Latin, Amharic, or with math symbols..."
              className="min-h-[100px]"
              disabled={isLoading}
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleSampleText('latin')}
              disabled={isLoading}
            >
              Latin Sample
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleSampleText('amharic')}
              disabled={isLoading}
            >
              Amharic Sample
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleSampleText('math')}
              disabled={isLoading}
            >
              Math Sample
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleSampleText('mixed')}
              disabled={isLoading}
            >
              Mixed Sample
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Font Size: {fontSize}px</Label>
              <Slider
                value={[fontSize]}
                onValueChange={(value) => setFontSize(value[0])}
                min={24}
                max={96}
                step={4}
                disabled={isLoading}
              />
            </div>

            <div className="space-y-2">
              <Label>Speed: {speed.toFixed(1)}x</Label>
              <Slider
                value={[speed]}
                onValueChange={(value) => {
                  const newSpeed = value[0];
                  setSpeed(newSpeed);
                  controls.setSpeed(newSpeed);
                }}
                min={0.1}
                max={3}
                step={0.1}
                disabled={!animationData}
              />
            </div>

            <div className="space-y-2">
              <Label>Stroke Width: {strokeWidth}px</Label>
              <Slider
                value={[strokeWidth]}
                onValueChange={(value) => setStrokeWidth(value[0])}
                min={1}
                max={6}
                step={0.5}
                disabled={!animationData}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              onClick={handleGenerateAnimation}
              disabled={isLoading || !fontsLoaded}
            >
              {isLoading ? 'Generating...' : 'Generate Animation'}
            </Button>

            <Button
              onClick={controls.play}
              disabled={!animationData || state.isPlaying}
              variant="outline"
            >
              <Play className="w-4 h-4 mr-2" />
              Play
            </Button>

            <Button
              onClick={controls.pause}
              disabled={!animationData || !state.isPlaying}
              variant="outline"
            >
              <Pause className="w-4 h-4 mr-2" />
              Pause
            </Button>

            <Button
              onClick={controls.stop}
              disabled={!animationData}
              variant="outline"
            >
              <Square className="w-4 h-4 mr-2" />
              Stop
            </Button>

            <Button
              onClick={() => {
                controls.stop();
                setTimeout(() => controls.play(), 100);
              }}
              disabled={!animationData}
              variant="outline"
            >
              <RotateCcw className="w-4 h-4 mr-2" />
              Restart
            </Button>
          </div>

          {animationData && (
            <div className="space-y-2 text-sm text-muted-foreground">
              <div>Progress: {formatProgress(state.progress)}</div>
              <div>Total Duration: {formatDuration(animationData.totalDuration)}</div>
              <div>Characters: {animationData.glyphs.length}</div>
              <div>
                Current: Glyph {state.currentGlyphIndex + 1}/{animationData.glyphs.length}, 
                Stroke {state.currentStrokeIndex + 1}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Animation Canvas</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="bg-white rounded-lg overflow-hidden border shadow-inner">
            <Stage
              ref={stageRef}
              width={800}
              height={400}
            >
              <TextAnimationLayer
                animationData={animationData}
                visibleStrokes={visibleStrokes}
                strokeColor="#000000"
                strokeWidth={strokeWidth}
              />
            </Stage>
          </div>
        </CardContent>
      </Card>

      {!fontsLoaded && (
        <Card className="border-yellow-500 bg-yellow-50">
          <CardContent className="pt-6">
            <p className="text-sm text-yellow-800">
              Loading fonts... Please wait.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
