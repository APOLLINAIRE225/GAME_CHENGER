export function normalizeDegrees(deg: number) {
  return ((deg % 360) + 360) % 360;
}

export function getSegmentTargetRotation(segmentCount: number, segmentIndex: number, fullTurns = 6) {
  const segmentAngle = 360 / segmentCount;
  const targetCenter = segmentIndex * segmentAngle + segmentAngle / 2;
  const pointerAngle = 270;
  const target = fullTurns * 360 + (pointerAngle - targetCenter);
  return normalizeDegrees(target) + fullTurns * 360;
}

export function polarToCartesian(cx: number, cy: number, r: number, angleInDegrees: number) {
  const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180.0;
  return {
    x: cx + r * Math.cos(angleInRadians),
    y: cy + r * Math.sin(angleInRadians),
  };
}

export function describeArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
  return [`M`, cx, cy, `L`, start.x, start.y, `A`, r, r, 0, largeArcFlag, 0, end.x, end.y, 'Z'].join(' ');
}
