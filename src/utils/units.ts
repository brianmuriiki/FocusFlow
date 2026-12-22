export const KG_TO_LB = 2.2046226218;
export const KM_TO_MI = 0.6213711922;

export function kgToUnit(kg: number, unit: 'kg' | 'lb'): number {
  return unit === 'lb' ? kg * KG_TO_LB : kg;
}

export function unitToKg(value: number, unit: 'kg' | 'lb'): number {
  return unit === 'lb' ? value / KG_TO_LB : value;
}

export function formatWeight(kg: number, unit: 'kg' | 'lb'): string {
  return `${kgToUnit(kg, unit).toFixed(1)} ${unit}`;
}

export function kmToUnit(km: number, unit: 'km' | 'mi'): number {
  return unit === 'mi' ? km * KM_TO_MI : km;
}

export function unitToKm(value: number, unit: 'km' | 'mi'): number {
  return unit === 'mi' ? value / KM_TO_MI : value;
}

export function formatDistance(km: number, unit: 'km' | 'mi'): string {
  return `${kmToUnit(km, unit).toFixed(unit === 'mi' ? 2 : 1)} ${unit}`;
}

export function formatDuration(totalMinutes: number): string {
  const rounded = Math.max(0, Math.round(totalMinutes));
  const hours = Math.floor(rounded / 60);
  const minutes = rounded % 60;
  if (hours === 0) return `${minutes}m`;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
}
