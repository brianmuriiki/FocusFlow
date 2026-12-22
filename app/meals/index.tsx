import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  addMeal,
  createMealPlan,
  deleteCustomFood,
  deleteMeal,
  deleteMealPlan,
  FoodRecord,
  listFoods,
  listMealPlans,
  listMealsForDate,
  logMealPlanEntry,
  MealEntry,
  MealPlan,
  MealType,
  NutritionTotals,
  saveCustomFood,
  updateMeal,
} from '@/src/features/nutrition/mealRepository';
import { getNutritionGoals, NutritionGoals, saveNutritionGoals } from '@/src/features/settings/settingsRepository';
import { useThemeColors } from '@/src/features/settings/appTheme';
import { AppButton, AppCard, Chip, EmptyState, PageScroll, ProgressBar, SectionHeader } from '@/src/components/common/AppUI';
import { addDays, toLocalDateKey } from '@/src/utils/date';

const types: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];
const initialTotals: NutritionTotals = { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 };
const defaultGoals: NutritionGoals = { calories: 2000, proteinG: 120, carbsG: 250, fatG: 70 };

export default function MealsScreen() {
  const c = useThemeColors();
  const [tab, setTab] = useState<'log' | 'foods' | 'plan'>('log');
  const [activeDate, setActiveDate] = useState(() => new Date());

  const [name, setName] = useState('');
  const [type, setType] = useState<MealType>('breakfast');
  const [quantity, setQuantity] = useState('1');
  const [servingUnit, setServingUnit] = useState('serving');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [sourceLabel, setSourceLabel] = useState('Manual entry');
  const [editingMealId, setEditingMealId] = useState<string | null>(null);

  const [entries, setEntries] = useState<MealEntry[]>([]);
  const [totals, setTotals] = useState(initialTotals);
  const [goals, setGoals] = useState<NutritionGoals>(defaultGoals);
  const [goalInputs, setGoalInputs] = useState({ calories: '2000', proteinG: '120', carbsG: '250', fatG: '70' });
  const [showGoals, setShowGoals] = useState(false);

  const [foodQuery, setFoodQuery] = useState('');
  const [foods, setFoods] = useState<FoodRecord[]>([]);
  const [foodName, setFoodName] = useState('');
  const [foodSize, setFoodSize] = useState('1');
  const [foodUnit, setFoodUnit] = useState('serving');
  const [foodCal, setFoodCal] = useState('');
  const [foodProt, setFoodProt] = useState('');
  const [foodCarb, setFoodCarb] = useState('');
  const [foodFat, setFoodFat] = useState('');
  const [editingFoodId, setEditingFoodId] = useState<string | null>(null);

  const [plans, setPlans] = useState<MealPlan[]>([]);
  const [planDate, setPlanDate] = useState(() => toLocalDateKey(addDays(new Date(), 1)));

  const refresh = useCallback(async () => {
    try {
      const [mealResult, savedGoals, foodRows, planRows] = await Promise.all([
        listMealsForDate(activeDate),
        getNutritionGoals(),
        listFoods(foodQuery),
        listMealPlans(),
      ]);
      setEntries(mealResult.entries);
      setTotals(mealResult.totals);
      setGoals(savedGoals);
      setGoalInputs({
        calories: String(savedGoals.calories),
        proteinG: String(savedGoals.proteinG),
        carbsG: String(savedGoals.carbsG),
        fatG: String(savedGoals.fatG),
      });
      setFoods(foodRows);
      setPlans(planRows);
    } catch {
      Alert.alert('Storage unavailable', 'Nutrition entries could not be loaded.');
    }
  }, [activeDate, foodQuery]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const clearMealForm = () => {
    setEditingMealId(null);
    setName('');
    setQuantity('1');
    setServingUnit('serving');
    setCalories('');
    setProtein('');
    setCarbs('');
    setFat('');
    setSourceLabel('Manual entry');
  };

  const saveMeal = async () => {
    try {
      const payload = {
        foodName: name,
        mealType: type,
        quantity: Number(quantity),
        servingUnit,
        caloriesPerServing: Number(calories),
        proteinPerServing: Number(protein || 0),
        carbsPerServing: Number(carbs || 0),
        fatPerServing: Number(fat || 0),
        sourceLabel,
      };
      if (editingMealId) {
        await updateMeal(editingMealId, payload);
      } else {
        await addMeal({ ...payload, consumedAt: activeDate });
      }
      clearMealForm();
      await refresh();
    } catch (error) {
      Alert.alert('Could not save meal', error instanceof Error ? error.message : 'Check the values and try again.');
    }
  };

  const pickFoodIntoLog = (food: FoodRecord) => {
    setEditingMealId(null);
    setName(food.name);
    setQuantity('1');
    setServingUnit(`${food.servingSize} ${food.servingUnit}`);
    setCalories(String(food.calories));
    setProtein(String(food.proteinG));
    setCarbs(String(food.carbsG));
    setFat(String(food.fatG));
    setSourceLabel(food.source === 'catalog' ? 'Catalog estimate' : 'Custom food');
    setTab('log');
  };

  const startEditMeal = (meal: MealEntry) => {
    setEditingMealId(meal.id);
    setName(meal.foodName);
    setType(meal.mealType);
    setQuantity(String(meal.quantity));
    setServingUnit(meal.servingUnit);
    const divisor = meal.quantity > 0 ? meal.quantity : 1;
    setCalories(String(Math.round((meal.calories / divisor) * 10) / 10));
    setProtein(String(Math.round((meal.proteinG / divisor) * 10) / 10));
    setCarbs(String(Math.round((meal.carbsG / divisor) * 10) / 10));
    setFat(String(Math.round((meal.fatG / divisor) * 10) / 10));
    setSourceLabel(meal.sourceLabel);
  };

  const saveGoals = async () => {
    try {
      const next = {
        calories: Number(goalInputs.calories),
        proteinG: Number(goalInputs.proteinG),
        carbsG: Number(goalInputs.carbsG),
        fatG: Number(goalInputs.fatG),
      };
      await saveNutritionGoals(next);
      setGoals(next);
      setShowGoals(false);
      Alert.alert('Saved', 'Daily nutrition goals updated.');
    } catch (error) {
      Alert.alert('Could not save goals', error instanceof Error ? error.message : 'Check the values and try again.');
    }
  };

  const saveFood = async () => {
    try {
      await saveCustomFood({
        id: editingFoodId ?? undefined,
        name: foodName,
        servingSize: Number(foodSize),
        servingUnit: foodUnit,
        calories: Number(foodCal),
        proteinG: Number(foodProt || 0),
        carbsG: Number(foodCarb || 0),
        fatG: Number(foodFat || 0),
      });
      setEditingFoodId(null);
      setFoodName('');
      setFoodSize('1');
      setFoodUnit('serving');
      setFoodCal('');
      setFoodProt('');
      setFoodCarb('');
      setFoodFat('');
      await refresh();
    } catch (error) {
      Alert.alert('Could not save food', error instanceof Error ? error.message : 'Check the values.');
    }
  };

  const addPlan = async () => {
    try {
      await createMealPlan({
        plannedDate: planDate,
        mealType: type,
        foodName: name,
        quantity: Number(quantity),
        servingUnit,
        caloriesPerServing: Number(calories || 0),
        proteinPerServing: Number(protein || 0),
        carbsPerServing: Number(carbs || 0),
        fatPerServing: Number(fat || 0),
      });
      clearMealForm();
      await refresh();
    } catch (error) {
      Alert.alert('Could not plan meal', error instanceof Error ? error.message : 'Check the values.');
    }
  };

  const isToday = toLocalDateKey(activeDate) === toLocalDateKey(new Date());

  return (
    <PageScroll
      eyebrow="NUTRITION"
      title="Meals & Nutrition"
      subtitle="Saved meal entries store nutrition snapshots so past records never change when a food is edited."
    >
      <View style={styles.tabRow}>
        <Chip label="Log" selected={tab === 'log'} onPress={() => setTab('log')} />
        <Chip label={`Foods (${foods.length})`} selected={tab === 'foods'} onPress={() => setTab('foods')} />
        <Chip label={`Meal Plan (${plans.length})`} selected={tab === 'plan'} onPress={() => setTab('plan')} />
      </View>

      {tab === 'log' ? (
        <>
          <View style={styles.dateBar}>
            <Pressable
              onPress={() => setActiveDate((d) => addDays(d, -1))}
              style={[styles.dateNav, { backgroundColor: c.surface, borderColor: c.border }]}
            >
              <Text style={[styles.dateNavText, { color: c.accentText }]}>‹</Text>
            </Pressable>
            <Pressable onPress={() => setActiveDate(new Date())}>
              <Text style={[styles.dateLabel, { color: c.text }]}>
                {isToday ? 'Today' : activeDate.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setActiveDate((d) => addDays(d, 1))}
              style={[styles.dateNav, { backgroundColor: c.surface, borderColor: c.border }]}
            >
              <Text style={[styles.dateNavText, { color: c.accentText }]}>›</Text>
            </Pressable>
          </View>

          <AppCard tinted style={{ marginTop: 10 }}>
            <View style={styles.rowBetween}>
              <Text style={[styles.calories, { color: c.text }]}>
                {Math.round(totals.calories)}{' '}
                <Text style={[styles.calLabel, { color: c.textSecondary }]}>/ {goals.calories} kcal</Text>
              </Text>
              <Pressable onPress={() => setShowGoals((v) => !v)}>
                <Text style={{ color: c.accentText, fontSize: 12, fontWeight: '700' }}>
                  {showGoals ? 'Close goals' : 'Edit goals'}
                </Text>
              </Pressable>
            </View>
            <View style={{ marginTop: 8 }}>
              <ProgressBar value={totals.calories} max={goals.calories} />
            </View>
            <View style={styles.macros}>
              <Macro label="Protein" value={totals.proteinG} goal={goals.proteinG} />
              <Macro label="Carbs" value={totals.carbsG} goal={goals.carbsG} />
              <Macro label="Fat" value={totals.fatG} goal={goals.fatG} />
            </View>
          </AppCard>

          {showGoals ? (
            <AppCard style={{ marginTop: 10 }}>
              <Text style={[styles.formTitle, { color: c.text }]}>Daily nutrition goals</Text>
              <View style={styles.grid}>
                <Field label="Calories" value={goalInputs.calories} set={(v) => setGoalInputs((old) => ({ ...old, calories: v }))} />
                <Field label="Protein g" value={goalInputs.proteinG} set={(v) => setGoalInputs((old) => ({ ...old, proteinG: v }))} />
                <Field label="Carbs g" value={goalInputs.carbsG} set={(v) => setGoalInputs((old) => ({ ...old, carbsG: v }))} />
                <Field label="Fat g" value={goalInputs.fatG} set={(v) => setGoalInputs((old) => ({ ...old, fatG: v }))} />
              </View>
              <AppButton label="Save goals" onPress={() => void saveGoals()} style={{ marginTop: 10 }} />
            </AppCard>
          ) : null}

          <AppCard style={{ marginTop: 11 }}>
            <View style={styles.rowBetween}>
              <Text style={[styles.formTitle, { color: c.text }]}>{editingMealId ? 'Edit meal entry' : 'Add a meal'}</Text>
              <Pressable onPress={() => setTab('foods')}>
                <Text style={{ color: c.accentText, fontSize: 11, fontWeight: '700' }}>Pick from Foods ›</Text>
              </Pressable>
            </View>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Food name"
              placeholderTextColor={c.textMuted}
              style={[styles.input, { borderColor: c.border, color: c.text, backgroundColor: c.bg }]}
            />
            <View style={styles.types}>
              {types.map((item) => (
                <Chip key={item} label={item[0].toUpperCase() + item.slice(1)} selected={type === item} onPress={() => setType(item)} />
              ))}
            </View>
            <Text style={[styles.hint, { color: c.textMuted }]}>Nutrition per serving · quantity multiplies each value ({sourceLabel})</Text>
            <View style={styles.grid}>
              <Field label="Quantity" value={quantity} set={setQuantity} />
              <Field label="Unit" value={servingUnit} set={setServingUnit} keyboard="default" />
              <Field label="Calories" value={calories} set={setCalories} />
              <Field label="Protein g" value={protein} set={setProtein} />
              <Field label="Carbs g" value={carbs} set={setCarbs} />
              <Field label="Fat g" value={fat} set={setFat} />
            </View>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 11 }}>
              <AppButton label={editingMealId ? 'Update meal' : 'Save meal entry'} onPress={() => void saveMeal()} style={{ flex: 1 }} />
              {editingMealId ? <AppButton label="Cancel" variant="secondary" onPress={clearMealForm} /> : null}
            </View>
          </AppCard>

          <SectionHeader title={`${isToday ? "Today's" : activeDate.toLocaleDateString()} food (${entries.length})`} />
          {entries.length ? (
            entries.map((item) => (
              <View key={item.id} style={[styles.entry, { backgroundColor: c.surface, borderColor: c.border }]}>
                <Pressable style={{ flex: 1 }} onPress={() => startEditMeal(item)}>
                  <Text style={[styles.entryName, { color: c.text }]}>{item.foodName}</Text>
                  <Text style={[styles.entryInfo, { color: c.textMuted }]}>
                    {item.mealType} · {item.quantity} × {item.servingUnit} · {Math.round(item.calories)} kcal · P {Math.round(item.proteinG)}g · C {Math.round(item.carbsG)}g · F {Math.round(item.fatG)}g
                  </Text>
                  <Text style={[styles.sourceTag, { color: c.textMuted }]}>{item.sourceLabel}</Text>
                </Pressable>
                <Pressable
                  accessibilityLabel={`Delete ${item.foodName}`}
                  onPress={async () => {
                    await deleteMeal(item.id);
                    await refresh();
                  }}
                >
                  <Text style={[styles.remove, { color: c.textMuted }]}>×</Text>
                </Pressable>
              </View>
            ))
          ) : (
            <EmptyState title="No meals logged for this day" description="Add a meal above or pick an item from the Foods tab." />
          )}
        </>
      ) : null}

      {tab === 'foods' ? (
        <>
          <TextInput
            value={foodQuery}
            onChangeText={setFoodQuery}
            placeholder="Search starter foods & custom foods"
            placeholderTextColor={c.textMuted}
            style={[styles.searchInput, { backgroundColor: c.surface, borderColor: c.border, color: c.text }]}
          />

          <AppCard style={{ marginTop: 10 }}>
            <Text style={[styles.formTitle, { color: c.text }]}>{editingFoodId ? 'Edit custom food' : 'Create custom food'}</Text>
            <TextInput
              value={foodName}
              onChangeText={setFoodName}
              placeholder="Food name (from label)"
              placeholderTextColor={c.textMuted}
              style={[styles.input, { borderColor: c.border, color: c.text, backgroundColor: c.bg }]}
            />
            <View style={[styles.grid, { marginTop: 8 }]}>
              <Field label="Serving size" value={foodSize} set={setFoodSize} />
              <Field label="Unit" value={foodUnit} set={setFoodUnit} keyboard="default" />
              <Field label="Calories" value={foodCal} set={setFoodCal} />
              <Field label="Protein g" value={foodProt} set={setFoodProt} />
              <Field label="Carbs g" value={foodCarb} set={setFoodCarb} />
              <Field label="Fat g" value={foodFat} set={setFoodFat} />
            </View>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
              <AppButton label={editingFoodId ? 'Update custom food' : 'Save custom food'} onPress={() => void saveFood()} style={{ flex: 1 }} />
              {editingFoodId ? (
                <AppButton
                  label="Cancel"
                  variant="secondary"
                  onPress={() => {
                    setEditingFoodId(null);
                    setFoodName('');
                    setFoodCal('');
                    setFoodProt('');
                    setFoodCarb('');
                    setFoodFat('');
                  }}
                />
              ) : null}
            </View>
          </AppCard>

          <SectionHeader title="Food database" />
          {foods.length ? (
            foods.map((food) => (
              <View key={food.id} style={[styles.entry, { backgroundColor: c.surface, borderColor: c.border }]}>
                <Pressable style={{ flex: 1 }} onPress={() => pickFoodIntoLog(food)}>
                  <Text style={[styles.entryName, { color: c.text }]}>{food.name}</Text>
                  <Text style={[styles.entryInfo, { color: c.textMuted }]}>
                    {food.servingSize} {food.servingUnit} · {Math.round(food.calories)} kcal · P {food.proteinG}g · C {food.carbsG}g · F {food.fatG}g
                  </Text>
                  <Text style={[styles.sourceTag, { color: food.source === 'custom' ? c.accentText : c.textMuted }]}>
                    {food.sourceLabel} · Tap to log
                  </Text>
                </Pressable>
                {food.source === 'custom' ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Pressable
                      onPress={() => {
                        setEditingFoodId(food.id);
                        setFoodName(food.name);
                        setFoodSize(String(food.servingSize));
                        setFoodUnit(food.servingUnit);
                        setFoodCal(String(food.calories));
                        setFoodProt(String(food.proteinG));
                        setFoodCarb(String(food.carbsG));
                        setFoodFat(String(food.fatG));
                      }}
                    >
                      <Text style={{ color: c.accentText, fontSize: 15, paddingHorizontal: 6 }}>✎</Text>
                    </Pressable>
                    <Pressable
                      onPress={async () => {
                        await deleteCustomFood(food.id);
                        await refresh();
                      }}
                    >
                      <Text style={[styles.remove, { color: c.textMuted }]}>×</Text>
                    </Pressable>
                  </View>
                ) : null}
              </View>
            ))
          ) : (
            <EmptyState title="No matching foods" description="Create a custom food above or clear your search." />
          )}
        </>
      ) : null}

      {tab === 'plan' ? (
        <>
          <AppCard style={{ marginTop: 10 }}>
            <Text style={[styles.formTitle, { color: c.text }]}>Plan a future meal</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
              <TextInput
                value={planDate}
                onChangeText={setPlanDate}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={c.textMuted}
                style={[styles.input, { flex: 1, marginTop: 0, borderColor: c.border, color: c.text, backgroundColor: c.bg }]}
              />
            </View>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Meal name"
              placeholderTextColor={c.textMuted}
              style={[styles.input, { borderColor: c.border, color: c.text, backgroundColor: c.bg }]}
            />
            <View style={styles.types}>
              {types.map((item) => (
                <Chip key={item} label={item[0].toUpperCase() + item.slice(1)} selected={type === item} onPress={() => setType(item)} />
              ))}
            </View>
            <View style={styles.grid}>
              <Field label="Quantity" value={quantity} set={setQuantity} />
              <Field label="Calories" value={calories} set={setCalories} />
              <Field label="Protein g" value={protein} set={setProtein} />
              <Field label="Carbs g" value={carbs} set={setCarbs} />
              <Field label="Fat g" value={fat} set={setFat} />
            </View>
            <AppButton label="Add to meal plan" onPress={() => void addPlan()} style={{ marginTop: 10 }} />
          </AppCard>

          <SectionHeader title="Planned meals" />
          {plans.length ? (
            plans.map((plan) => (
              <View key={plan.id} style={[styles.entry, { backgroundColor: c.surface, borderColor: c.border }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.entryName, { color: c.text }]}>
                    {plan.foodName}{plan.logged ? ' ✓' : ''}
                  </Text>
                  <Text style={[styles.entryInfo, { color: c.textMuted }]}>
                    {plan.plannedDate} · {plan.mealType} · {Math.round(plan.calories)} kcal · P {Math.round(plan.proteinG)}g
                  </Text>
                </View>
                {!plan.logged ? (
                  <Pressable
                    onPress={async () => {
                      await logMealPlanEntry(plan);
                      await refresh();
                      Alert.alert('Logged', `Added “${plan.foodName}” to today's meals.`);
                    }}
                    style={[styles.logBtn, { backgroundColor: c.accentSoft }]}
                  >
                    <Text style={{ color: c.accentText, fontSize: 10, fontWeight: '700' }}>Log</Text>
                  </Pressable>
                ) : null}
                <Pressable
                  onPress={async () => {
                    await deleteMealPlan(plan.id);
                    await refresh();
                  }}
                >
                  <Text style={[styles.remove, { color: c.textMuted }]}>×</Text>
                </Pressable>
              </View>
            ))
          ) : (
            <EmptyState title="No planned meals yet" description="Add upcoming meals above to stay organized through the week." />
          )}
        </>
      ) : null}

      <Text style={[styles.foot, { color: c.textMuted }]}>
        Catalog entries are typical approximate estimates. For exact values, use package labels or custom foods. This is not medical advice.
      </Text>
    </PageScroll>
  );
}

