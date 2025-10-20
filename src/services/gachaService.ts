// src/services/gachaService.ts
import { query } from "../db/index.js";
import { addGaranteeGacha, addInventoryQuantity, getCurrentGaranteeLeft, getItemIdByCode, resetGaranteeGacha } from "../repositories/userRepository.js";
import { listUserInventory, type UserInventoryRow } from "../repositories/userRepository.js";

const TICKET_CODE = "TICKET_STD";

// อัตราส่วนเก่า: A=10, B=15, C=20, D=25, E=30
// อัตราส่วนใหม่: A=5, B=15, C=20, D=25, E=35

const RARITY_WEIGHTS: Record<number, number> = {
    5: 5,
    4: 15,
    3: 20,
    2: 25,
    1: 35,
};

type PullResult = {
    newItems: number[];
    currentItems: UserInventoryRow[];
    garanteeLeft: Number;
};

// ===== helpers =====
async function getUserItemQty(userId: number, itemId: number): Promise<number> {
    const rows = await query<{ quantity: number }>(
        `SELECT quantity FROM user_inventory WHERE user_id = ? AND item_id = ? LIMIT 1`,
        [userId, itemId]
    );
    return rows[0]?.quantity ?? 0;
}

async function listItemIdsGroupedByRarity(): Promise<Map<number, number[]>> {
    // ตู้กาชา: หยิบทุกอย่างใน items ยกเว้น "ตั๋วกาชา" เอง
    const rows = await query<{ id: number; rarity: number }>(
        `SELECT id, rarity
     FROM items
     WHERE code <> ?`,
        [TICKET_CODE]
    );
    const m = new Map<number, number[]>();
    for (const r of rows) {
        const arr = m.get(r.rarity) ?? [];
        arr.push(r.id);
        m.set(r.rarity, arr);
    }
    return m;
}

function pickRarityByWeight(itemsByRarity: Map<number, number[]>): number {
    const entries = Object.entries(RARITY_WEIGHTS)
        .map(([rar, w]) => ({ rarity: Number(rar), weight: w }))
        .filter(({ rarity }) => (itemsByRarity.get(rarity)?.length ?? 0) > 0);

    const total = entries.reduce((s, e) => s + e.weight, 0);
    let r = Math.random() * total;
    for (const e of entries) {
        if (r < e.weight) return e.rarity;
        r -= e.weight;
    }
    return entries[entries.length - 1]?.rarity ?? 1; // กันพลาด
}

function pickOne<T>(arr: T[]): T {
    return arr[Math.floor(Math.random() * arr.length)]!;
}

// ===== main =====
export async function pullGacha(userId: number, count: 1 | 10): Promise<PullResult> {
    if (count !== 1 && count !== 10) {
        throw Object.assign(new Error("count must be 1 or 10"), { status: 400 });
    }

    const ticketId = await getItemIdByCode(TICKET_CODE);
    if (ticketId == null) throw Object.assign(new Error("starter ticket item missing"), { status: 500 });

    const ticketQty = await getUserItemQty(userId, ticketId);
    if (ticketQty < count) {
        throw Object.assign(new Error("not enough tickets"), { status: 400, code: "NOT_ENOUGH_TICKETS" });
    }

    const itemsByRarity = await listItemIdsGroupedByRarity();
    const totalPoolSize = Array.from(itemsByRarity.values()).reduce((s, a) => s + a.length, 0);
    if (totalPoolSize === 0) {
        throw Object.assign(new Error("gacha pool is empty"), { status: 500 });
    }

    const awardedItemIds: number[] = [];

    await query(`START TRANSACTION`);

    try {
        await addInventoryQuantity(userId, ticketId, -count);

        for (let i = 0; i < count; i++) {
            const left = await getCurrentGaranteeLeft(userId);
            const rarity = left === 0 ? 5 : pickRarityByWeight(itemsByRarity);

            if (rarity === 5) {
                await resetGaranteeGacha(userId);
            } else {
                await addGaranteeGacha(userId);
            }

            const pool = itemsByRarity.get(rarity)!;
            const itemId = pickOne(pool);
            await addInventoryQuantity(userId, itemId, 1);
            awardedItemIds.push(itemId);


        }

        await query(`COMMIT`);
    } catch (e) {
        await query(`ROLLBACK`);
        throw e;
    }

    const currentItems = await listUserInventory(userId);
    const garanteeLeft = await getCurrentGaranteeLeft(userId);
    return { newItems: awardedItemIds, currentItems, garanteeLeft };
}
