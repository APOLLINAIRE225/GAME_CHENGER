import { RouteMagicEntity, RouteMagicPlayerAction } from '../types';

export function isCollectible(entity: RouteMagicEntity) {
  return entity.type === 'orb';
}

export function canAvoidEntity(action: RouteMagicPlayerAction, entity: RouteMagicEntity) {
  if (!entity.action) return false;
  return action === entity.action;
}

export function isCollisionWindow(z: number) {
  return z >= 0.82 && z <= 1.02;
}

export function isCollectWindow(z: number) {
  return z >= 0.76 && z <= 1.04;
}