function Macro({ label, value, goal }: { label: string; value: number; goal: number }) {
  const c = useThemeColors();
  return (
    <View style={{ flex: 1 }}>
      <Text style={[styles.macroValue, { color: c.text }]}>
        {Math.round(value)} / {goal} g
      </Text>
      <Text style={[styles.macroLabel, { color: c.textMuted }]}>{label}</Text>
      <View style={{ marginTop: 5 }}>
        <ProgressBar value={value} max={goal} height={4} />
      </View>
    </View>
  );
}

function Field({
  label,
  value,
  set,
  keyboard = 'decimal-pad',
}: {
  label: string;
  value: string;
  set: (value: string) => void;
  keyboard?: 'decimal-pad' | 'default';
}) {
  const c = useThemeColors();
  return (
    <View style={styles.field}>
      <Text style={[styles.fieldLabel, { color: c.textMuted }]}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={set}
        keyboardType={keyboard}
        style={[styles.fieldInput, { backgroundColor: c.bg, color: c.text }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  tabRow: { flexDirection: 'row', gap: 7, marginBottom: 10, flexWrap: 'wrap' },
  dateBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  dateNav: { width: 34, height: 34, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  dateNavText: { fontSize: 21, fontWeight: '600' },
  dateLabel: { fontSize: 14, fontWeight: '700' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  calories: { fontSize: 24, fontWeight: '700' },
  calLabel: { fontWeight: '500', fontSize: 12 },
  macros: { flexDirection: 'row', gap: 10, marginTop: 14 },
  macroValue: { fontSize: 11, fontWeight: '700' },
  macroLabel: { fontSize: 10, marginTop: 2 },
  formTitle: { fontSize: 14, fontWeight: '700' },
  input: { borderWidth: 1, borderRadius: 9, padding: 10, fontSize: 12, marginTop: 8 },
  searchInput: { borderWidth: 1, borderRadius: 11, padding: 10, fontSize: 12, marginTop: 4 },
  types: { flexDirection: 'row', gap: 6, marginTop: 9, flexWrap: 'wrap' },
  hint: { fontSize: 10, marginTop: 10, marginBottom: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  field: { width: '31%', flexGrow: 1 },
  fieldLabel: { fontSize: 10, marginBottom: 3 },
  fieldInput: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 8, fontSize: 12 },
  entry: { borderWidth: 1, borderRadius: 12, padding: 12, flexDirection: 'row', alignItems: 'center', marginBottom: 7 },
  entryName: { fontSize: 13, fontWeight: '600' },
  entryInfo: { fontSize: 11, textTransform: 'capitalize', marginTop: 2 },
  sourceTag: { fontSize: 10, marginTop: 3 },
  logBtn: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 7, marginRight: 6 },
  remove: { fontSize: 21, paddingHorizontal: 6 },
  foot: { fontSize: 10, lineHeight: 15, textAlign: 'center', marginTop: 18 },
});
