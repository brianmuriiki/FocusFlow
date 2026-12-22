import { initializeLocalDatabase } from '@/src/database/localDatabase';
import { generateId } from '@/src/utils/id';

export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';
export type TaskStatus = 'not_started' | 'in_progress' | 'completed' | 'cancelled';

export type Task = {
  id: string;
  title: string;
  notes: string;
  category: string;
  priority: TaskPriority;
  status: TaskStatus;
  dueAt: string | null;
  projectId: string | null;
  projectName: string | null;
  completed: boolean;
  createdAt: string;
};

export type Project = { id: string; name: string; color: string; taskCount: number; completedCount: number };
export type TaskFilters = {
  query?: string;
  status?: 'all' | 'open' | 'completed' | TaskStatus;
  priority?: TaskPriority | 'all';
  category?: string;
  project?: 'all' | 'unassigned' | string;
};

export async function listTasks(filters: TaskFilters = {}): Promise<Task[]> {
  const db = await initializeLocalDatabase();
  const clauses: string[] = [];
  const params: (string | number)[] = [];
  if (filters.query?.trim()) {
    const term = `%${filters.query.trim()}%`;
    clauses.push('(t.title LIKE ? OR t.notes LIKE ? OR t.category LIKE ? OR p.name LIKE ?)');
    params.push(term, term, term, term);
  }
  if (filters.status === 'open') clauses.push("t.completed=0 AND t.status<>'cancelled'");
  else if (filters.status === 'completed') clauses.push('t.completed=1');
  else if (filters.status && filters.status !== 'all') {
    clauses.push('t.status=?');
    params.push(filters.status);
  }
  if (filters.priority && filters.priority !== 'all') {
    clauses.push('t.priority=?');
    params.push(filters.priority);
  }
  if (filters.category && filters.category !== 'all') {
    clauses.push('t.category=?');
    params.push(filters.category);
  }
  if (filters.project === 'unassigned') clauses.push('t.project_id IS NULL');
  else if (filters.project && filters.project !== 'all') {
    clauses.push('t.project_id=?');
    params.push(filters.project);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = await db.getAllAsync<{
    id: string;
    title: string;
    notes: string;
    category: string;
    priority: TaskPriority;
    status: TaskStatus;
    due_at: string | null;
    project_id: string | null;
    project_name: string | null;
    completed: number;
    created_at: string;
  }>(
    `SELECT t.id,t.title,t.notes,t.category,t.priority,t.status,t.due_at,t.project_id,p.name project_name,t.completed,t.created_at
     FROM tasks t LEFT JOIN projects p ON p.id=t.project_id ${where}
     ORDER BY t.completed ASC,
       CASE t.status WHEN 'cancelled' THEN 1 ELSE 0 END,
       CASE t.priority WHEN 'urgent' THEN 0 WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END,
       t.due_at IS NULL, t.due_at, t.created_at DESC
     LIMIT 500`,
    ...params
  );
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    notes: row.notes,
    category: row.category,
    priority: row.priority,
    status: row.status ?? (row.completed === 1 ? 'completed' : 'not_started'),
    dueAt: row.due_at,
    projectId: row.project_id,
    projectName: row.project_name,
    completed: row.completed === 1,
    createdAt: row.created_at,
  }));
}

export async function createTask(
  title: string,
  priority: TaskPriority = 'medium',
  projectId: string | null = null,
  dueAt: string | null = null,
  notes = '',
  category = 'Personal',
  status: TaskStatus = 'not_started'
) {
  const cleanTitle = title.trim();
  if (!cleanTitle) throw new Error('Enter a task title.');
  const db = await initializeLocalDatabase();
  const now = new Date().toISOString();
  const completed = status === 'completed' ? 1 : 0;
  await db.runAsync(
    'INSERT INTO tasks(id,title,priority,status,completed,project_id,due_at,notes,category,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)',
    generateId(),
    cleanTitle,
    priority,
    status,
    completed,
    projectId,
    dueAt,
    notes.trim(),
    category.trim() || 'Personal',
    now,
    now
  );
}

