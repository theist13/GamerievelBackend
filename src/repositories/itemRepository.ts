// src/repositories/itemsRepository.ts
import { query } from "../db/index.js";

export type Item = {
  code: string;
  name: string;
  rarity: number;
  item_type: string;
};

export async function listAllItems(): Promise<Item[]> {
  const rows = await query<Item>(
    `SELECT id, code, name, rarity, item_type
     FROM items
     ORDER BY id ASC`
  );
  return rows;
}

export async function getRaritiesByItemIds(ids: number[]): Promise<Map<number, number>> {
  if (!ids.length) return new Map();
  const placeholders = ids.map(() => "?").join(",");
  const rows = await query<{ id: number; rarity: number }>(
    `SELECT id, rarity FROM items WHERE id IN (${placeholders})`,
    ids
  );
  const m = new Map<number, number>();
  for (const r of rows) m.set(r.id, r.rarity);
  return m;
}
