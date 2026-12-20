
const dns = require("node:dns");

// Use Google DNS
dns.setServers(["8.8.8.8", "8.8.4.4"]);

// Load environment variables before other imports
require("dotenv").config();

const express = require("express");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const http = require("http");

const connectDB = require("./config/database");
const initializeSocket = require("./utils/socket");

// Routes
const authRouter = require("./routes/authRout");
const requestRouter = require("./routes/request");
const profileRouter = require("./routes/profile");
const userRouter = require("./routes/userRout");
const chatRouter = require("./routes/chat");

const app = express();

// Middleware
app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  })
);

app.use(express.json());
app.use(cookieParser());

// API routes
app.use("/", authRouter);
app.use("/", requestRouter);
app.use("/", profileRouter);
app.use("/", userRouter);
app.use("/", chatRouter);

// HTTP server
const server = http.createServer(app);

// Socket.IO
initializeSocket(server);

// Port
const PORT = process.env.PORT || 3001;

// Connect database and start server
const startServer = async () => {
  try {
    await connectDB();

    console.log("Database Connected Successfully");

    server.listen(PORT, () => {
      console.log(`SERVER STARTED ON PORT ${PORT}`);
    });
  } catch (error) {
    console.error("Database Connection Failed:");
    console.error(error);

    process.exit(1);
  }
};

startServer();
