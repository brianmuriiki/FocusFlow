export function nutritionForQuantity(quantity: number, perServing: { calories: number; proteinG: number; carbsG: number; fatG: number }) {
  if (!Number.isFinite(quantity) || quantity <= 0 || Object.values(perServing).some((value) => !Number.isFinite(value) || value < 0)) throw new Error('Nutrition values must be non-negative, with a positive quantity.');
  return { calories: perServing.calories * quantity, proteinG: perServing.proteinG * quantity, carbsG: perServing.carbsG * quantity, fatG: perServing.fatG * quantity };
}
