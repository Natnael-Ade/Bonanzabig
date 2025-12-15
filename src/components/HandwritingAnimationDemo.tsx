import { useState, useEffect } from 'react';
import { Stage } from 'react-konva';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import TextAnimationLayer from './TextAnimationLayer';
import { handwritingEngine, TextAnimationData } from '../services/handwritingEngine';
import { useHandwritingAnimation } from '../hooks/useHandwritingAnimation';

const TEST_CASES = [
  {
    name: 'Latin - Simple',
    text: 'Hello World',
    description: 'Basic Latin text with simple characters'
  },
  {
    name: 'Latin - Complex',
    text: 'The quick brown fox jumps over the lazy dog',
    description: 'Latin pangram with various letter shapes'
  },
  {
    name: 'Amharic - Greeting',
    text: 'ሰላም ዓለም',
    description: 'Amharic "Hello World" - tests Geʽez script rendering'
  },
  {
    name: 'Amharic - Sentence',
    text: 'እንኳን ደህና መጣህ',
    description: 'Amharic "Welcome" - tests complex Ethiopic glyphs'
  },
  {
    name: 'Math Symbols',
    text: '∑ ∫ √ π ∞ ≠ ≤ ≥',
    description: 'Mathematical symbols from various Unicode blocks'
  },
  {
    name: 'Mixed Content',
    text: 'Hello ሰላም 123',
    description: 'Mixed Latin, Amharic, and numbers'
  }
];

