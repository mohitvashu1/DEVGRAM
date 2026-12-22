const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const cookie = require("cookie");
const crypto = require("crypto");
const mongoose = require("mongoose");
const { Chat } = require("../models/chat");
const ConnectionRequest = require("../models/connectionRequest");

const getSecretRoomId = (userId, targetUserId) => crypto
  .createHash("sha256")
  .update([String(userId), String(targetUserId)].sort().join("$"))
  .digest("hex");

const initializeSocket = (server) => {
  const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:5173")
    .split(",").map((origin) => origin.trim().replace(/\/$/, ""));
  const io = new Server(server, {
    cors: { origin: allowedOrigins, credentials: true },
  });

  // Authenticate Socket.IO using the same httpOnly session cookie as REST APIs.
  io.use((socket, next) => {
    try {
      const cookies = cookie.parse(socket.handshake.headers.cookie || "");
      if (!cookies.token) return next(new Error("Unauthorized"));
      const decoded = jwt.verify(cookies.token, process.env.JWT_SECRET);
      socket.userId = String(decoded._id);
      next();
    } catch (_error) {
      next(new Error("Unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    socket.on("joinChat", async ({ targetUserId } = {}) => {
      try {
        if (!mongoose.isValidObjectId(targetUserId) || String(targetUserId) === socket.userId) return;
        const accepted = await ConnectionRequest.findOne({
          status: "accepted",
          $or: [
            { fromUserId: socket.userId, toUserId: targetUserId },
            { fromUserId: targetUserId, toUserId: socket.userId },
          ],
        });
        if (!accepted) return;
        socket.join(getSecretRoomId(socket.userId, targetUserId));
      } catch (error) { console.error("Socket join error:", error); }
    });

    socket.on("sendMessage", async ({ targetUserId, text } = {}) => {
      try {
        if (!mongoose.isValidObjectId(targetUserId) || String(targetUserId) === socket.userId) return;
        if (typeof text !== "string" || !text.trim() || text.length > 5000) return;
        const accepted = await ConnectionRequest.findOne({
          status: "accepted",
          $or: [
            { fromUserId: socket.userId, toUserId: targetUserId },
            { fromUserId: targetUserId, toUserId: socket.userId },
          ],
        });
        if (!accepted) return;
        const roomId = getSecretRoomId(socket.userId, targetUserId);
        let chat = await Chat.findOne({ participants: { $all: [socket.userId, targetUserId] } });
        if (!chat) chat = new Chat({ participants: [socket.userId, targetUserId], messages: [] });
        chat.messages.push({ senderId: socket.userId, text: text.trim() });
        await chat.save();
        const sender = await require("../models/user").findById(socket.userId).select("firstName lastName photoUrl");
        io.to(roomId).emit("messageReceived", {
          firstName: sender?.firstName || "User",
          lastName: sender?.lastName || "",
          photoUrl: sender?.photoUrl || "",
          text: text.trim(),
        });
      } catch (error) { console.error("Socket message error:", error); }
    });
  });
  return io;
};

module.exports = initializeSocket;
