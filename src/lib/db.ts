export async function dbAll<T>(db: D1Database, sql: string, ...params: unknown[]): Promise<T[]> {
  const statement = db.prepare(sql);
  const result = await (params.length > 0 ? statement.bind(...params) : statement).all<T>();
  return result.results ?? [];
}

export async function dbFirst<T>(
  db: D1Database,
  sql: string,
  ...params: unknown[]
): Promise<T | null> {
  const statement = db.prepare(sql);
  const row = await (params.length > 0 ? statement.bind(...params) : statement).first<T>();
  return row ?? null;
}

export async function dbRun(db: D1Database, sql: string, ...params: unknown[]): Promise<D1Result> {
  const statement = db.prepare(sql);
  return (params.length > 0 ? statement.bind(...params) : statement).run();
}
