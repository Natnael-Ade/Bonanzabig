import { Layer, Line } from 'react-konva';
import { TextAnimationData } from '../services/handwritingEngine';

interface TextAnimationLayerProps {
  animationData: TextAnimationData | null;
  visibleStrokes: Array<{
    glyphIndex: number;
    strokeIndex: number;
    points: { x: number; y: number }[];
    progress: number;
  }>;
  strokeColor?: string;
  strokeWidth?: number;
}

export default function TextAnimationLayer({
  animationData,
  visibleStrokes,
  strokeColor = '#000000',
  strokeWidth = 2
}: TextAnimationLayerProps) {
  if (!animationData) return null;

  return (
    <Layer>
      {visibleStrokes.map((visibleStroke, index) => {
        const { points, progress } = visibleStroke;
        
        if (points.length < 2) return null;

        const visiblePointCount = Math.max(2, Math.floor(points.length * progress));
        const visiblePoints = points.slice(0, visiblePointCount);
        
        const flatPoints: number[] = [];
        for (const point of visiblePoints) {
          flatPoints.push(point.x, point.y);
        }

        return (
          <Line
            key={`stroke-${visibleStroke.glyphIndex}-${visibleStroke.strokeIndex}-${index}`}
            points={flatPoints}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            lineCap="round"
            lineJoin="round"
            tension={0.3}
          />
        );
      })}
    </Layer>
  );
}
