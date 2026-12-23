import fs from 'node:fs';
import path from 'node:path';
import initSqlJs, { type Database, type SqlValue } from 'sql.js';
import type { DB, DBResult, Statement } from '@/lib/repository';

const DATA_ROOT = path.resolve(process.cwd(), '.estudapro-local');
const DB_DIR = path.join(DATA_ROOT, 'database');
const DB_PATH = path.join(DB_DIR, 'estudapro.db');
const MIGRATIONS_DIR = path.resolve(process.cwd(), 'drizzle');

function toSqlValue(value: unknown): SqlValue {
  if (value === undefined || value === null) return null;
  if (typeof value === 'boolean') return value ? 1 : 0;
  if (typeof value === 'number' || typeof value === 'string') return value;
  if (value instanceof Uint8Array) return value;
  return JSON.stringify(value);
}

class LocalStatement implements Statement {
  private values: unknown[] = [];

  constructor(
    private readonly db: Database,
    private readonly sql: string,
    private readonly onWrite: () => void,
    private readonly inTransaction: () => boolean,
  ) {}

  bind(...values: unknown[]): Statement {
    const next = new LocalStatement(this.db, this.sql, this.onWrite, this.inTransaction);
    next.values = values;
    return next;
  }

  private execQuery<T = Record<string, unknown>>(): T[] {
    const stmt = this.db.prepare(this.sql);
    try {
      stmt.bind(this.values.map(toSqlValue));
      const rows: T[] = [];
      while (stmt.step()) {
        rows.push(stmt.getAsObject() as unknown as T);
      }
      return rows;
    } finally {
      stmt.free();
    }
  }

  async all<T = Record<string, unknown>>(): Promise<{ results: T[] }> {
    return { results: this.execQuery<T>() };
  }

  async first<T = Record<string, unknown>>(): Promise<T | null> {
    const rows = this.execQuery<T>();
    return rows.length > 0 ? rows[0] : null;
  }

  async run(): Promise<DBResult> {
    const returnsRows = /^\s*(select|pragma|with)\b/i.test(this.sql) || /\breturning\b/i.test(this.sql);
    let results: Record<string, unknown>[] | undefined;
    if (returnsRows) {
      results = this.execQuery<Record<string, unknown>>();
    } else {
      this.db.run(this.sql, this.values.map(toSqlValue));
    }
    const changes = this.db.getRowsModified();
    if (!this.inTransaction() && !/^\s*select\b/i.test(this.sql)) {
      this.onWrite();
    }
    return { results, meta: { changes } };
  }
}

export class LocalSqliteDB implements DB {
  private txDepth = 0;

  constructor(
    private readonly db: Database,
    private readonly filePath: string,
  ) {}

  private persist() {
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    const bytes = this.db.export();
    const tmp = `${this.filePath}.tmp`;
    fs.writeFileSync(tmp, bytes);
    fs.renameSync(tmp, this.filePath);
  }

  prepare(sql: string): Statement {
    return new LocalStatement(
      this.db,
      sql,
      () => this.persist(),
      () => this.txDepth > 0,
    );
  }

  async batch(statements: Statement[]): Promise<DBResult[]> {
    const isOuter = this.txDepth === 0;
    if (isOuter) this.db.run('BEGIN TRANSACTION');
    this.txDepth++;
    try {
      const results: DBResult[] = [];
      for (const s of statements) {
        results.push(await s.run());
      }
      this.txDepth--;
      if (isOuter) {
        this.db.run('COMMIT');
        this.persist();
      }
      return results;
    } catch (error) {
      this.txDepth--;
      if (isOuter) {
        try {
          this.db.run('ROLLBACK');
        } catch {
          // ignore rollback errors
        }
      }
      throw error;
    }
  }
}

function runMigrations(db: Database) {
  db.run(`
    CREATE TABLE IF NOT EXISTS _local_migrations (
      tag TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL
    )
  `);
  const journalPath = path.join(MIGRATIONS_DIR, 'meta', '_journal.json');
  const journal = JSON.parse(fs.readFileSync(journalPath, 'utf8')) as {
    entries: Array<{ tag: string }>;
  };

  for (const entry of journal.entries) {
    const check = db.exec('SELECT 1 FROM _local_migrations WHERE tag = ?', [entry.tag]);
    if (check.length > 0 && check[0].values.length > 0) continue;

    const sqlPath = path.join(MIGRATIONS_DIR, `${entry.tag}.sql`);
    const raw = fs.readFileSync(sqlPath, 'utf8');
    const chunks = raw
      .split('--> statement-breakpoint')
      .map((s) => s.trim())
      .filter(Boolean);

    db.run('BEGIN TRANSACTION');
    try {
      for (const chunk of chunks) {
        db.run(chunk);
      }
      db.run('INSERT INTO _local_migrations (tag, applied_at) VALUES (?, ?)', [
        entry.tag,
        new Date().toISOString(),
      ]);
      db.run('COMMIT');
    } catch (err) {
      db.run('ROLLBACK');
      throw new Error(`Migration ${entry.tag} failed: ${(err as Error).message}`);
    }
  }
}

let cachedPromise: Promise<LocalSqliteDB> | null = null;

export function getLocalDatabase(): Promise<LocalSqliteDB> {
  if (!cachedPromise) {
    cachedPromise = (async () => {
      fs.mkdirSync(DB_DIR, { recursive: true });
      const SQL = await initSqlJs();
      const existing = fs.existsSync(DB_PATH) ? fs.readFileSync(DB_PATH) : undefined;
      const db = new SQL.Database(existing);
      db.run('PRAGMA foreign_keys = ON;');
      runMigrations(db);
      const wrapped = new LocalSqliteDB(db, DB_PATH);
      // Persist initial migrated schema to disk immediately
      fs.writeFileSync(DB_PATH, db.export());
      return wrapped;
    })();
  }
  return cachedPromise;
}

export function getLocalDataRoot(): string {
  return DATA_ROOT;
}
