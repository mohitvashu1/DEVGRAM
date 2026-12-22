
//----------- DNS CONFIGURATION -----------
const dns = require("node:dns");

dns.setServers(["8.8.8.8", "8.8.4.4"]);

//----------- ENVIRONMENT VARIABLES -----------
require("dotenv").config();

//----------- IMPORTS -----------
const express = require("express");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const http = require("http");

const connectDB = require("./config/database");
const initializeSocket = require("./utils/socket");

const authRouter = require("./routes/authRout");
const requestRouter = require("./routes/request");
const profileRouter = require("./routes/profile");
const userRouter = require("./routes/userRout");
const chatRouter = require("./routes/chat");

//----------- APP INITIALIZATION -----------
const app = express();

const allowedOrigins = (
  process.env.FRONTEND_URL || "http://localhost:5173"
)
  .split(",")
  .map((origin) => origin.trim().replace(/\/$/, ""));

//----------- CORS CONFIGURATION -----------
app.use(
  cors({
    origin(origin, callback) {
      // Allow server-to-server requests and configured browser origins only.
      if (!origin || allowedOrigins.includes(origin.replace(/\/$/, ""))) {
        return callback(null, true);
      }

      return callback(new Error("Origin not allowed by CORS"));
    },
    credentials: true,
  })
);

//----------- MIDDLEWARE -----------
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

//----------- HEALTH CHECK -----------
app.get("/", (_req, res) => {
  res.status(200).json({
    message: "INDIMEET API is running",
  });
});

app.get("/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
  });
});

//----------- ROUTES -----------
app.use("/", authRouter);
app.use("/", requestRouter);
app.use("/", profileRouter);
app.use("/", userRouter);
app.use("/", chatRouter);

//----------- ERROR HANDLING -----------
app.use((err, _req, res, _next) => {
  console.error(err);

  res.status(err.status || 500).json({
    message: err.message || "Internal server error",
  });
});

//----------- SOCKET.IO -----------
const server = http.createServer(app);

initializeSocket(server);

//----------- SERVER CONFIGURATION -----------
const PORT = Number(process.env.PORT) || 10000;

//----------- DATABASE & SERVER STARTUP -----------
const startServer = async () => {
  try {
    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is missing");
    }

    if (!process.env.DB_SECRET_KEY) {
      throw new Error("DB_SECRET_KEY is missing");
    }

    await connectDB();

    server.listen(PORT, "0.0.0.0", () => {
      console.log(`INDIMEET API listening on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
};

startServer();
