import { initializeLocalDatabase } from '@/src/database/localDatabase';
import { nutritionForQuantity } from '@/src/features/nutrition/calculations';
import { FoodSource } from '@/src/features/nutrition/foodCatalog';
import { generateId } from '@/src/utils/id';
import { localDayBounds, parseLocalDateInput } from '@/src/utils/date';

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export type MealEntry = {
  id: string;
  foodName: string;
  mealType: MealType;
  quantity: number;
  servingUnit: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  sourceLabel: string;
  consumedAt: string;
};

export type NutritionTotals = Pick<MealEntry, 'calories' | 'proteinG' | 'carbsG' | 'fatG'>;

export type FoodRecord = {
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

export type MealPlan = {
  id: string;
  plannedDate: string;
  mealType: MealType;
  foodName: string;
  quantity: number;
  servingUnit: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  logged: boolean;
};

function sumTotals(entries: Pick<MealEntry, 'calories' | 'proteinG' | 'carbsG' | 'fatG'>[]): NutritionTotals {
  return entries.reduce(
    (sum, item) => ({
      calories: sum.calories + item.calories,
      proteinG: sum.proteinG + item.proteinG,
      carbsG: sum.carbsG + item.carbsG,
      fatG: sum.fatG + item.fatG,
    }),
    { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 }
  );
}

export async function listMealsForDate(date: Date = new Date()): Promise<{
  entries: MealEntry[];
  totals: NutritionTotals;
}> {
  const db = await initializeLocalDatabase();
  const [start, end] = localDayBounds(date);
  const rows = await db.getAllAsync<{
    id: string;
    food_name: string;
    meal_type: MealType;
    quantity: number;
    serving_unit: string;
    calories: number;
    protein_g: number;
    carbs_g: number;
    fat_g: number;
    source_label: string;
    consumed_at: string;
  }>(
    'SELECT id,food_name,meal_type,quantity,serving_unit,calories,protein_g,carbs_g,fat_g,source_label,consumed_at FROM meal_entries WHERE consumed_at>=? AND consumed_at<? ORDER BY consumed_at DESC',
    start,
    end
  );
  const entries: MealEntry[] = rows.map((r) => ({
    id: r.id,
    foodName: r.food_name,
    mealType: r.meal_type,
    quantity: r.quantity,
    servingUnit: r.serving_unit || 'serving',
    calories: r.calories,
    proteinG: r.protein_g,
    carbsG: r.carbs_g,
    fatG: r.fat_g,
    sourceLabel: r.source_label || 'Manual entry',
    consumedAt: r.consumed_at,
  }));
  return { entries, totals: sumTotals(entries) };
}

export async function listMealsToday() {
  return listMealsForDate(new Date());
}

export async function addMeal(input: {
  foodName: string;
  mealType: MealType;
  quantity: number;
  servingUnit?: string;
  caloriesPerServing: number;
  proteinPerServing: number;
  carbsPerServing: number;
  fatPerServing: number;
  sourceLabel?: string;
  consumedAt?: Date;
}) {
  if (!input.foodName.trim()) throw new Error('Enter a food name.');
  const totals = nutritionForQuantity(input.quantity, {
    calories: input.caloriesPerServing,
    proteinG: input.proteinPerServing,
    carbsG: input.carbsPerServing,
    fatG: input.fatPerServing,
  });
  const db = await initializeLocalDatabase();
  await db.runAsync(
    'INSERT INTO meal_entries(id,food_name,meal_type,quantity,serving_unit,calories,protein_g,carbs_g,fat_g,source_label,consumed_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)',
    generateId(),
    input.foodName.trim(),
    input.mealType,
    input.quantity,
    (input.servingUnit ?? 'serving').trim() || 'serving',
    totals.calories,
    totals.proteinG,
    totals.carbsG,
    totals.fatG,
    (input.sourceLabel ?? 'Manual entry').trim() || 'Manual entry',
    (input.consumedAt ?? new Date()).toISOString()
  );
}

export async function updateMeal(
  id: string,
  input: {
    foodName: string;
    mealType: MealType;
    quantity: number;
    servingUnit?: string;
    caloriesPerServing: number;
    proteinPerServing: number;
    carbsPerServing: number;
    fatPerServing: number;
  }
) {
  if (!input.foodName.trim()) throw new Error('Enter a food name.');
  const totals = nutritionForQuantity(input.quantity, {
    calories: input.caloriesPerServing,
    proteinG: input.proteinPerServing,
    carbsG: input.carbsPerServing,
    fatG: input.fatPerServing,
  });
  const db = await initializeLocalDatabase();
  await db.runAsync(
    'UPDATE meal_entries SET food_name=?,meal_type=?,quantity=?,serving_unit=?,calories=?,protein_g=?,carbs_g=?,fat_g=? WHERE id=?',
    input.foodName.trim(),
    input.mealType,
    input.quantity,
    (input.servingUnit ?? 'serving').trim() || 'serving',
    totals.calories,
    totals.proteinG,
    totals.carbsG,
    totals.fatG,
    id
  );
}

export async function deleteMeal(id: string) {
  const db = await initializeLocalDatabase();
  await db.runAsync('DELETE FROM meal_entries WHERE id=?', id);
}

export async function listFoods(query = '', source: 'all' | FoodSource = 'all'): Promise<FoodRecord[]> {
  const db = await initializeLocalDatabase();
  const clauses: string[] = [];
  const params: string[] = [];
  if (query.trim()) {
    clauses.push('name LIKE ?');
    params.push(`%${query.trim()}%`);
  }
  if (source !== 'all') {
    clauses.push('source=?');
    params.push(source);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = await db.getAllAsync<{
    id: string;
    name: string;
    serving_size: number;
    serving_unit: string;
    calories: number;
    protein_g: number;
    carbs_g: number;
    fat_g: number;
    source: FoodSource;
    source_label: string;
  }>(
    `SELECT id,name,serving_size,serving_unit,calories,protein_g,carbs_g,fat_g,source,source_label
     FROM foods ${where} ORDER BY source DESC, name LIMIT 200`,
    ...params
  );
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    servingSize: r.serving_size,
    servingUnit: r.serving_unit,
    calories: r.calories,
    proteinG: r.protein_g,
    carbsG: r.carbs_g,
    fatG: r.fat_g,
    source: r.source,
    sourceLabel: r.source_label,
  }));
}

