import { routeMagicLevels } from '../levels/routeMagicLevels';

export function getRouteMagicLevel(levelId: number) {
  return routeMagicLevels.find((level) => level.id === levelId) ?? routeMagicLevels[0];
}

export function getRouteMagicPhase(distance: number) {
  return [...routeMagicLevels].reverse().find((level) => distance >= level.distanceStart) ?? routeMagicLevels[0];
}

export function getRouteMagicPhaseProgress(distance: number) {
  const current = getRouteMagicPhase(distance);
  const next = routeMagicLevels.find((level) => level.id === current.id + 1);
  if (!next) {
    const overflow = Math.max(0, distance - current.distanceStart);
    return Math.min(1, overflow / 900);
  }

  const span = Math.max(1, next.distanceStart - current.distanceStart);
  return Math.max(0, Math.min(1, (distance - current.distanceStart) / span));
}
