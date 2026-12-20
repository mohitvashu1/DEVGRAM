
const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    const DB_URI = process.env.DB_SECRET_KEY;

    if (!DB_URI) {
      throw new Error("DB_SECRET_KEY is missing in .env file");
    }

    await mongoose.connect(DB_URI, {
      serverSelectionTimeoutMS: 15000,
    });

    console.log("MongoDB Connected:", mongoose.connection.host);
  } catch (error) {
    console.error("MongoDB Error:", error.message);
    throw error;
  }
};

module.exports = connectDB;
