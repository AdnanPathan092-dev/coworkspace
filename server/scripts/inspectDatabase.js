
const mongoose = require("mongoose");
require("dotenv").config();

async function inspectDatabase() {
  try {
    const uri = process.env.OLD_MONGODB_URI;

    if (!uri) {
      throw new Error("OLD_MONGODB_URI is missing from server/.env");
    }

    await mongoose.connect(uri);

    const db = mongoose.connection.db;

    console.log("\n=================================");
    console.log(" COWORKSPACE DATABASE INSPECTOR");
    console.log("=================================");
    console.log("Database:", db.databaseName);

    const collections = await db.listCollections().toArray();

    for (const collection of collections) {
      const name = collection.name;
      const col = db.collection(name);

      const count = await col.countDocuments();
      const sample = await col.findOne();

      const fields = sample
        ? Object.keys(sample).filter(key => key !== "_id")
        : [];

      console.log("\n---------------------------------");
      console.log("Collection:", name);
      console.log("Documents:", count);
      console.log("Fields:", fields.join(", ") || "Empty collection");
    }

    console.log("\nInspection completed successfully.");
    console.log("No records were modified.");

  } catch (error) {
    console.error("\nInspection error:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

inspectDatabase();