export async function updateTask(
  id: string,
  title: string,
  priority: TaskPriority,
  projectId: string | null,
  dueAt: string | null,
  notes = '',
  category = 'Personal',
  status?: TaskStatus
) {
  const cleanTitle = title.trim();
  if (!cleanTitle) throw new Error('Enter a task title.');
  const db = await initializeLocalDatabase();
  if (status) {
    await db.runAsync(
      'UPDATE tasks SET title=?,priority=?,status=?,completed=?,project_id=?,due_at=?,notes=?,category=?,updated_at=? WHERE id=?',
      cleanTitle,
      priority,
      status,
      status === 'completed' ? 1 : 0,
      projectId,
      dueAt,
      notes.trim(),
      category.trim() || 'Personal',
      new Date().toISOString(),
      id
    );
  } else {
    await db.runAsync(
      'UPDATE tasks SET title=?,priority=?,project_id=?,due_at=?,notes=?,category=?,updated_at=? WHERE id=?',
      cleanTitle,
      priority,
      projectId,
      dueAt,
      notes.trim(),
      category.trim() || 'Personal',
      new Date().toISOString(),
      id
    );
  }
}

export async function toggleTask(task: Task) {
  const db = await initializeLocalDatabase();
  const nextCompleted = task.completed ? 0 : 1;
  const nextStatus: TaskStatus = nextCompleted === 1 ? 'completed' : 'not_started';
  await db.runAsync(
    'UPDATE tasks SET completed=?,status=?,updated_at=? WHERE id=?',
    nextCompleted,
    nextStatus,
    new Date().toISOString(),
    task.id
  );
}

export async function deleteTask(id: string) {
  const db = await initializeLocalDatabase();
  await db.runAsync('DELETE FROM tasks WHERE id=?', id);
}

export async function getTaskSummary() {
  const db = await initializeLocalDatabase();
  const row = await db.getFirstAsync<{ total: number; completed: number }>(
    'SELECT COUNT(*) AS total,COALESCE(SUM(completed),0) AS completed FROM tasks'
  );
  return { total: row?.total ?? 0, completed: row?.completed ?? 0 };
}

export async function listUpcomingTasks(limit = 4): Promise<Task[]> {
  const db = await initializeLocalDatabase();
  const rows = await db.getAllAsync<{
    id: string;
    title: string;
    notes: string;
    category: string;
    priority: TaskPriority;
    status: TaskStatus;
    due_at: string | null;
    project_id: string | null;
    project_name: string | null;
    completed: number;
    created_at: string;
  }>(
    `SELECT t.id,t.title,t.notes,t.category,t.priority,t.status,t.due_at,t.project_id,p.name project_name,t.completed,t.created_at
     FROM tasks t LEFT JOIN projects p ON p.id=t.project_id
     WHERE t.completed=0 AND t.status<>'cancelled' AND t.due_at IS NOT NULL
     ORDER BY t.due_at ASC LIMIT ?`,
    limit
  );
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    notes: row.notes,
    category: row.category,
    priority: row.priority,
    status: row.status ?? 'not_started',
    dueAt: row.due_at,
    projectId: row.project_id,
    projectName: row.project_name,
    completed: row.completed === 1,
    createdAt: row.created_at,
  }));
}

export async function listProjects(): Promise<Project[]> {
  const db = await initializeLocalDatabase();
  const rows = await db.getAllAsync<{
    id: string;
    name: string;
    color: string;
    task_count: number;
    completed_count: number;
  }>(
    'SELECT p.id,p.name,p.color,COUNT(t.id) task_count,COALESCE(SUM(t.completed),0) completed_count FROM projects p LEFT JOIN tasks t ON t.project_id=p.id GROUP BY p.id ORDER BY p.created_at'
  );
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    color: row.color,
    taskCount: row.task_count,
    completedCount: row.completed_count,
  }));
}

export async function listTaskCategories(): Promise<string[]> {
  const db = await initializeLocalDatabase();
  const rows = await db.getAllAsync<{ category: string }>(
    'SELECT DISTINCT category FROM tasks ORDER BY category LIMIT 100'
  );
  return rows.map((row) => row.category);
}

export async function createProject(name: string, color = '#16856A') {
  const cleanName = name.trim();
  if (!cleanName) throw new Error('Enter a project name.');
  const db = await initializeLocalDatabase();
  await db.runAsync(
    'INSERT INTO projects(id,name,color,created_at) VALUES(?,?,?,?)',
    generateId(),
    cleanName,
    color,
    new Date().toISOString()
  );
}

export async function updateProject(id: string, name: string, color: string) {
  const cleanName = name.trim();
  if (!cleanName) throw new Error('Enter a project name.');
  const db = await initializeLocalDatabase();
  await db.runAsync('UPDATE projects SET name=?,color=? WHERE id=?', cleanName, color, id);
}

export async function deleteProject(id: string) {
  const db = await initializeLocalDatabase();
  await db.runAsync('DELETE FROM projects WHERE id=?', id);
}
