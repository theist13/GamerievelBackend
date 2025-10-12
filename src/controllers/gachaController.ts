// src/controllers/gachaController.ts
import { type RequestHandler } from "express";
import { pullGacha } from "../services/gachaService.js";

import { io } from "../sockets/index.js";
import { getRaritiesByItemIds } from "../repositories/itemRepository.js";
import { getUsernameById } from "../repositories/userRepository.js";

// TODO(socket.io auth): ตรวจว่า user login ผ่าน socket แล้วหรือยัง
// - ตัวอย่าง: const isOnline = io.sockets.adapter.rooms.has(`user:${userId}`)
// - ถ้าไม่ออนไลน์: return res.status(401).json({ error: "user not connected" });

// TODO(socket.io announce): ถ้าได้ rarity A ให้ประกาศ broadcast
// - ตัวอย่าง: io.emit("gacha:announce", { userId, itemId, rarity: 5 });

// export const pull: RequestHandler = async (req, res, next) => {
//   try {
//     const userId = Number(req.body?.userId);
//     const count = req.body?.count === 10 ? 10 : 1; // รองรับ 1 หรือ 10

//     if (!userId || Number.isNaN(userId)) {
//       return res.status(400).json({ error: "userId required" });
//     }

//     const result = await pullGacha(userId, count as 1 | 10);
//     // result = { newItems: number[], currentItems: {item_id,quantity}[] }
//     return res.json(result);
//   } catch (err) {
//     next(err);
//   }
// };

export const pull: RequestHandler = async (req, res, next) => {
  try {
    const userId = Number(req.body?.userId);
    const count = req.body?.count === 10 ? 10 : 1;

    if (!userId || Number.isNaN(userId)) {
      return res.status(400).json({ error: "userId required" });
    }

    // NEW: เช็คว่าผู้เล่นอยู่ในระบบ socket แล้ว (อยู่ในห้องส่วนตัว)
    const isConnected = io?.sockets?.adapter?.rooms?.has?.(`user:${userId}`) ?? false;
    if (!isConnected) {
      return res.status(401).json({ error: "socket not connected" });
    }

    const result = await pullGacha(userId, count as 1 | 10);
    // result = { newItems: number[], currentItems: [...] }

    // NEW: ประกาศเฉพาะกรณีมีของ rarity = 1
    if (result.newItems.length) {
      const rarities = await getRaritiesByItemIds(result.newItems); // Map<item_id, rarity>
      const gotR1 = result.newItems.filter((id) => rarities.get(id) === 1);
      if (gotR1.length) {
        // broadcast ไปที่ห้อง Lobby
        const username = await getUsernameById(userId);
        io.to("Lobby").emit("gacha:announce", {
          username,
          items: gotR1,        // เฉพาะไอเท็มที่ rarity = 1
        });
      }
    }

    return res.json(result);
  } catch (err) {
    next(err);
  }
};