export async function saveCustomFood(input: {
  id?: string;
  name: string;
  servingSize: number;
  servingUnit: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}) {
  const name = input.name.trim();
  if (!name) throw new Error('Enter a food name.');
  if (!Number.isFinite(input.servingSize) || input.servingSize <= 0) {
    throw new Error('Serving size must be greater than zero.');
  }
  nutritionForQuantity(1, {
    calories: input.calories,
    proteinG: input.proteinG,
    carbsG: input.carbsG,
    fatG: input.fatG,
  });
  const db = await initializeLocalDatabase();
  if (input.id) {
    await db.runAsync(
      "UPDATE foods SET name=?,serving_size=?,serving_unit=?,calories=?,protein_g=?,carbs_g=?,fat_g=? WHERE id=? AND source='custom'",
      name,
      input.servingSize,
      input.servingUnit.trim() || 'serving',
      input.calories,
      input.proteinG,
      input.carbsG,
      input.fatG,
      input.id
    );
  } else {
    await db.runAsync(
      'INSERT INTO foods(id,name,serving_size,serving_unit,calories,protein_g,carbs_g,fat_g,source,source_label,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)',
      generateId(),
      name,
      input.servingSize,
      input.servingUnit.trim() || 'serving',
      input.calories,
      input.proteinG,
      input.carbsG,
      input.fatG,
      'custom',
      'Custom food',
      new Date().toISOString()
    );
  }
}

