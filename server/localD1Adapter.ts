// Node.js 22 native SQLite adapter implementing the exact Cloudflare D1 interface
// Runs the identical non-destructive migration SQL from /migrations/0001_auth_rbac_schema.sql

import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import type { D1LikeDatabase, D1PreparedStatementLike } from '../shared/auth-core/types';

export class LocalSqliteD1Adapter implements D1LikeDatabase {
  private readonly db: DatabaseSync;

  constructor(dbFilePath: string, migrationFilePath: string) {
    const dir = path.dirname(dbFilePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    this.db = new DatabaseSync(dbFilePath);
    this.db.exec('PRAGMA journal_mode = WAL;');
    this.db.exec('PRAGMA foreign_keys = ON;');

    if (fs.existsSync(migrationFilePath)) {
      const sql = fs.readFileSync(migrationFilePath, 'utf-8');
      this.db.exec(sql);
    }
  }

  prepare(query: string): D1PreparedStatementLike {
    const db = this.db;
    let boundParams: SQLInputValue[] = [];

    const stmtWrapper: D1PreparedStatementLike = {
      bind(...values: unknown[]) {
        boundParams = values.map((v) => {
          if (v === undefined || v === null) return null;
          if (typeof v === 'boolean') return v ? 1 : 0;
          if (typeof v === 'number' || typeof v === 'string' || v instanceof Uint8Array) {
            return v;
          }
          return String(v);
        });
        return stmtWrapper;
      },
      async first<T = Record<string, unknown>>(): Promise<T | null> {
        const stmt = db.prepare(query);
        const row = stmt.get(...boundParams);
        return (row as T | undefined) ?? null;
      },
      async all<T = Record<string, unknown>>(): Promise<{ results: T[] }> {
        const stmt = db.prepare(query);
        const rows = stmt.all(...boundParams) as T[];
        return { results: rows };
      },
      async run(): Promise<{ success: boolean; meta?: { changes?: number } }> {
        const stmt = db.prepare(query);
        const info = stmt.run(...boundParams);
        return {
          success: true,
          meta: { changes: Number(info.changes ?? 0) },
        };
      },
    };

    return stmtWrapper;
  }

  async exec(query: string): Promise<void> {
    this.db.exec(query);
  }
}
