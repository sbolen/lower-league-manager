import type { DatabaseSync } from "node:sqlite";

/**
 * Minimal D1Database adapter over Node's built-in SQLite for integration tests.
 * Supports the statement subset used by the application: bind, first, all, run,
 * and batch (executed inside a transaction).
 */
export function createTestD1(db: DatabaseSync): D1Database {
  function statement(sql: string, params: unknown[] = []): unknown {
    return {
      bind(...nextParams: unknown[]) {
        return statement(sql, nextParams);
      },
      async first<T>() {
        const row = db.prepare(sql).get(...(params as never[])) as T | undefined;
        return row ?? null;
      },
      async all<T>() {
        const results = db.prepare(sql).all(...(params as never[])) as T[];
        return { results, success: true, meta: {} };
      },
      async run() {
        const result = db.prepare(sql).run(...(params as never[]));
        return {
          results: [],
          success: true,
          meta: {
            last_row_id: Number(result.lastInsertRowid),
            changes: Number(result.changes),
          },
        };
      },
    };
  }

  return {
    prepare(sql: string) {
      return statement(sql);
    },
    async batch(statements: Array<{ run?: () => Promise<unknown>; all?: () => Promise<unknown> }>) {
      db.exec("BEGIN");
      try {
        const results: unknown[] = [];
        for (const entry of statements) {
          if (typeof entry.run === "function") {
            results.push(await entry.run());
          }
        }
        db.exec("COMMIT");
        return results;
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
    },
  } as unknown as D1Database;
}
