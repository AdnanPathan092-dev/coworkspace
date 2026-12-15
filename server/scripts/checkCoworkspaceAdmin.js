
const mongoose = require("mongoose");
require("dotenv").config();

async function checkAdmin() {
  try {
    await mongoose.connect(process.env.OLD_MONGODB_URI);

    const db = mongoose.connection.db;

    // Same email configured in the project's seedAdmin.js.
    const seedAdminEmail = "ss2727303@gmail.com";

    const admins = await db.collection("users")
      .find({ role: "admin" })
      .project({
        _id: 1,
        email: 1,
        role: 1,
        createdAt: 1
      })
      .toArray();

    console.log("\n===== COWORKSPACE ADMIN CHECK =====");

    for (const admin of admins) {
      const email = (admin.email || "");
      const maskedEmail = email.replace(
        /^(.{2}).*(@.*)$/,
        "$1***$2"
      );

      console.log({
        id: String(admin._id),
        email: maskedEmail,
        createdAt: admin.createdAt || "Unknown",
        matchesCoworkspaceSeed:
          email.toLowerCase() === seedAdminEmail.toLowerCase()
      });
    }

    console.log("\nAdmin identification completed.");

  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

checkAdmin();
