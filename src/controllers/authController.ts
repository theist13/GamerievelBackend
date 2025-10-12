import { Request, Response } from "express";
import { loginOrRegister } from "../services/authService.js";
import { HttpError } from "../utils/httpErrors.js";

export async function postLogin(req: Request, res: Response) {
  try {
    const { username } = req.body ?? {};
    const result = await loginOrRegister(username);
    res.status(200).json(result);
  } catch (err) {
    if (err instanceof HttpError) {
      return res.status(err.status).json({ error: err.message });
    }
    console.error(err);
    res.status(500).json({ error: "internal_error" });
  }
}
