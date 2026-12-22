import { nutritionForQuantity } from './calculations';

describe('nutrition snapshots', () => {
  it('multiplies each per-serving value by consumed quantity', () => {
    expect(nutritionForQuantity(1.5, { calories: 200, proteinG: 10, carbsG: 25, fatG: 4 })).toEqual({ calories: 300, proteinG: 15, carbsG: 37.5, fatG: 6 });
  });
  it('rejects invalid quantities and negative nutrition', () => {
    expect(() => nutritionForQuantity(0, { calories: 1, proteinG: 0, carbsG: 0, fatG: 0 })).toThrow();
    expect(() => nutritionForQuantity(1, { calories: -1, proteinG: 0, carbsG: 0, fatG: 0 })).toThrow();
  });
});
