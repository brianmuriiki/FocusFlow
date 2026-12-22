export function remainingMilliseconds(status: 'idle' | 'running' | 'paused', savedRemainingMs: number, startedAtMs: number | null, nowMs: number) {
  if (status !== 'running' || startedAtMs === null) return Math.max(0, savedRemainingMs);
  return Math.max(0, savedRemainingMs - Math.max(0, nowMs - startedAtMs));
}