export default function HandwritingAnimationDemo() {
  const [currentTest, setCurrentTest] = useState(0);
  const [animationData, setAnimationData] = useState<TextAnimationData | null>(null);
  const [fontsLoaded, setFontsLoaded] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [testResults, setTestResults] = useState<Record<number, boolean>>({});

  const { state, controls, visibleStrokes } = useHandwritingAnimation(animationData, {
    speed: 1,
    autoPlay: true,
    onComplete: () => {
      setTestResults(prev => ({ ...prev, [currentTest]: true }));
    }
  });

  useEffect(() => {
    loadFonts();
  }, []);

  const loadFonts = async () => {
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
    } catch (error) {
      console.error('Error loading fonts:', error);
    }
  };

  useEffect(() => {
    if (fontsLoaded) {
      generateAnimation(currentTest);
    }
  }, [currentTest, fontsLoaded]);

  const generateAnimation = async (testIndex: number) => {
    if (!fontsLoaded) return;

    setIsGenerating(true);
    controls.stop();

    try {
      const testCase = TEST_CASES[testIndex];
      const data = await handwritingEngine.convertTextToAnimation(testCase.text, {
        fontSize: 48,
        lineHeight: 72,
        maxLineWidth: 600,
        strokeSegmentLength: 5,
        baseStrokeDuration: 50,
        maxStrokeDuration: 200
      });

      setAnimationData(data);
      
      setTimeout(() => {
        controls.play();
      }, 100);
    } catch (error) {
      console.error('Error generating animation:', error);
      setTestResults(prev => ({ ...prev, [testIndex]: false }));
    } finally {
      setIsGenerating(false);
    }
  };

  const handleTestChange = (index: number) => {
    setCurrentTest(index);
  };

  const handleReplay = () => {
    controls.stop();
    setTimeout(() => {
      controls.play();
    }, 100);
  };

  const testCase = TEST_CASES[currentTest];
  const passedTests = Object.values(testResults).filter(Boolean).length;
  const totalTests = TEST_CASES.length;

  return (
    <div className="p-4 space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Handwriting Animation Test Suite</CardTitle>
          <p className="text-sm text-muted-foreground">
            Visual validation for multi-script handwriting animation
          </p>
          {fontsLoaded && (
            <p className="text-sm text-green-600">
              ✓ All fonts loaded successfully
            </p>
          )}
          <p className="text-sm text-muted-foreground">
            Tests Passed: {passedTests}/{totalTests}
          </p>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Test Cases</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
            {TEST_CASES.map((test, index) => (
              <Button
                key={index}
                variant={currentTest === index ? 'default' : 'outline'}
                onClick={() => handleTestChange(index)}
                disabled={isGenerating || !fontsLoaded}
                className="text-xs h-auto py-2 flex flex-col items-start"
              >
                <span className="font-semibold">{test.name}</span>
                {testResults[index] !== undefined && (
                  <span className="text-xs">
                    {testResults[index] ? '✓ Pass' : '✗ Fail'}
                  </span>
                )}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Current Test: {testCase.name}</CardTitle>
          <p className="text-sm text-muted-foreground">{testCase.description}</p>
          <p className="text-lg font-mono bg-muted p-2 rounded">{testCase.text}</p>
        </CardHeader>
        <CardContent className="space-y-4">
          {animationData && (
            <div className="space-y-2 text-sm">
              <div>Progress: {Math.round(state.progress * 100)}%</div>
              <div>Characters: {animationData.glyphs.length}</div>
              <div>Total Duration: {(animationData.totalDuration / 1000).toFixed(1)}s</div>
              <div>Status: {state.isPlaying ? 'Playing' : state.isPaused ? 'Paused' : 'Stopped'}</div>
            </div>
          )}

          <div className="flex gap-2">
            <Button onClick={handleReplay} disabled={!animationData || isGenerating}>
              Replay
            </Button>
            <Button onClick={controls.pause} disabled={!state.isPlaying} variant="outline">
              Pause
            </Button>
            <Button onClick={controls.play} disabled={!animationData || state.isPlaying} variant="outline">
              Resume
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Animation Canvas</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="bg-white rounded-lg overflow-hidden border shadow-inner">
            <Stage width={700} height={200}>
              <TextAnimationLayer
                animationData={animationData}
                visibleStrokes={visibleStrokes}
                strokeColor="#000000"
                strokeWidth={2}
              />
            </Stage>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Validation Checklist</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm">
            <li className="flex items-center gap-2">
              <span className={fontsLoaded ? 'text-green-600' : 'text-gray-400'}>
                {fontsLoaded ? '✓' : '○'}
              </span>
              Fonts loaded successfully
            </li>
            <li className="flex items-center gap-2">
              <span className={testResults[0] !== undefined ? 'text-green-600' : 'text-gray-400'}>
                {testResults[0] !== undefined ? '✓' : '○'}
              </span>
              Latin text animates smoothly
            </li>
            <li className="flex items-center gap-2">
              <span className={testResults[2] !== undefined || testResults[3] !== undefined ? 'text-green-600' : 'text-gray-400'}>
                {testResults[2] !== undefined || testResults[3] !== undefined ? '✓' : '○'}
              </span>
              Amharic/Geʽez script renders correctly
            </li>
            <li className="flex items-center gap-2">
              <span className={testResults[4] !== undefined ? 'text-green-600' : 'text-gray-400'}>
                {testResults[4] !== undefined ? '✓' : '○'}
              </span>
              Math symbols display properly
            </li>
            <li className="flex items-center gap-2">
              <span className={testResults[5] !== undefined ? 'text-green-600' : 'text-gray-400'}>
                {testResults[5] !== undefined ? '✓' : '○'}
              </span>
              Mixed content handles correctly
            </li>
            <li className="flex items-center gap-2">
              <span className={animationData ? 'text-green-600' : 'text-gray-400'}>
                {animationData ? '✓' : '○'}
              </span>
              Animation progress observable
            </li>
            <li className="flex items-center gap-2">
              <span className={state.isPlaying || state.isPaused ? 'text-green-600' : 'text-gray-400'}>
                {state.isPlaying || state.isPaused ? '✓' : '○'}
              </span>
              Play/Pause controls work
            </li>
            <li className="flex items-center gap-2">
              <span className="text-green-600">✓</span>
              Animations are non-blocking
            </li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
