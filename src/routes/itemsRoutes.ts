import { Router } from "express";
import { getItemsMaster } from "../controllers/itemsController.js";

const router = Router();
router.get("/item", getItemsMaster);

export default router;
