export type FoodSource = 'catalog' | 'custom';

export type StarterFood = {
  id: string;
  name: string;
  servingSize: number;
  servingUnit: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  source: FoodSource;
  sourceLabel: string;
};

/**
 * Reference approximate starter foods. Values are typical averages for convenience
 * and clearly flagged as catalog estimates; users can adjust quantities or create custom foods from labels.
 */
export const STARTER_FOODS: StarterFood[] = [
  { id: 'food-oats', name: 'Rolled Oats (dry)', servingSize: 50, servingUnit: 'g', calories: 190, proteinG: 6.5, carbsG: 34, fatG: 3.3, source: 'catalog', sourceLabel: 'Typical estimate' },
  { id: 'food-egg', name: 'Egg (large, boiled)', servingSize: 1, servingUnit: 'egg', calories: 78, proteinG: 6.3, carbsG: 0.6, fatG: 5.3, source: 'catalog', sourceLabel: 'Typical estimate' },
  { id: 'food-banana', name: 'Banana (medium)', servingSize: 1, servingUnit: 'medium', calories: 105, proteinG: 1.3, carbsG: 27, fatG: 0.4, source: 'catalog', sourceLabel: 'Typical estimate' },
  { id: 'food-apple', name: 'Apple (medium)', servingSize: 1, servingUnit: 'medium', calories: 95, proteinG: 0.5, carbsG: 25, fatG: 0.3, source: 'catalog', sourceLabel: 'Typical estimate' },
  { id: 'food-greek-yogurt', name: 'Greek Yogurt (plain)', servingSize: 150, servingUnit: 'g', calories: 146, proteinG: 15, carbsG: 5.5, fatG: 7.5, source: 'catalog', sourceLabel: 'Typical estimate' },
  { id: 'food-chicken-breast', name: 'Chicken Breast (cooked)', servingSize: 100, servingUnit: 'g', calories: 165, proteinG: 31, carbsG: 0, fatG: 3.6, source: 'catalog', sourceLabel: 'Typical estimate' },
  { id: 'food-salmon', name: 'Salmon Fillet (cooked)', servingSize: 100, servingUnit: 'g', calories: 208, proteinG: 20, carbsG: 0, fatG: 13, source: 'catalog', sourceLabel: 'Typical estimate' },
  { id: 'food-brown-rice', name: 'Brown Rice (cooked)', servingSize: 150, servingUnit: 'g', calories: 166, proteinG: 3.9, carbsG: 35, fatG: 1.4, source: 'catalog', sourceLabel: 'Typical estimate' },
  { id: 'food-white-rice', name: 'White Rice (cooked)', servingSize: 150, servingUnit: 'g', calories: 195, proteinG: 4.1, carbsG: 42, fatG: 0.4, source: 'catalog', sourceLabel: 'Typical estimate' },
  { id: 'food-sweet-potato', name: 'Sweet Potato (baked)', servingSize: 150, servingUnit: 'g', calories: 135, proteinG: 3, carbsG: 31, fatG: 0.2, source: 'catalog', sourceLabel: 'Typical estimate' },
  { id: 'food-broccoli', name: 'Broccoli (steamed)', servingSize: 100, servingUnit: 'g', calories: 35, proteinG: 2.4, carbsG: 7.2, fatG: 0.4, source: 'catalog', sourceLabel: 'Typical estimate' },
  { id: 'food-avocado', name: 'Avocado (half)', servingSize: 75, servingUnit: 'g', calories: 120, proteinG: 1.5, carbsG: 6.4, fatG: 11, source: 'catalog', sourceLabel: 'Typical estimate' },
  { id: 'food-almonds', name: 'Almonds (handful)', servingSize: 28, servingUnit: 'g', calories: 164, proteinG: 6, carbsG: 6, fatG: 14, source: 'catalog', sourceLabel: 'Typical estimate' },
  { id: 'food-peanut-butter', name: 'Peanut Butter', servingSize: 1, servingUnit: 'tbsp', calories: 94, proteinG: 4, carbsG: 3.1, fatG: 8, source: 'catalog', sourceLabel: 'Typical estimate' },
  { id: 'food-whole-wheat-bread', name: 'Whole Wheat Bread', servingSize: 1, servingUnit: 'slice', calories: 82, proteinG: 4, carbsG: 14, fatG: 1.1, source: 'catalog', sourceLabel: 'Typical estimate' },
  { id: 'food-lentils', name: 'Lentils (cooked)', servingSize: 150, servingUnit: 'g', calories: 174, proteinG: 13.5, carbsG: 30, fatG: 0.6, source: 'catalog', sourceLabel: 'Typical estimate' },
  { id: 'food-black-beans', name: 'Black Beans (cooked)', servingSize: 150, servingUnit: 'g', calories: 198, proteinG: 13.3, carbsG: 35.5, fatG: 0.8, source: 'catalog', sourceLabel: 'Typical estimate' },
  { id: 'food-milk', name: 'Milk (semi-skimmed)', servingSize: 250, servingUnit: 'ml', calories: 125, proteinG: 8.5, carbsG: 12, fatG: 4.5, source: 'catalog', sourceLabel: 'Typical estimate' },
  { id: 'food-tofu', name: 'Firm Tofu', servingSize: 100, servingUnit: 'g', calories: 144, proteinG: 17.3, carbsG: 2.8, fatG: 8.7, source: 'catalog', sourceLabel: 'Typical estimate' },
  { id: 'food-tuna', name: 'Tuna (canned in water)', servingSize: 100, servingUnit: 'g', calories: 116, proteinG: 25.5, carbsG: 0, fatG: 0.8, source: 'catalog', sourceLabel: 'Typical estimate' },
];
