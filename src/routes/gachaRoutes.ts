// src/routes/gachaRoutes.ts
import { Router } from "express";
import * as gachaController from "../controllers/gachaController.js";

const router = Router();

router.post("/pull", gachaController.pull);

export default router;