export async function deleteCustomFood(id: string) {
  const db = await initializeLocalDatabase();
  await db.runAsync("DELETE FROM foods WHERE id=? AND source='custom'", id);
}

export async function listMealPlans(fromDate?: string): Promise<MealPlan[]> {
  const db = await initializeLocalDatabase();
  const rows = fromDate
    ? await db.getAllAsync<{
        id: string;
        planned_date: string;
        meal_type: MealType;
        food_name: string;
        quantity: number;
        serving_unit: string;
        calories: number;
        protein_g: number;
        carbs_g: number;
        fat_g: number;
        logged: number;
      }>(
        'SELECT id,planned_date,meal_type,food_name,quantity,serving_unit,calories,protein_g,carbs_g,fat_g,logged FROM meal_plans WHERE planned_date>=? ORDER BY planned_date ASC, meal_type ASC',
        fromDate
      )
    : await db.getAllAsync<{
        id: string;
        planned_date: string;
        meal_type: MealType;
        food_name: string;
        quantity: number;
        serving_unit: string;
        calories: number;
        protein_g: number;
        carbs_g: number;
        fat_g: number;
        logged: number;
      }>(
        'SELECT id,planned_date,meal_type,food_name,quantity,serving_unit,calories,protein_g,carbs_g,fat_g,logged FROM meal_plans ORDER BY planned_date DESC, meal_type ASC LIMIT 100'
      );
  return rows.map((r) => ({
    id: r.id,
    plannedDate: r.planned_date,
    mealType: r.meal_type,
    foodName: r.food_name,
    quantity: r.quantity,
    servingUnit: r.serving_unit,
    calories: r.calories,
    proteinG: r.protein_g,
    carbsG: r.carbs_g,
    fatG: r.fat_g,
    logged: r.logged === 1,
  }));
}

export async function createMealPlan(input: {
  plannedDate: string;
  mealType: MealType;
  foodName: string;
  quantity: number;
  servingUnit?: string;
  caloriesPerServing: number;
  proteinPerServing: number;
  carbsPerServing: number;
  fatPerServing: number;
}) {
  if (!parseLocalDateInput(input.plannedDate, 12, 0)) {
    throw new Error('Enter a valid date in YYYY-MM-DD format.');
  }
  if (!input.foodName.trim()) throw new Error('Enter a meal or food name.');
  const totals = nutritionForQuantity(input.quantity, {
    calories: input.caloriesPerServing,
    proteinG: input.proteinPerServing,
    carbsG: input.carbsPerServing,
    fatG: input.fatPerServing,
  });
  const db = await initializeLocalDatabase();
  await db.runAsync(
    'INSERT INTO meal_plans(id,planned_date,meal_type,food_name,quantity,serving_unit,calories,protein_g,carbs_g,fat_g,logged,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,0,?)',
    generateId(),
    input.plannedDate.trim(),
    input.mealType,
    input.foodName.trim(),
    input.quantity,
    (input.servingUnit ?? 'serving').trim() || 'serving',
    totals.calories,
    totals.proteinG,
    totals.carbsG,
    totals.fatG,
    new Date().toISOString()
  );
}

export async function logMealPlanEntry(plan: MealPlan) {
  const db = await initializeLocalDatabase();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      'INSERT INTO meal_entries(id,food_name,meal_type,quantity,serving_unit,calories,protein_g,carbs_g,fat_g,source_label,consumed_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)',
      generateId(),
      plan.foodName,
      plan.mealType,
      plan.quantity,
      plan.servingUnit,
      plan.calories,
      plan.proteinG,
      plan.carbsG,
      plan.fatG,
      'From meal plan',
      new Date().toISOString()
    );
    await db.runAsync('UPDATE meal_plans SET logged=1 WHERE id=?', plan.id);
  });
}

export async function deleteMealPlan(id: string) {
  const db = await initializeLocalDatabase();
  await db.runAsync('DELETE FROM meal_plans WHERE id=?', id);
}
