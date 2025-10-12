// src/sockets/index.ts
import { Server } from "socket.io";
import type { Server as HttpServer } from "http";
import { getUserIdByToken, revokeToken } from "./tokenStore.js";

export let io: Server;

export function initSockets(server: HttpServer) {
  io = new Server(server, {
    cors: { origin: "*", methods: ["GET", "POST"] },
  });

  io.on("connection", (socket) => {
    // อ่าน token ได้จาก auth หรือ query
    const token = (socket.handshake.auth as any)?.token || (socket.handshake.query as any)?.token;
    const userId = getUserIdByToken(typeof token === "string" ? token : null);

    if (!userId) {
      // ไม่มีสิทธิ์: ตัดการเชื่อมต่อ
      socket.emit("error", { message: "unauthorized: invalid token" });
      socket.disconnect(true);
      return;
    }

    // เก็บ userId ไว้ใน socket.data
    socket.data.userId = userId;

    // เข้าห้อง Lobby + ห้องส่วนตัว
    socket.join("Lobby");
    socket.join(`user:${userId}`);

    // แจ้งกลับ client (optional)
    socket.emit("connected", { userId });

    socket.on("disconnect", () => {
      // NOTE: ไม่ revoke token เพื่อให้ reconnect ได้ (ถ้าต้องการ revoke เมื่อ logout ค่อยทำ)
    });
  });
}
