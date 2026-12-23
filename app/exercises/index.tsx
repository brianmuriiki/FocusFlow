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
import { EXERCISE_CATEGORIES, ExerciseDifficulty } from '@/src/features/fitness/exerciseCatalog';
import {
  createCustomExercise,
  deleteCustomExercise,
  Exercise,
  listExercises,
} from '@/src/features/fitness/workoutRepository';
import { useThemeColors } from '@/src/features/settings/appTheme';
import { AppButton, AppCard, Chip, EmptyState, PageScroll } from '@/src/components/common/AppUI';
import { ExerciseIllustration } from '@/src/components/fitness/ExerciseIllustration';

const difficulties: ExerciseDifficulty[] = ['beginner', 'intermediate', 'advanced'];

export default function ExercisesScreen() {
  const c = useThemeColors();
  const [category, setCategory] = useState<string>('All');
  const [query, setQuery] = useState('');
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [name, setName] = useState('');
  const [newCategory, setNewCategory] = useState<string>('Full body');
  const [muscleGroup, setMuscleGroup] = useState('');
  const [equipment, setEquipment] = useState('');
  const [difficulty, setDifficulty] = useState<ExerciseDifficulty>('beginner');
  const [instructions, setInstructions] = useState('');

  const refresh = useCallback(async () => {
    try {
      setExercises(await listExercises({ category, query }));
    } catch {
      Alert.alert('Storage unavailable', 'Exercises could not be loaded.');
    }
  }, [category, query]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const addExercise = async () => {
    try {
      await createCustomExercise({
        name,
        category: newCategory,
        muscleGroup,
        equipment,
        difficulty,
        instructions,
      });
      setName('');
      setMuscleGroup('');
      setEquipment('');
      setInstructions('');
      setShowForm(false);
      await refresh();
    } catch (error) {
      Alert.alert('Could not save exercise', error instanceof Error ? error.message : 'Try again.');
    }
  };

  return (
    <PageScroll
      eyebrow="EXERCISE LIBRARY"
      title="Exercises"
      subtitle="Browse starter exercises or add your own custom movements. Instructions are general guidance, not medical advice."
    >
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Search by name, muscle group, or equipment"
        placeholderTextColor={c.textMuted}
        style={[styles.search, { backgroundColor: c.surface, borderColor: c.border, color: c.text }]}
      />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {['All', ...EXERCISE_CATEGORIES].map((cat) => (
          <Chip key={cat} label={cat} selected={category === cat} onPress={() => setCategory(cat)} />
        ))}
      </ScrollView>

      <AppButton
        label={showForm ? 'Close custom exercise form' : '+ Create custom exercise'}
        variant="secondary"
        onPress={() => setShowForm((v) => !v)}
        style={{ marginTop: 10, marginBottom: 12 }}
      />

      {showForm ? (
        <AppCard style={{ marginBottom: 14 }}>
          <Text style={[styles.formTitle, { color: c.text }]}>New custom exercise</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Exercise name"
            placeholderTextColor={c.textMuted}
            style={[styles.input, { backgroundColor: c.bg, color: c.text }]}
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, marginVertical: 6 }}>
            {EXERCISE_CATEGORIES.map((cat) => (
              <Chip key={cat} label={cat} selected={newCategory === cat} onPress={() => setNewCategory(cat)} />
            ))}
          </ScrollView>
          <View style={styles.row}>
            <TextInput
              value={muscleGroup}
              onChangeText={setMuscleGroup}
              placeholder="Muscle group"
              placeholderTextColor={c.textMuted}
              style={[styles.input, { flex: 1, backgroundColor: c.bg, color: c.text }]}
            />
            <TextInput
              value={equipment}
              onChangeText={setEquipment}
              placeholder="Equipment"
              placeholderTextColor={c.textMuted}
              style={[styles.input, { flex: 1, backgroundColor: c.bg, color: c.text }]}
            />
          </View>
          <View style={[styles.row, { marginTop: 6 }]}>
            {difficulties.map((level) => (
              <Chip key={level} label={level} selected={difficulty === level} onPress={() => setDifficulty(level)} />
            ))}
          </View>
          <TextInput
            value={instructions}
            onChangeText={setInstructions}
            placeholder="Form cues or instructions (optional)"
            placeholderTextColor={c.textMuted}
            multiline
            style={[styles.input, { minHeight: 62, textAlignVertical: 'top', backgroundColor: c.bg, color: c.text, marginTop: 8 }]}
          />
          <AppButton label="Save custom exercise" onPress={() => void addExercise()} style={{ marginTop: 10 }} />
        </AppCard>
      ) : null}

      <Text style={[styles.count, { color: c.textMuted }]}>{exercises.length} exercises</Text>

      {exercises.length ? (
        exercises.map((item) => {
          const expanded = expandedId === item.id;
          return (
            <Pressable
              key={item.id}
              onPress={() => setExpandedId(expanded ? null : item.id)}
              accessibilityRole="button"
              accessibilityLabel={`${expanded ? 'Hide' : 'Show'} ${item.name} exercise illustration and instructions`}
              style={[styles.item, { backgroundColor: c.surface, borderColor: c.border }]}
            >
              <View style={styles.itemHead}>
                <ExerciseIllustration exerciseId={item.id} category={item.category} compact />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.itemTitle, { color: c.text }]}>{item.name}</Text>
                  <Text style={[styles.itemMeta, { color: c.accentText }]}>
                    {item.category} · {item.difficulty}
                    {item.source === 'custom' ? ' · Custom' : ''}
                  </Text>
                  <Text style={[styles.itemSub, { color: c.textMuted }]}>
                    {item.equipment}{item.muscleGroup ? ` · ${item.muscleGroup}` : ''}
                  </Text>
                </View>
                <Text style={[styles.chevron, { color: c.textMuted }]}>{expanded ? '▴' : '▾'}</Text>
              </View>
              {expanded ? (
                <View style={[styles.details, { borderTopColor: c.border }]}>
                  <ExerciseIllustration exerciseId={item.id} category={item.category} />
                  {item.description ? <Text style={[styles.body, { color: c.textSecondary }]}>{item.description}</Text> : null}
                  {item.instructions ? (
                    <Text style={[styles.instructions, { color: c.text }]}>{item.instructions}</Text>
                  ) : null}
                  {item.source === 'custom' ? (
                    <Pressable
                      onPress={() =>
                        Alert.alert('Delete custom exercise?', `Remove “${item.name}” from your library?`, [
                          { text: 'Cancel', style: 'cancel' },
                          {
                            text: 'Delete',
                            style: 'destructive',
                            onPress: async () => {
                              await deleteCustomExercise(item.id);
                              await refresh();
                            },
                          },
                        ])
                      }
                      style={{ marginTop: 10, alignSelf: 'flex-start' }}
                    >
                      <Text style={{ color: c.danger, fontSize: 12, fontWeight: '700' }}>Delete custom exercise</Text>
                    </Pressable>
                  ) : null}
                </View>
              ) : null}
            </Pressable>
          );
        })
      ) : (
        <EmptyState
          title="No matching exercises"
          description="Try a different search term or create a custom exercise above."
        />
      )}
    </PageScroll>
  );
}

const styles = StyleSheet.create({
  search: { borderWidth: 1, borderRadius: 11, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13 },
  chips: { gap: 6, paddingVertical: 10 },
  formTitle: { fontSize: 14, fontWeight: '700', marginBottom: 8 },
  input: { borderRadius: 9, paddingHorizontal: 10, paddingVertical: 9, fontSize: 12, marginTop: 6 },
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  count: { fontSize: 11, marginBottom: 8 },
  item: { borderRadius: 14, borderWidth: 1, padding: 13, marginBottom: 8 },
  itemHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  itemTitle: { fontSize: 14, fontWeight: '700' },
  itemMeta: { fontSize: 11, fontWeight: '600', marginTop: 2, textTransform: 'capitalize' },
  itemSub: { fontSize: 11, marginTop: 2 },
  chevron: { fontSize: 18 },
  details: { marginTop: 10, paddingTop: 10, borderTopWidth: 1 },
  body: { fontSize: 12, lineHeight: 17 },
  instructions: { fontSize: 12, lineHeight: 18, marginTop: 6 },
});
