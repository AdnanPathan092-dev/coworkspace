
const mongoose = require("mongoose");
require("dotenv").config();

async function audit() {
  try {
    const uri = process.env.OLD_MONGODB_URI;
    if (!uri) throw new Error("OLD_MONGODB_URI missing");

    await mongoose.connect(uri);
    const db = mongoose.connection.db;

    const get = (name) => db.collection(name);

    const [
      workspaces,
      bookings,
      payments,
      reviews,
      users,
      properties,
      notifications,
      wallets
    ] = await Promise.all([
      get("workspaces").find({}).toArray(),
      get("bookings").find({}).toArray(),
      get("payments").find({}).toArray(),
      get("reviews").find({}).toArray(),
      get("users").find({}).toArray(),
      get("properties").find({}, { projection: { _id: 1 } }).toArray(),
      get("notifications").find({}).toArray(),
      get("wallets").find({}).toArray()
    ]);

    const id = (value) => value ? String(value) : null;

    const workspaceIds = new Set(workspaces.map(x => id(x._id)));
    const propertyIds = new Set(properties.map(x => id(x._id)));
    const bookingIds = new Set(bookings.map(x => id(x._id)));

    const coworkBookings = bookings.filter(
      b => workspaceIds.has(id(b.workspace))
    );

    const otherBookings = bookings.filter(
      b => !workspaceIds.has(id(b.workspace))
    );

    const coworkBookingIds = new Set(
      coworkBookings.map(b => id(b._id))
    );

    const otherBookingIds = new Set(
      otherBookings.map(b => id(b._id))
    );

    const coworkPayments = payments.filter(
      p => coworkBookingIds.has(id(p.booking))
    );

    const otherPayments = payments.filter(
      p => otherBookingIds.has(id(p.booking))
    );

    const unmatchedPayments = payments.filter(
      p => !bookingIds.has(id(p.booking))
    );

    const coworkReviews = reviews.filter(
      r => workspaceIds.has(id(r.workspace))
    );

    const unmatchedReviews = reviews.filter(
      r => !workspaceIds.has(id(r.workspace))
    );

    // Identify users through workspace, booking,
    // payment and review relationships.
    const relatedUserIds = new Set();

    const addUser = (value) => {
      if (value) relatedUserIds.add(id(value));
    };

    workspaces.forEach(w => addUser(w.owner));
    coworkBookings.forEach(b => addUser(b.user));
    coworkPayments.forEach(p => addUser(p.user));
    coworkReviews.forEach(r => addUser(r.user));

    users.forEach(u => {
      if ((u.favorites || []).some(
        fav => workspaceIds.has(id(fav))
      )) {
        addUser(u._id);
      }
    });

    const relatedUsers = users.filter(
      u => relatedUserIds.has(id(u._id))
    );

    const adminUsers = users.filter(
      u => u.role === "admin"
    );

    console.log("\n========== FINAL MIGRATION AUDIT ==========");

    console.log("\nWORKSPACE DATA");
    console.log("Workspaces:", workspaces.length);
    console.log("Workspace owners:", new Set(
      workspaces.map(w => id(w.owner)).filter(Boolean)
    ).size);

    console.log("\nBOOKING DATA");
    console.log("CoWorkSpace bookings:", coworkBookings.length);
    console.log("Other bookings:", otherBookings.length);

    console.log("\nPAYMENT DATA");
    console.log("CoWorkSpace payments:", coworkPayments.length);
    console.log("Other booking payments:", otherPayments.length);
    console.log("Payments without matching booking:", unmatchedPayments.length);

    console.log("\nREVIEW DATA");
    console.log("CoWorkSpace reviews:", coworkReviews.length);
    console.log("Unmatched reviews:", unmatchedReviews.length);

    console.log("\nUSER DATA");
    console.log("Total users:", users.length);
    console.log("Related CoWorkSpace users:", relatedUsers.length);
    console.log("Admin accounts:", adminUsers.length);

    adminUsers.forEach(u => {
      console.log(
        "Admin:",
        id(u._id),
        "Included through relationships:",
        relatedUserIds.has(id(u._id))
      );
    });

    console.log("\nUSER ROLE COUNTS");
    const roles = {};
    users.forEach(u => {
      const role = u.role || "unknown";
      roles[role] = (roles[role] || 0) + 1;
    });
    console.log(roles);

    // Check additional collection ownership.
    const coworkUserIds = new Set(
      relatedUsers.map(u => id(u._id))
    );

    console.log("\nADDITIONAL COLLECTIONS");

    console.log(
      "Notifications linked to CoWorkSpace users:",
      notifications.filter(n =>
        coworkUserIds.has(id(n.recipient))
      ).length
    );

    console.log(
      "Wallets linked to CoWorkSpace users:",
      wallets.filter(w =>
        coworkUserIds.has(id(w.user))
      ).length
    );

    console.log("\nOTHER COLLECTION SIZES");

    for (const name of [
      "bookingnotifications",
      "chatmessages",
      "otptokens",
      "venues",
      "locations",
      "monthlypayments",
      "wallettransactions"
    ]) {
      console.log(name + ":", await get(name).countDocuments());
    }

    console.log("\n========== AUDIT COMPLETED ==========");
    console.log("Read-only audit. No data modified.");

  } catch (error) {
    console.error("Audit failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

audit();
