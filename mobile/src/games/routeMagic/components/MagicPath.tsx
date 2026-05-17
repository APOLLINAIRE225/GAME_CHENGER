import Svg, { Polyline } from 'react-native-svg';
import { Point } from '../types';

function toPolyline(points: Point[]) {
  return points.map((point) => `${point.x},${point.y}`).join(' ');
}

export default function MagicPath({
  width,
  height,
  points,
  stroke,
  strokeWidth,
  opacity = 1,
}: {
  width: number;
  height: number;
  points: Point[];
  stroke: string;
  strokeWidth: number;
  opacity?: number;
}) {
  return (
    <Svg width={width} height={height} style={{ position: 'absolute', left: 0, top: 0 }}>
      <Polyline
        points={toPolyline(points)}
        fill="none"
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={opacity}
      />
    </Svg>
  );
}
