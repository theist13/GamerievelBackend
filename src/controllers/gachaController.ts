// src/controllers/gachaController.ts
import { type RequestHandler } from "express";
import { pullGacha } from "../services/gachaService.js";

import { getIO } from "../sockets/index.js";
import { getRaritiesByItemIds } from "../repositories/itemRepository.js";
import { getUsernameById } from "../repositories/userRepository.js";



export const pull: RequestHandler = async (req, res, next) => {
  try {
    const userId = Number(req.body?.userId);
    const count = req.body?.count === 10 ? 10 : 1;

    if (!userId || Number.isNaN(userId)) {
      return res.status(400).json({ error: "userId required" });
    }



    const result = await pullGacha(userId, count as 1 | 10);
  
    if (result.newItems.length) {
      const rarities = await getRaritiesByItemIds(result.newItems); // Map<item_id, rarity>
      const gotR1 = result.newItems.filter((id) => rarities.get(id) === 5);
      if (gotR1.length) {
        const username = await getUsernameById(userId);
        getIO().emit("announcement", {
          username,
          items: gotR1,
        });
      }
    }

    return res.json(result);
  } catch (err) {
    next(err);
  }
};
