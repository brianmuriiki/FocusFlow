import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  createProject,
  createTask,
  deleteProject,
  deleteTask,
  listProjects,
  listTaskCategories,
  listTasks,
  Project,
  Task,
  TaskPriority,
  TaskStatus,
  toggleTask,
  updateProject,
  updateTask,
} from '@/src/features/tasks/taskRepository';
import { BrandLockup } from '@/src/components/common/AppUI';
import { useThemeColors } from '@/src/features/settings/appTheme';
import { parseLocalDateInput, toLocalDateKey } from '@/src/utils/date';

const priorities: TaskPriority[] = ['low', 'medium', 'high', 'urgent'];
const statuses: { value: TaskStatus; label: string }[] = [
  { value: 'not_started', label: 'Not started' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];
const projectColors = ['#16856A', '#4267B2', '#8A5CC5', '#D47A28', '#C34D5C', '#3985A8', '#75883A', '#53616D'];

export default function TasksScreen() {
  const c = useThemeColors();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Personal');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'completed' | TaskStatus>('all');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [projectFilter, setProjectFilter] = useState('all');
  const [projectId, setProjectId] = useState<string | null>(null);
  const [dueInput, setDueInput] = useState('');
  const [projectName, setProjectName] = useState('');
  const [projectColor, setProjectColor] = useState(projectColors[0]);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<TaskStatus>('not_started');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const [taskRows, projectRows, categoryRows] = await Promise.all([
        listTasks({ query, status: statusFilter, priority: priorityFilter, category: categoryFilter, project: projectFilter }),
        listProjects(),
        listTaskCategories(),
      ]);
      setTasks(taskRows);
      setProjects(projectRows);
      setCategories(categoryRows);
    } catch {
      Alert.alert('Storage unavailable', 'FocusFlow could not open its local task database.');
    }
  }, [query, statusFilter, priorityFilter, categoryFilter, projectFilter]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const add = async () => {
    if (!title.trim() || busy) return;
    let dueAt: string | null = null;
    if (dueInput.trim()) {
      const parsed = parseLocalDateInput(dueInput.trim(), 23, 59);
      if (!parsed) {
        Alert.alert('Invalid due date', 'Enter a real calendar date in YYYY-MM-DD format.');
        return;
      }
      dueAt = parsed.toISOString();
    }
    setBusy(true);
    try {
      if (editingId) {
        await updateTask(editingId, title, priority, projectId, dueAt, notes, category, status);
      } else {
        await createTask(title, priority, projectId, dueAt, notes, category, status);
      }
      setTitle('');
      setDueInput('');
      setNotes('');
      setStatus('not_started');
      setEditingId(null);
      await refresh();
    } catch (error) {
      Alert.alert(
        editingId ? 'Could not update task' : 'Could not add task',
        error instanceof Error ? error.message : 'Try again.'
      );
    } finally {
      setBusy(false);
    }
  };

  const edit = (task: Task) => {
    setEditingId(task.id);
    setTitle(task.title);
    setCategory(task.category);
    setPriority(task.priority);
    setStatus(task.status);
    setProjectId(task.projectId);
    setDueInput(task.dueAt ? toLocalDateKey(new Date(task.dueAt)) : '');
    setNotes(task.notes);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setTitle('');
    setDueInput('');
    setNotes('');
    setProjectId(null);
    setPriority('medium');
    setStatus('not_started');
    setCategory('Personal');
  };

  const addProject = async () => {
    try {
      if (editingProjectId) await updateProject(editingProjectId, projectName, projectColor);
      else await createProject(projectName, projectColor);
      setProjectName('');
      setProjectColor(projectColors[0]);
      setEditingProjectId(null);
      await refresh();
    } catch (error) {
      Alert.alert(
        editingProjectId ? 'Could not save project' : 'Could not add project',
        error instanceof Error ? error.message : 'Try again.'
      );
    }
  };

  const editProject = (project: Project) => {
    setEditingProjectId(project.id);
    setProjectName(project.name);
    setProjectColor(project.color);
  };

  const removeProject = (project: Project) =>
    Alert.alert('Delete project?', `Tasks in “${project.name}” will stay and become unassigned.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteProject(project.id);
          if (projectId === project.id) setProjectId(null);
          if (projectFilter === project.id) setProjectFilter('all');
          await refresh();
        },
      },
    ]);

  const toggle = async (task: Task) => {
    await toggleTask(task);
    await refresh();
  };

  const remove = (task: Task) =>
    Alert.alert('Delete task?', `“${task.title}” will be removed from this device.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteTask(task.id);
          await refresh();
        },
      },
    ]);

  const header = (
    <View>
      <View style={styles.header}>
        <BrandLockup style={styles.brand} />
        <Text style={[styles.kicker, { color: c.accentText }]}>MAKE ROOM FOR WHAT MATTERS</Text>
        <Text style={[styles.heading, { color: c.text }]}>Tasks</Text>
        <Text style={[styles.sub, { color: c.textMuted }]}>Saved privately on this device. Tap a task to edit or update its status.</Text>
      </View>

      <View style={[styles.form, { backgroundColor: c.surface, borderColor: c.border }]}>
        <TextInput
          value={title}
          onChangeText={setTitle}
          onSubmitEditing={() => void add()}
          placeholder={editingId ? 'Edit task title' : 'What needs to get done?'}
          placeholderTextColor={c.textMuted}
          style={[styles.input, { color: c.text }]}
          returnKeyType="done"
          accessibilityLabel="Task title"
        />
        <TextInput
          value={notes}
          onChangeText={setNotes}
          placeholder="Description (optional)"
          placeholderTextColor={c.textMuted}
          style={[styles.notesInput, { color: c.textSecondary }]}
          multiline
        />
        <View style={styles.inlineInputs}>
          <TextInput
            value={category}
            onChangeText={setCategory}
            placeholder="Category (e.g. Work)"
            placeholderTextColor={c.textMuted}
            style={[styles.smallInput, { backgroundColor: c.bg, color: c.text }]}
          />
          <TextInput
            value={dueInput}
            onChangeText={setDueInput}
            placeholder="Due YYYY-MM-DD"
            placeholderTextColor={c.textMuted}
            style={[styles.smallInput, { backgroundColor: c.bg, color: c.text }]}
          />
        </View>

        <View style={styles.formBottom}>
          <View style={styles.priorityRow}>
            {priorities.map((value) => {
              const active = value === priority;
              return (
                <Pressable
                  key={value}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active }}
                  onPress={() => setPriority(value)}
                  style={[styles.priority, { backgroundColor: active ? c.accentSoft : c.bg }]}
                >
                  <Text style={[styles.priorityText, { color: active ? c.accentText : c.textMuted, fontWeight: active ? '700' : '500' }]}>
                    {value}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Pressable
            onPress={() => void add()}
            disabled={!title.trim() || busy}
            style={[styles.add, { backgroundColor: c.accent, opacity: !title.trim() || busy ? 0.45 : 1 }]}
          >
            <Text style={styles.addText}>{busy ? '…' : editingId ? 'Save' : '+ Add'}</Text>
          </Pressable>
        </View>

        {editingId ? (
          <View style={styles.statusRow}>
            {statuses.map((item) => {
              const active = item.value === status;
              return (
                <Pressable
                  key={item.value}
                  onPress={() => setStatus(item.value)}
                  style={[styles.priority, { backgroundColor: active ? c.accentSoft : c.bg }]}
                >
                  <Text style={[styles.priorityText, { color: active ? c.accentText : c.textMuted, fontWeight: active ? '700' : '500' }]}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        {projects.length > 0 ? (
          <View style={styles.projectPicker}>
            <Pressable
              onPress={() => setProjectId(null)}
              style={[styles.projectPill, { backgroundColor: projectId === null ? c.accentSoft : c.bg }]}
            >
              <Text style={[styles.projectPillText, { color: projectId === null ? c.accentText : c.textMuted, fontWeight: projectId === null ? '700' : '500' }]}>
                No project
              </Text>
            </Pressable>
            {projects.map((project) => {
              const active = projectId === project.id;
              return (
                <Pressable
                  key={project.id}
                  onPress={() => setProjectId(project.id)}
                  style={[styles.projectPill, { backgroundColor: active ? c.accentSoft : c.bg }]}
                >
                  <Text style={[styles.projectPillText, { color: active ? c.accentText : c.textMuted, fontWeight: active ? '700' : '500' }]}>
                    {project.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        {editingId ? (
          <Pressable onPress={cancelEdit} style={styles.cancelEdit}>
            <Text style={[styles.cancelText, { color: c.textMuted }]}>Cancel editing</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={[styles.projectCreate, { backgroundColor: c.surface, borderColor: c.border }]}>
        <TextInput
          value={projectName}
          onChangeText={setProjectName}
          placeholder={editingProjectId ? 'Edit project name' : 'New project name'}
          placeholderTextColor={c.textMuted}
          style={[styles.projectInput, { color: c.text }]}
        />
        <Pressable onPress={() => void addProject()} disabled={!projectName.trim()}>
          <Text style={[styles.projectAdd, { color: c.accentText, opacity: !projectName.trim() ? 0.45 : 1 }]}>
            {editingProjectId ? 'Save' : '+ Project'}
          </Text>
        </Pressable>
        {editingProjectId ? (
          <Pressable
            onPress={() => {
              setEditingProjectId(null);
              setProjectName('');
              setProjectColor(projectColors[0]);
            }}
            style={{ marginLeft: 8 }}
          >
            <Text style={[styles.cancelText, { color: c.textMuted }]}>Cancel</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={styles.projectColors}>
        {projectColors.map((color) => (
          <Pressable
            key={color}
            accessibilityRole="radio"
            accessibilityLabel={`Project color ${color}`}
            accessibilityState={{ selected: projectColor === color }}
            onPress={() => setProjectColor(color)}
            style={[
              styles.projectColor,
              { backgroundColor: color },
              projectColor === color && { borderWidth: 2, borderColor: c.text, transform: [{ scale: 1.15 }] },
            ]}
          />
        ))}
      </View>

      {projects.length ? (
        <View style={styles.projectList}>
          {projects.map((project) => (
            <View key={project.id} style={[styles.projectChip, { backgroundColor: c.surfaceMuted }]}>
              <View style={[styles.projectDot, { backgroundColor: project.color }]} />
              <Text style={[styles.projectChipText, { color: c.textSecondary }]}>
                {project.name} · {project.completedCount}/{project.taskCount}
              </Text>
              <Pressable accessibilityLabel={`Edit project ${project.name}`} onPress={() => editProject(project)}>
                <Text style={[styles.projectAction, { color: c.textMuted }]}>✎</Text>
              </Pressable>
              <Pressable accessibilityLabel={`Delete project ${project.name}`} onPress={() => removeProject(project)}>
                <Text style={[styles.projectAction, { color: c.textMuted }]}>×</Text>
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}

      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Search tasks, descriptions, projects"
        placeholderTextColor={c.textMuted}
        style={[styles.searchInput, { backgroundColor: c.surface, borderColor: c.border, color: c.text }]}
      />
      <FilterRow
        label="Status"
        selected={statusFilter}
        values={['all', 'open', 'in_progress', 'completed', 'cancelled']}
        labels={{ all: 'All', open: 'Open', in_progress: 'In progress', completed: 'Completed', cancelled: 'Cancelled' }}
        onSelect={(value) => setStatusFilter(value as typeof statusFilter)}
      />
      <FilterRow
        label="Priority"
        selected={priorityFilter}
        values={['all', 'low', 'medium', 'high', 'urgent']}
        onSelect={(value) => setPriorityFilter(value as TaskPriority | 'all')}
      />
      {categories.length ? (
        <FilterRow label="Category" selected={categoryFilter} values={['all', ...categories]} onSelect={setCategoryFilter} />
      ) : null}
      {projects.length ? (
        <FilterRow
          label="Project"
          selected={projectFilter}
          values={['all', 'unassigned', ...projects.map((p) => p.id)]}
          labels={{ all: 'All', unassigned: 'No project', ...Object.fromEntries(projects.map((p) => [p.id, p.name])) }}
          onSelect={setProjectFilter}
        />
      ) : null}

      <View style={styles.listHeading}>
        <Text style={[styles.listTitle, { color: c.text }]}>Your list</Text>
        <Text style={[styles.count, { color: c.textMuted }]}>{tasks.length} shown</Text>
      </View>
    </View>
  );

  return (
    <KeyboardAvoidingView style={[styles.page, { backgroundColor: c.bg }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <FlatList
        data={tasks}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={header}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={[styles.emptyMark, { color: c.accentText, backgroundColor: c.accentSoft }]}>✓</Text>
            <Text style={[styles.emptyTitle, { color: c.text }]}>
              {query || statusFilter !== 'all' || priorityFilter !== 'all' || categoryFilter !== 'all' || projectFilter !== 'all'
                ? 'No tasks match these filters'
                : 'A clear list is a good place to start'}
            </Text>
            <Text style={[styles.emptyBody, { color: c.textMuted }]}>Adjust your filters or add a task above.</Text>
          </View>
        }
        renderItem={({ item }) => {
          const isOverdue = !item.completed && item.status !== 'cancelled' && item.dueAt && new Date(item.dueAt).getTime() < Date.now();
          const statusNote = item.status === 'in_progress' ? ' · in progress' : item.status === 'cancelled' ? ' · cancelled' : '';
          return (
            <View style={[styles.task, { backgroundColor: c.surface, borderColor: c.border }]}>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: item.completed }}
                onPress={() => void toggle(item)}
                style={[
                  styles.check,
                  { borderColor: item.completed ? c.accent : c.border, backgroundColor: item.completed ? c.accent : 'transparent' },
                ]}
              >
                <Text style={styles.checkText}>{item.completed ? '✓' : ''}</Text>
              </Pressable>
              <Pressable style={styles.taskBody} onPress={() => edit(item)}>
                <Text
                  style={[
                    styles.taskTitle,
                    { color: item.completed || item.status === 'cancelled' ? c.textMuted : c.text },
                    (item.completed || item.status === 'cancelled') && styles.done,
                  ]}
                >
                  {item.title}
                </Text>
                <Text style={[styles.taskMeta, { color: isOverdue ? c.danger : c.textMuted }]}>
                  {item.category} · {item.priority}
                  {statusNote}
                  {item.projectName ? ` · ${item.projectName}` : ''}
                  {item.dueAt ? ` · due ${new Date(item.dueAt).toLocaleDateString()}${isOverdue ? ' (overdue)' : ''}` : ''}
                </Text>
              </Pressable>
              <Pressable accessibilityLabel={`Delete ${item.title}`} onPress={() => remove(item)} style={styles.delete}>
                <Text style={[styles.deleteText, { color: c.textMuted }]}>×</Text>
              </Pressable>
            </View>
          );
        }}
      />
    </KeyboardAvoidingView>
  );
}

function FilterRow({
  label,
  values,
  selected,
  onSelect,
  labels = {},
}: {
  label: string;
  values: string[];
  selected: string;
  onSelect: (value: string) => void;
  labels?: Record<string, string>;
}) {
  const c = useThemeColors();
  return (
    <View style={{ marginTop: 7 }}>
      <Text style={{ color: c.textMuted, fontSize: 10, fontWeight: '700', marginLeft: 20, marginBottom: 4 }}>
        {label}
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 18, gap: 6 }}>
        {values.map((value) => {
          const active = selected === value;
          return (
            <Pressable
              key={value}
              onPress={() => onSelect(value)}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: 8,
                backgroundColor: active ? c.accentSoft : c.surface,
                borderWidth: 1,
                borderColor: active ? c.accentSoft : c.border,
              }}
            >
              <Text
                style={{
                  color: active ? c.accentText : c.textMuted,
                  fontSize: 11,
                  fontWeight: active ? '700' : '500',
                  textTransform: 'capitalize',
                }}
              >
                {labels[value] ?? value}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  listContent: { paddingBottom: 40 },
  header: { width: '100%', maxWidth: 980, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 14 },
  brand: { fontSize: 17, fontWeight: '800', marginBottom: 16 },
  kicker: { fontSize: 10, fontWeight: '800', letterSpacing: 1.1 },
  heading: { fontSize: 29, fontWeight: '700', marginTop: 4 },
  sub: { fontSize: 12, marginTop: 4 },
  form: { marginHorizontal: 18, marginTop: 16, padding: 14, borderWidth: 1, borderRadius: 16 },
  input: { fontSize: 15, paddingHorizontal: 2, paddingVertical: 6, fontWeight: '500' },
  notesInput: { fontSize: 12, minHeight: 32, paddingHorizontal: 2, paddingVertical: 4 },
  inlineInputs: { flexDirection: 'row', gap: 8, marginTop: 6 },
  smallInput: { flex: 1, borderRadius: 9, paddingHorizontal: 10, paddingVertical: 8, fontSize: 12 },
  formBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10, gap: 8 },
  priorityRow: { flexDirection: 'row', gap: 5, flexWrap: 'wrap', flex: 1 },
  statusRow: { flexDirection: 'row', gap: 5, flexWrap: 'wrap', marginTop: 8 },
  priority: { borderRadius: 8, paddingHorizontal: 9, paddingVertical: 6 },
  priorityText: { fontSize: 11, textTransform: 'capitalize' },
  add: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10 },
  addText: { color: 'white', fontSize: 12, fontWeight: '700' },
  projectPicker: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  projectPill: { paddingHorizontal: 9, paddingVertical: 6, borderRadius: 8 },
  projectPillText: { fontSize: 11 },
  cancelEdit: { alignSelf: 'flex-start', paddingTop: 8 },
  cancelText: { fontSize: 11 },
  projectCreate: { marginHorizontal: 18, marginTop: 10, flexDirection: 'row', alignItems: 'center', borderRadius: 12, borderWidth: 1, paddingHorizontal: 11 },
  projectInput: { flex: 1, paddingVertical: 9, fontSize: 12 },
  projectAdd: { fontSize: 11, fontWeight: '700', paddingVertical: 8 },
  projectColors: { flexDirection: 'row', gap: 8, paddingHorizontal: 20, paddingTop: 9 },
  projectColor: { width: 18, height: 18, borderRadius: 9 },
  projectList: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 18, gap: 6, marginTop: 8 },
  projectChip: { borderRadius: 8, paddingLeft: 8, paddingRight: 4, paddingVertical: 3, flexDirection: 'row', alignItems: 'center' },
  projectDot: { width: 7, height: 7, borderRadius: 4, marginRight: 6 },
  projectChipText: { fontSize: 11 },
  projectAction: { fontSize: 14, paddingHorizontal: 4, paddingVertical: 2 },
  searchInput: { borderWidth: 1, borderRadius: 11, marginHorizontal: 18, marginTop: 12, paddingHorizontal: 12, paddingVertical: 9, fontSize: 12 },
  listHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginHorizontal: 20, marginTop: 20, marginBottom: 9 },
  listTitle: { fontSize: 16, fontWeight: '700' },
  count: { fontSize: 12 },
  task: { width: '100%', maxWidth: 940, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 13, marginBottom: 10 },
  check: { width: 24, height: 24, borderRadius: 8, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  checkText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  taskBody: { flex: 1, marginLeft: 11 },
  taskTitle: { fontSize: 14, fontWeight: '600' },
  done: { textDecorationLine: 'line-through' },
  taskMeta: { fontSize: 11, marginTop: 3 },
  delete: { paddingHorizontal: 6, paddingVertical: 3 },
  deleteText: { fontSize: 22 },
  empty: { marginHorizontal: 26, alignItems: 'center', paddingVertical: 36 },
  emptyMark: { borderRadius: 18, overflow: 'hidden', padding: 11, fontSize: 18, fontWeight: '700' },
  emptyTitle: { fontWeight: '700', fontSize: 14, textAlign: 'center', marginTop: 12 },
  emptyBody: { fontSize: 12, textAlign: 'center', marginTop: 5 },
});
