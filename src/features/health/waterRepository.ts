import * as SQLite from 'expo-sqlite';
import { initializeLocalDatabase } from '@/src/database/localDatabase';
import { generateId } from '@/src/utils/id';
import { addDays, localDayBounds, startOfLocalDay, toLocalDateKey } from '@/src/utils/date';

export type WaterLog = { id: string; amountMl: number; consumedAt: string };
export type WaterDaySummary = { localDate: string; label: string; totalMl: number };

export async function getWaterToday() {
  const database = await initializeLocalDatabase();
  const [start, end] = localDayBounds(new Date());
  const row = await database.getFirstAsync<{ total: number }>(
    'SELECT COALESCE(SUM(amount_ml),0) AS total FROM water_logs WHERE consumed_at>=? AND consumed_at<?',
    start,
    end
  );
  const setting = await database.getFirstAsync<{ value: string }>(
    "SELECT value FROM local_settings WHERE key='water_target_ml'"
  );
  const logs = await database.getAllAsync<{ id: string; amount_ml: number; consumed_at: string }>(
    'SELECT id,amount_ml,consumed_at FROM water_logs WHERE consumed_at>=? AND consumed_at<? ORDER BY consumed_at DESC',
    start,
    end
  );
  return {
    totalMl: row?.total ?? 0,
    targetMl: Number(setting?.value ?? '2000'),
    logs: logs.map((x) => ({ id: x.id, amountMl: x.amount_ml, consumedAt: x.consumed_at })),
  };
}

export async function getWaterHistory(days = 7): Promise<WaterDaySummary[]> {
  const database = await initializeLocalDatabase();
  const today = startOfLocalDay(new Date());
  const from = addDays(today, -(days - 1));
  const to = addDays(today, 1);
  const rows = await database.getAllAsync<{ amount_ml: number; consumed_at: string }>(
    'SELECT amount_ml,consumed_at FROM water_logs WHERE consumed_at>=? AND consumed_at<?',
    from.toISOString(),
    to.toISOString()
  );
  const totals = new Map<string, number>();
  for (const row of rows) {
    const key = toLocalDateKey(new Date(row.consumed_at));
    totals.set(key, (totals.get(key) ?? 0) + row.amount_ml);
  }
  const result: WaterDaySummary[] = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = addDays(today, -i);
    const key = toLocalDateKey(d);
    result.push({
      localDate: key,
      label: d.toLocaleDateString([], { weekday: 'short' }),
      totalMl: totals.get(key) ?? 0,
    });
  }
  return result;
}

export async function addWater(amountMl: number) {
  if (!Number.isInteger(amountMl) || amountMl < 1 || amountMl > 5000) {
    throw new Error('Choose a quantity from 1 to 5000 ml.');
  }
  const database: SQLite.SQLiteDatabase = await initializeLocalDatabase();
  await database.runAsync(
    'INSERT INTO water_logs(id,amount_ml,consumed_at) VALUES(?,?,?)',
    generateId(),
    amountMl,
    new Date().toISOString()
  );
}

export async function setWaterTarget(amountMl: number) {
  if (!Number.isInteger(amountMl) || amountMl < 250 || amountMl > 10000) {
    throw new Error('Target must be between 250 and 10000 ml.');
  }
  const database: SQLite.SQLiteDatabase = await initializeLocalDatabase();
  await database.runAsync(
    "INSERT INTO local_settings(key,value) VALUES('water_target_ml',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
    String(amountMl)
  );
}

export async function deleteWater(id: string) {
  const database = await initializeLocalDatabase();
  await database.runAsync('DELETE FROM water_logs WHERE id=?', id);
}
