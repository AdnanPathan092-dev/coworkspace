
const mongoose = require("mongoose");
require("dotenv").config();

async function analyzeCoworkspace() {
  try {
    const uri = process.env.OLD_MONGODB_URI;

    if (!uri) {
      throw new Error("OLD_MONGODB_URI missing from .env");
    }

    await mongoose.connect(uri);
    const db = mongoose.connection.db;

    console.log("\n==================================");
    console.log(" COWORKSPACE RELATIONSHIP ANALYSIS");
    console.log("==================================");
    console.log("Source database:", db.databaseName);

    const workspaces = db.collection("workspaces");
    const bookings = db.collection("bookings");
    const payments = db.collection("payments");
    const reviews = db.collection("reviews");
    const users = db.collection("users");

    // 1. Find all CoWorkSpace workspace IDs.
    const workspaceDocs = await workspaces.find({}).toArray();
    const workspaceIds = workspaceDocs.map(w => w._id);

    // 2. Find bookings linked to those workspaces.
    const bookingDocs = workspaceIds.length
      ? await bookings.find({
          workspace: { $in: workspaceIds }
        }).toArray()
      : [];

    const bookingIds = bookingDocs.map(b => b._id);

    // 3. Find payments linked to those bookings.
    const paymentDocs = bookingIds.length
      ? await payments.find({
          booking: { $in: bookingIds }
        }).toArray()
      : [];

    // 4. Find reviews linked to those workspaces.
    const reviewDocs = workspaceIds.length
      ? await reviews.find({
          workspace: { $in: workspaceIds }
        }).toArray()
      : [];

    // 5. Collect related user IDs.
    const userIds = new Set();

    for (const workspace of workspaceDocs) {
      if (workspace.owner) {
        userIds.add(String(workspace.owner));
      }
    }

    for (const booking of bookingDocs) {
      if (booking.user) {
        userIds.add(String(booking.user));
      }
    }

    for (const payment of paymentDocs) {
      if (payment.user) {
        userIds.add(String(payment.user));
      }
    }

    for (const review of reviewDocs) {
      if (review.user) {
        userIds.add(String(review.user));
      }
    }

    // Include users whose favorites reference these workspaces.
    const favoriteUsers = workspaceIds.length
      ? await users.find({
          favorites: { $in: workspaceIds }
        }).project({ _id: 1 }).toArray()
      : [];

    for (const user of favoriteUsers) {
      userIds.add(String(user._id));
    }

    const relatedUsers = userIds.size
      ? await users.find({
          _id: {
            $in: [...userIds].map(
              id => new mongoose.Types.ObjectId(id)
            )
          }
        }).toArray()
      : [];

    // 6. Check for orphaned references.
    const validWorkspaceIds = new Set(
      workspaceIds.map(id => String(id))
    );

    const validBookingIds = new Set(
      bookingIds.map(id => String(id))
    );

    const validUserIds = new Set(
      relatedUsers.map(u => String(u._id))
    );

    const orphanBookings = bookingDocs.filter(
      b => !validWorkspaceIds.has(String(b.workspace))
        || !validUserIds.has(String(b.user))
    );

    const orphanPayments = paymentDocs.filter(
      p => !validBookingIds.has(String(p.booking))
        || !validUserIds.has(String(p.user))
    );

    const orphanReviews = reviewDocs.filter(
      r => !validWorkspaceIds.has(String(r.workspace))
        || !validUserIds.has(String(r.user))
    );

    // 7. Report user roles without exposing personal details.
    const roleCounts = {};

    for (const user of relatedUsers) {
      const role = user.role || "unknown";
      roleCounts[role] = (roleCounts[role] || 0) + 1;
    }

    console.log("\n========== MIGRATION CANDIDATES ==========");
    console.log("Workspaces:", workspaceDocs.length);
    console.log("Related bookings:", bookingDocs.length);
    console.log("Related payments:", paymentDocs.length);
    console.log("Related reviews:", reviewDocs.length);
    console.log("Related users:", relatedUsers.length);
    console.log("User roles:", roleCounts);

    console.log("\n========== REFERENCE CHECK ==========");
    console.log("Orphan bookings:", orphanBookings.length);
    console.log("Orphan payments:", orphanPayments.length);
    console.log("Orphan reviews:", orphanReviews.length);

    console.log("\n========== OTHER COLLECTIONS ==========");
    console.log("Complaints:", await db.collection("complaints").countDocuments());
    console.log("Notifications:", await db.collection("notifications").countDocuments());
    console.log("Wallets:", await db.collection("wallets").countDocuments());
    console.log("Venues:", await db.collection("venues").countDocuments());
    console.log("Locations:", await db.collection("locations").countDocuments());

    console.log("\nAnalysis completed.");
    console.log("Read-only: No records were modified.");

  } catch (error) {
    console.error("\nAnalysis failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

analyzeCoworkspace();
