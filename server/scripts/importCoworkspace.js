
const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");
const { EJSON } = require("bson");
require("dotenv").config();

const APPLY_IMPORT = process.env.APPLY_COWORKSPACE_IMPORT === "true";

const EXPECTED_COUNTS = {
  users: 9,
  workspaces: 6,
  bookings: 12,
  payments: 12,
  reviews: 0,
};

async function importCoworkspace() {
  let session;

  try {
    if (!process.env.NEW_MONGODB_URI) {
      throw new Error("NEW_MONGODB_URI is missing from .env");
    }

    const backupPath = path.join(
      __dirname,
      "..",
      "backups",
      "coworkspace-backup.ejson"
    );

    if (!fs.existsSync(backupPath)) {
      throw new Error("Backup file not found: " + backupPath);
    }

    const backup = EJSON.parse(
      fs.readFileSync(backupPath, "utf8"),
      { relaxed: false }
    );

    if (backup.sourceDatabase !== "test") {
      throw new Error("Unexpected backup source database.");
    }

    for (const [name, expected] of Object.entries(EXPECTED_COUNTS)) {
      const actual = backup.collections?.[name]?.length;

      if (actual !== expected) {
        throw new Error(
          `Backup validation failed for ${name}: expected ${expected}, found ${actual}`
        );
      }
    }

    const users = backup.collections.users;
    const workspaces = backup.collections.workspaces;
    const bookings = backup.collections.bookings;
    const payments = backup.collections.payments;
    const reviews = backup.collections.reviews;

    const userIds = new Set(users.map((u) => String(u._id)));
    const workspaceIds = new Set(workspaces.map((w) => String(w._id)));
    const bookingIds = new Set(bookings.map((b) => String(b._id)));

    for (const workspace of workspaces) {
      if (!userIds.has(String(workspace.owner))) {
        throw new Error(`Invalid workspace owner: ${workspace._id}`);
      }
    }

    for (const booking of bookings) {
      if (
        !workspaceIds.has(String(booking.workspace)) ||
        !userIds.has(String(booking.user))
      ) {
        throw new Error(`Invalid booking relationship: ${booking._id}`);
      }
    }

    for (const payment of payments) {
      if (
        !bookingIds.has(String(payment.booking)) ||
        !userIds.has(String(payment.user))
      ) {
        throw new Error(`Invalid payment relationship: ${payment._id}`);
      }
    }

    for (const review of reviews) {
      if (
        !workspaceIds.has(String(review.workspace)) ||
        !userIds.has(String(review.user))
      ) {
        throw new Error(`Invalid review relationship: ${review._id}`);
      }
    }

    await mongoose.connect(process.env.NEW_MONGODB_URI);
    const db = mongoose.connection.db;

    if (db.databaseName !== "coworkspace") {
      throw new Error(
        `Wrong destination database: ${db.databaseName}. Expected coworkspace.`
      );
    }

    console.log("Destination:", db.databaseName);
    console.log("\nChecking destination collections...");

    for (const name of Object.keys(EXPECTED_COUNTS)) {
      const count = await db.collection(name).countDocuments();

      console.log(`${name}: ${count} existing records`);

      if (count !== 0) {
        throw new Error(
          `Destination collection "${name}" is not empty. Import cancelled.`
        );
      }
    }

    console.log("\nBackup validation successful.");
    console.log("All references are valid.");
    console.log("All destination collections are empty.");

    if (!APPLY_IMPORT) {
      console.log("\nDRY RUN ONLY: No records were imported.");
      console.log(
        "After reviewing this output, set APPLY_COWORKSPACE_IMPORT=true to import."
      );
      return;
    }

    // Create collections before starting the transaction.
    for (const name of Object.keys(EXPECTED_COUNTS)) {
      const exists = await db
        .listCollections({ name }, { nameOnly: true })
        .hasNext();

      if (!exists) {
        await db.createCollection(name);
      }
    }

    session = await mongoose.startSession();

    await session.withTransaction(async () => {
      for (const [name, records] of Object.entries(backup.collections)) {
        if (records.length > 0) {
          await db.collection(name).insertMany(records, {
            ordered: true,
            session,
          });
        }

        console.log(`Imported ${name}: ${records.length}`);
      }
    });

    console.log("\nMigration transaction completed successfully.");

    console.log("\nFinal destination counts:");

    for (const name of Object.keys(EXPECTED_COUNTS)) {
      const count = await db.collection(name).countDocuments();
      console.log(`${name}: ${count}`);
    }
  } catch (error) {
    console.error("\nImport stopped:", error.message);
    process.exitCode = 1;
  } finally {
    if (session) {
      await session.endSession();
    }

    await mongoose.disconnect();
  }
}

importCoworkspace();
