import { initializeLocalDatabase } from '@/src/database/localDatabase';
import { generateId } from '@/src/utils/id';
import { parseLocalDateInput } from '@/src/utils/date';

export const GOAL_CATEGORIES = ['Productivity', 'Education', 'Fitness', 'Health', 'Nutrition', 'Personal development'] as const;
export type GoalCategory = typeof GOAL_CATEGORIES[number];
export type GoalMilestone = { id: string; title: string; completed: boolean };
export type Goal = {
  id: string;
  title: string;
  description: string;
  category: string;
  target: number;
  current: number;
  unit: string;
  startDate: string;
  targetDate: string | null;
  completed: boolean;
  milestones: GoalMilestone[];
};

export async function listGoals(): Promise<Goal[]> {
  const db = await initializeLocalDatabase();
  const rows = await db.getAllAsync<{
    id: string;
    title: string;
    description: string;
    category: string;
    target_value: number;
    current_value: number;
    unit: string;
    start_date: string;
    target_date: string | null;
    completed: number;
  }>(
    'SELECT id,title,description,category,target_value,current_value,unit,start_date,target_date,completed FROM goals ORDER BY completed ASC,COALESCE(target_date,created_at)'
  );
  const milestoneRows = await db.getAllAsync<{
    id: string;
    goal_id: string;
    title: string;
    completed: number;
  }>('SELECT id,goal_id,title,completed FROM goal_milestones ORDER BY rowid');
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    description: r.description,
    category: r.category,
    target: r.target_value,
    current: r.current_value,
    unit: r.unit,
    startDate: r.start_date,
    targetDate: r.target_date,
    completed: r.completed === 1,
    milestones: milestoneRows
      .filter((milestone) => milestone.goal_id === r.id)
      .map((milestone) => ({ id: milestone.id, title: milestone.title, completed: milestone.completed === 1 })),
  }));
}

export async function createGoal(input: {
  title: string;
  description: string;
  category: GoalCategory;
  target: number;
  unit: string;
  targetDate?: string;
}) {
  if (!input.title.trim()) throw new Error('Enter a goal title.');
  if (!Number.isFinite(input.target) || input.target <= 0) {
    throw new Error('The goal target must be greater than zero.');
  }
  let targetDateIso: string | null = null;
  if (input.targetDate?.trim()) {
    const parsed = parseLocalDateInput(input.targetDate.trim(), 23, 59);
    if (!parsed) throw new Error('Enter a real target date in YYYY-MM-DD format.');
    targetDateIso = parsed.toISOString();
  }
  const db = await initializeLocalDatabase();
  const now = new Date().toISOString();
  await db.runAsync(
    'INSERT INTO goals(id,title,description,category,target_value,current_value,unit,start_date,target_date,created_at) VALUES(?,?,?,?,?,0,?,?,?,?)',
    generateId(),
    input.title.trim(),
    input.description.trim(),
    input.category,
    input.target,
    input.unit.trim(),
    now,
    targetDateIso,
    now
  );
}

export async function setGoalProgress(goal: Goal, current: number) {
  if (!Number.isFinite(current) || current < 0) throw new Error('Progress must be zero or greater.');
  const db = await initializeLocalDatabase();
  const completed = current >= goal.target ? 1 : 0;
  await db.runAsync('UPDATE goals SET current_value=?,completed=? WHERE id=?', current, completed, goal.id);
}

export async function deleteGoal(id: string) {
  const db = await initializeLocalDatabase();
  await db.runAsync('DELETE FROM goals WHERE id=?', id);
}

export async function createMilestone(goalId: string, title: string) {
  const value = title.trim();
  if (!value) throw new Error('Enter a milestone.');
  const db = await initializeLocalDatabase();
  await db.runAsync('INSERT INTO goal_milestones(id,goal_id,title) VALUES(?,?,?)', generateId(), goalId, value);
}

export async function toggleMilestone(id: string, completed: boolean) {
  const db = await initializeLocalDatabase();
  await db.runAsync('UPDATE goal_milestones SET completed=? WHERE id=?', completed ? 0 : 1, id);
}

export async function deleteMilestone(id: string) {
  const db = await initializeLocalDatabase();
  await db.runAsync('DELETE FROM goal_milestones WHERE id=?', id);
}
