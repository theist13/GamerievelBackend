import { query } from "../db/index.js";
import { User } from "../types/User.js";

const MAX_GARANTEE = 20;

export async function findByUsername(username: string): Promise<User | null> {
  const rows = await query<User>(`SELECT * FROM users WHERE username = ? LIMIT 1`, [username]);
  return rows[0] ?? null;
}

export async function createUser(username: string): Promise<User> {
  const res = await query<any>(
    `INSERT INTO users (username, created_at, updated_at)
     VALUES (?, NOW(), NOW())`,
    [username]
  );
  const insertId = (res as any).insertId ?? res[0]?.insertId;
  const rows = await query<User>(`SELECT * FROM users WHERE id = ? LIMIT 1`, [insertId]);
  if (!rows[0]) throw new Error("failed to fetch created user");
  return rows[0];
}

export async function touchLogin(userId: number): Promise<void> {
  await query(`UPDATE users SET last_login_at = NOW(), updated_at = NOW() WHERE id = ?`, [userId]);
}

export async function getItemIdByCode(code: string): Promise<number | null> {
  const rows = await query<{ id: number }>(`SELECT id FROM items WHERE code = ? LIMIT 1`, [code]);
  return rows[0]?.id ?? null;
}

export async function addInventoryQuantity(userId: number, itemId: number, delta: number): Promise<void> {
  if (delta === 0) return;

  if (delta < 0) {
    // ลดของ: อัปเดตอย่างเดียว ป้องกันการ INSERT ค่า negative ใส่คอลัมน์ UNSIGNED
    await query(
      `UPDATE user_inventory
         SET quantity  = GREATEST(0, quantity + ?),
             updated_at = NOW()
       WHERE user_id = ? AND item_id = ?`,
      [delta, userId, itemId]
    );
    return;
  }

  // เพิ่มของ: insert หรือบวกทับได้เลย
  await query(
    `INSERT INTO user_inventory (user_id, item_id, quantity, updated_at)
     VALUES (?, ?, ?, NOW())
     ON DUPLICATE KEY UPDATE
       quantity  = GREATEST(0, quantity + VALUES(quantity)),
       updated_at = NOW()`,
    [userId, itemId, delta]
  );
}

export async function addGaranteeGacha(userId: number){
  const addAmount = 1;
  await query(
    `INSERT INTO garuntee_item (id,count)
     VALUES (?,?)
    ON DUPLICATE KEY UPDATE
    count =  GREATEST(0, count + VALUES(count))
    `,
    [userId , addAmount]
  )
}

export async function getCurrentGaranteeLeft(userId : number){
  const rows = await query(
    `SELECT count
     FROM garuntee_item
     WHERE id = ?
    `,
    [userId]
  )
  const gtLeft = MAX_GARANTEE - rows[0].count;
  return gtLeft;
}

export async function resetGaranteeGacha(userId: number): Promise<void> {
  await query("UPDATE garuntee_item SET count = 0 WHERE id = ?", [userId]);
}

export type UserInventoryRow = { item_id: number; quantity: number };

export async function listUserInventory(userId: number): Promise<UserInventoryRow[]> {
  const rows = await query<UserInventoryRow>(
    `SELECT item_id, quantity
     FROM user_inventory
     WHERE user_id = ?
     ORDER BY item_id ASC`,
    [userId]
  );
  return rows;
}

export async function getUsernameById(userId: number): Promise<string | null> {
  const rows = await query<{ username: string }>(
    `SELECT username FROM users WHERE id = ? LIMIT 1`,
    [userId]
  );
  return rows[0]?.username ?? null;
}


