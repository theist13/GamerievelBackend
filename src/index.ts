import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import authRoutes from "./routes/authRoutes.js"
dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

app.get("/", (_req, res) => res.send("OK"));
app.use("/", authRoutes);

const PORT = Number(process.env.PORT || 3000);
app.listen(PORT, () => {
  console.log(`Server started on http://localhost:${PORT}`);
});

//mapping rarity ที่ตั้งไว้: A=5, B=4, C=3, D=2, E=1