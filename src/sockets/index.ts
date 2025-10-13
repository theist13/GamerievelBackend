// src/sockets/index.ts
import { Server } from "socket.io";
import type { Server as HttpServer } from "http";
import { getUserIdByToken, revokeToken } from "./tokenStore.js";

let _io: Server | undefined;

export function setIO(io: Server) {
  _io = io;
}

export function getIO(): Server {
  if (!_io) throw new Error("Socket.IO not initialized");
  return _io;
}

export function initSockets(server: HttpServer) {
  const io = new Server(server, {
    path: "/socket.io",
    cors: { origin: "*", methods: ["GET", "POST"] }
  });
setIO(io);
  io.use((socket, next) => {
  console.log("[SOCKET] incoming", {
    ip: socket.handshake.address,
    auth: socket.handshake.auth
  });
  next();
});

  io.on("connection", (socket) => {

    const token = (socket.handshake.auth as any)?.token || (socket.handshake.query as any)?.token;
    const userId = getUserIdByToken(typeof token === "string" ? token : null);

    if (!userId) {
      socket.emit("error", { message: "unauthorized: invalid token" });
      socket.disconnect(true);
      return;
    }

    socket.data.userId = userId;

    console.log("[SOCKET] connect userId" , socket.data.userId )


    socket.join("Lobby");
    socket.join(`user:${userId}`);

    socket.on("disconnect", () => {
      console.log("[SOCKET] disconnect userId", { id: socket.data.userId });
    });
  });
}
