export type WorkoutSetMetric = {
  exerciseName: string;
  reps: number;
  weightKg: number;
};

export function calculateSetVolume(reps: number, weightKg: number): number {
  if (!Number.isFinite(reps) || !Number.isFinite(weightKg) || reps <= 0 || weightKg <= 0) {
    return 0;
  }
  return reps * weightKg;
}

export function calculateSessionTotals(sets: WorkoutSetMetric[]): {
  totalSets: number;
  totalReps: number;
  totalVolumeKg: number;
} {
  let totalSets = 0;
  let totalReps = 0;
  let totalVolumeKg = 0;
  for (const set of sets) {
    totalSets += 1;
    const reps = Math.max(0, set.reps);
    const weight = Math.max(0, set.weightKg);
    totalReps += reps;
    totalVolumeKg += calculateSetVolume(reps, weight);
  }
  return { totalSets, totalReps, totalVolumeKg };
}

export type ExercisePR = {
  exerciseName: string;
  maxWeightKg: number;
  bestSetReps: number;
  bestVolumeKg: number;
};

export function computePersonalRecords(sets: WorkoutSetMetric[]): ExercisePR[] {
  const byExercise = new Map<string, ExercisePR>();
  for (const set of sets) {
    const key = set.exerciseName.trim();
    if (!key) continue;
    const volume = calculateSetVolume(set.reps, set.weightKg);
    const current = byExercise.get(key);
    if (!current) {
      byExercise.set(key, {
        exerciseName: key,
        maxWeightKg: Math.max(0, set.weightKg),
        bestSetReps: Math.max(0, set.reps),
        bestVolumeKg: volume,
      });
    } else {
      if (set.weightKg > current.maxWeightKg) current.maxWeightKg = set.weightKg;
      if (set.reps > current.bestSetReps) current.bestSetReps = set.reps;
      if (volume > current.bestVolumeKg) current.bestVolumeKg = volume;
    }
  }
  return [...byExercise.values()].sort((a, b) => a.exerciseName.localeCompare(b.exerciseName));
}

export function calculatePaceMinPerKm(durationMinutes: number, distanceKm: number | null): number | null {
  if (!Number.isFinite(durationMinutes) || durationMinutes <= 0 || distanceKm === null || !Number.isFinite(distanceKm) || distanceKm <= 0) {
    return null;
  }
  return durationMinutes / distanceKm;
}

export function formatPace(durationMinutes: number, distanceKm: number | null, unit: 'km' | 'mi'): string | null {
  const minPerKm = calculatePaceMinPerKm(durationMinutes, distanceKm);
  if (minPerKm === null) return null;
  const pace = unit === 'mi' ? minPerKm / 0.6213711922 : minPerKm;
  const mins = Math.floor(pace);
  const secs = Math.round((pace - mins) * 60);
  const adjustedMins = secs === 60 ? mins + 1 : mins;
  const adjustedSecs = secs === 60 ? 0 : secs;
  return `${adjustedMins}:${String(adjustedSecs).padStart(2, '0')} /${unit}`;
}
