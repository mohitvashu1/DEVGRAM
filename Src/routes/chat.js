const express = require("express");
const mongoose = require("mongoose");
const { userAuth } = require("../middlewares/auth");
const { Chat } = require("../models/chat");
const ConnectionRequest = require("../models/connectionRequest");
const chatRouter = express.Router();

chatRouter.get("/chat/:targetUserId", userAuth, async (req, res) => {
  try {
    const { targetUserId } = req.params;
    if (!mongoose.isValidObjectId(targetUserId)) {
      return res.status(400).json({ message: "Invalid target user ID" });
    }
    if (req.user._id.equals(targetUserId)) {
      return res.status(400).json({ message: "You cannot start a chat with yourself" });
    }
    const accepted = await ConnectionRequest.exists({
      status: "accepted",
      $or: [
        { fromUserId: req.user._id, toUserId: targetUserId },
        { fromUserId: targetUserId, toUserId: req.user._id },
      ],
    });
    if (!accepted) return res.status(403).json({ message: "You can only chat with accepted connections" });

    let chat = await Chat.findOne({ participants: { $all: [req.user._id, targetUserId] } })
      .populate({ path: "messages.senderId", select: "firstName lastName photoUrl" });
    if (!chat) {
      chat = await Chat.create({ participants: [req.user._id, targetUserId], messages: [] });
    }
    return res.json(chat);
  } catch (error) {
    console.error("Chat fetch error:", error);
    return res.status(500).json({ message: "Unable to load chat" });
  }
});

module.exports = chatRouter;
