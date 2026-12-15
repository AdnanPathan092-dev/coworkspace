const mongoose = require("mongoose");
require("dotenv").config();

async function testConnection() {
  try {
    if (!process.env.NEW_MONGODB_URI) {
      throw new Error("NEW_MONGODB_URI is missing from .env");
    }

    await mongoose.connect(process.env.NEW_MONGODB_URI);

    console.log("New MongoDB connection successful!");
    console.log("Connected database:", mongoose.connection.name);
    console.log("Host:", mongoose.connection.host);
  } catch (error) {
    console.error("Connection failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

testConnection();