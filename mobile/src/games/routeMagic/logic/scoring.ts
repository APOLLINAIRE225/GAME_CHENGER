export function computeRouteMagicScore(params: {
  level: number;
  distance: number;
  orbs: number;
  maxCombo: number;
  won: boolean;
}) {
  const { level, distance, orbs, maxCombo, won } = params;
  const distanceScore = Math.round(distance * 2.2);
  const orbScore = orbs * 22;
  const comboScore = maxCombo * 55;
  const phaseBonus = level * 180;
  const escapeBonus = won ? 800 : 0;
  return distanceScore + orbScore + comboScore + phaseBonus + escapeBonus;
}
