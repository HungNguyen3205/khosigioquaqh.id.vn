// Gộp dữ liệu theo "bản mới hơn thắng" — cùng quy tắc với Apps Script (src/lib/appsScript.ts)
export interface Del {
  id: string;
  at: number;
}

export function mergeRecords<T extends { id: string; updatedAt: number }>(existing: T[], upserts: T[], deletes: Del[], replace = false): T[] {
  const rows = replace ? [] : existing.slice();
  const idx = new Map(rows.map((r, i) => [r.id, i]));
  for (const u of upserts) {
    const i = idx.get(u.id);
    if (i === undefined) {
      idx.set(u.id, rows.length);
      rows.push(u);
    } else if ((u.updatedAt || 0) >= (rows[i].updatedAt || 0)) {
      rows[i] = u;
    }
  }
  const del = new Map(deletes.map((d) => [d.id, d.at]));
  return rows.filter((r) => !(del.has(r.id) && (r.updatedAt || 0) <= (del.get(r.id) as number)));
}
