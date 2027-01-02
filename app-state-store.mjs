import { AsyncLocalStorage } from 'node:async_hooks';
import crypto from 'node:crypto';
import { eq, sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { jsonb, pgTable, text, timestamp } from 'drizzle-orm/pg-core';
import { Pool } from 'pg';

const STATE_ID = 'ska-certificate-studio';
const stateTable = pgTable('ska_app_state', {
  id: text('id').primaryKey(),
  data: jsonb('data').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

const pool = process.env.DATABASE_URL
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 1,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 5_000,
      allowExitOnIdle: true,
    })
  : null;
const database = pool ? drizzle(pool) : null;
export const requestState = new AsyncLocalStorage();
export const hasPersistentStore = Boolean(database);

export class StateConflictError extends Error {
  constructor() {
    super('Application state changed during this request. Please retry.');
    this.name = 'StateConflictError';
  }
}

function stripRevision(data) {
  const state = structuredClone(data);
  const revision = Number.parseInt(state._revision || '0', 10) || 0;
  delete state._revision;
  return { state, revision };
}

async function readStoredState() {
  const [row] = await database
    .select({ data: stateTable.data })
    .from(stateTable)
    .where(eq(stateTable.id, STATE_ID))
    .limit(1);
  return row ? stripRevision(row.data) : null;
}

export async function loadRequestState(loadSeedState, isHosted) {
  if (!database) {
    if (isHosted) throw new Error('Persistent storage is not configured.');
    return { state: loadSeedState(), revision: null, persistent: false };
  }

  let stored = await readStoredState();
  if (!stored) {
    const seed = loadSeedState();
    seed.secret = crypto.randomBytes(32).toString('hex');
    await database
      .insert(stateTable)
      .values({ id: STATE_ID, data: { ...seed, _revision: 0 } })
      .onConflictDoNothing({ target: stateTable.id });
    stored = await readStoredState();
  }

  if (!stored) throw new Error('Persistent application state could not be initialized.');
  return { ...stored, persistent: true };
}

export async function saveRequestState(context) {
  if (!context?.persistent) return null;

  const currentRevision = context.revision ?? 0;
  const nextRevision = currentRevision + 1;
  const nextData = { ...context.state, _revision: nextRevision };
  const [saved] = await database
    .insert(stateTable)
    .values({ id: STATE_ID, data: nextData })
    .onConflictDoUpdate({
      target: stateTable.id,
      set: { data: nextData, updatedAt: new Date() },
      setWhere: sql`COALESCE(${stateTable.data}->>'_revision', '0') = ${String(currentRevision)}`,
    })
    .returning({ id: stateTable.id });

  if (!saved) throw new StateConflictError();
  context.revision = nextRevision;
  return saved;
}
