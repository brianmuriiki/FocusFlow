import { calculatePaceMinPerKm, calculateSessionTotals, calculateSetVolume, computePersonalRecords, formatPace } from './workoutMath';

describe('workout math and PR calculations', () => {
  it('computes volume and session totals accurately', () => {
    expect(calculateSetVolume(10, 60)).toBe(600);
    expect(calculateSetVolume(0, 60)).toBe(0);
    expect(
      calculateSessionTotals([
        { exerciseName: 'Bench Press', reps: 8, weightKg: 60 },
        { exerciseName: 'Bench Press', reps: 6, weightKg: 70 },
        { exerciseName: 'Push-Up', reps: 15, weightKg: 0 },
      ])
    ).toEqual({ totalSets: 3, totalReps: 29, totalVolumeKg: 900 });
  });

  it('identifies personal records per exercise', () => {
    expect(
      computePersonalRecords([
        { exerciseName: 'Squat', reps: 10, weightKg: 60 },
        { exerciseName: 'Squat', reps: 5, weightKg: 90 },
        { exerciseName: 'Pull-Up', reps: 8, weightKg: 0 },
      ])
    ).toEqual([
      { exerciseName: 'Pull-Up', maxWeightKg: 0, bestSetReps: 8, bestVolumeKg: 0 },
      { exerciseName: 'Squat', maxWeightKg: 90, bestSetReps: 10, bestVolumeKg: 600 },
    ]);
  });

  it('formats pace in km and mi and handles missing distance', () => {
    expect(calculatePaceMinPerKm(30, null)).toBeNull();
    expect(formatPace(30, 5, 'km')).toBe('6:00 /km');
    expect(formatPace(30, 0, 'mi')).toBeNull();
  });
});
