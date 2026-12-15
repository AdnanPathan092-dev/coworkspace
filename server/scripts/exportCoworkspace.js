
const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");
const { EJSON, ObjectId } = require("bson");
require("dotenv").config();

const ADMIN_IDS = [
  "696fb9437d3fa4872402053f", // Original seeded admin
  "6974a6d628a7a9c321a59590", // CoWorkSpace admin
];

async function exportCoworkspace() {
  try {
    if (!process.env.OLD_MONGODB_URI) {
      throw new Error("OLD_MONGODB_URI is missing from .env");
    }

    await mongoose.connect(process.env.OLD_MONGODB_URI);
    const db = mongoose.connection.db;

    console.log("Connected to source database:", db.databaseName);

    const workspaces = await db.collection("workspaces").find({}).toArray();

    if (workspaces.length !== 6) {
      throw new Error(
        `Expected 6 workspaces, found ${workspaces.length}. Stopping.`
      );
    }

    const workspaceIds = workspaces.map((w) => w._id);

    const bookings = await db.collection("bookings")
      .find({ workspace: { $in: workspaceIds } })
      .toArray();

    const bookingIds = bookings.map((b) => b._id);

    const payments = await db.collection("payments")
      .find({ booking: { $in: bookingIds } })
      .toArray();

    const reviews = await db.collection("reviews")
      .find({ workspace: { $in: workspaceIds } })
      .toArray();

    const relatedUserIds = new Map();

    function addUser(id) {
      if (id) relatedUserIds.set(String(id), id);
    }

    workspaces.forEach((w) => addUser(w.owner));
    bookings.forEach((b) => addUser(b.user));
    payments.forEach((p) => addUser(p.user));
    reviews.forEach((r) => addUser(r.user));

    // Include users whose favorites reference these workspaces.
    const favoriteUsers = await db.collection("users")
      .find({ favorites: { $in: workspaceIds } }, { projection: { _id: 1 } })
      .toArray();

    favoriteUsers.forEach((u) => addUser(u._id));

    // Explicitly include both CoWorkSpace admin accounts.
    ADMIN_IDS.forEach((id) => addUser(new ObjectId(id)));

    const users = await db.collection("users")
      .find({ _id: { $in: [...relatedUserIds.values()] } })
      .toArray();

    if (users.length !== 9) {
      throw new Error(
        `Expected 9 users, found ${users.length}. Stopping for review.`
      );
    }

    // Validate all selected references before creating the backup.
    const userIds = new Set(users.map((u) => String(u._id)));
    const workspaceIdSet = new Set(workspaceIds.map(String));
    const bookingIdSet = new Set(bookingIds.map(String));

    for (const w of workspaces) {
      if (!userIds.has(String(w.owner))) {
        throw new Error(`Missing workspace owner reference: ${w._id}`);
      }
    }

    for (const b of bookings) {
      if (
        !workspaceIdSet.has(String(b.workspace)) ||
        !userIds.has(String(b.user))
      ) {
        throw new Error(`Invalid booking reference: ${b._id}`);
      }
    }

    for (const p of payments) {
      if (
        !bookingIdSet.has(String(p.booking)) ||
        !userIds.has(String(p.user))
      ) {
        throw new Error(`Invalid payment reference: ${p._id}`);
      }
    }

    for (const r of reviews) {
      if (
        !workspaceIdSet.has(String(r.workspace)) ||
        !userIds.has(String(r.user))
      ) {
        throw new Error(`Invalid review reference: ${r._id}`);
      }
    }

    const backup = {
      exportedAt: new Date(),
      sourceDatabase: db.databaseName,
      collections: {
        users,
        workspaces,
        bookings,
        payments,
        reviews,
      },
    };

    const backupDir = path.join(__dirname, "..", "backups");
    fs.mkdirSync(backupDir, { recursive: true });

    const backupPath = path.join(
      backupDir,
      "coworkspace-backup.ejson"
    );

    if (fs.existsSync(backupPath)) {
      throw new Error(
        "Backup file already exists. Rename it before exporting again."
      );
    }

    fs.writeFileSync(
      backupPath,
      EJSON.stringify(backup, null, 2, { relaxed: false })
    );

    console.log("\nBackup created successfully!");
    console.log("File:", backupPath);
    console.log("\nExport summary:");

    for (const [name, records] of Object.entries(backup.collections)) {
      console.log(`${name}: ${records.length}`);
    }

    console.log("\nNo source records were modified.");
  } catch (error) {
    console.error("\nExport stopped:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

exportCoworkspace();
