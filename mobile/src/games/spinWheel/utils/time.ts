export function formatCooldown(target: string | null) {
  if (!target) return 'Disponible';
  const diff = new Date(target).getTime() - Date.now();
  if (diff <= 0) return 'Disponible';

  const totalSeconds = Math.floor(diff / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return [hours, minutes, seconds].map((value) => value.toString().padStart(2, '0')).join(':');
}
