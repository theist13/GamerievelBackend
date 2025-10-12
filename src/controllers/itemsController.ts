// src/controllers/itemsController.ts
import { listAllItems } from "../repositories/itemRepository.js";
import { Handler } from "express";

export const getItemsMaster: Handler = async (_req, res, next) => {
  try {
    const items = await listAllItems();
    res.json({ items });
  } catch (e) { next(e); }
};

// routes
// router.get("/items", getItemsMaster);
