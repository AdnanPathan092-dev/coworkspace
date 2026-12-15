
const mongoose = require("mongoose");
require("dotenv").config();

async function check() {
  try {
    await mongoose.connect(process.env.OLD_MONGODB_URI);

    const users = await mongoose.connection.db
      .collection("users")
      .find({
        role: "admin",
        email: { $regex: /coworkspace\.com$/i }
      })
      .toArray();

    for (const user of users) {
      console.log({
        id: String(user._id),
        role: user.role,
        createdAt: user.createdAt,
        hasFavorites: Array.isArray(user.favorites),
        favoriteCount: user.favorites?.length || 0,
        hasProfileImage: Boolean(user.profileImage),
        hasKycData: Boolean(user.aadharCard)
      });
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

check();

