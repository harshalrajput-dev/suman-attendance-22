import dotenv from "dotenv";
import mongoose from "mongoose";
import dns from "dns";
import { connectDB, getMongoUri } from "./config/db.js";
import ClassInfo from "./models/ClassInfo.js";
import Student from "./models/Student.js";
import { CLASS_DEFS, getRosterName, isLeftRoll } from "./config/roster.js";

dotenv.config();

// Fix Windows DNS SRV lookup issues (e.g. querySrv ECONNREFUSED _mongodb._tcp.*)
try {
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
} catch {
  // ignore if not supported in the current runtime
}

const classes = CLASS_DEFS;

async function seed() {
  const { uri, source } = getMongoUri();
  if (!uri) {
    console.error("MONGO_URI is missing in server/.env (or set MONGO_URI_DIRECT).");
    process.exit(1);
  }
  console.log(`Seed starting (URI source: ${source})...`);
  try {
    await connectDB(uri);
  } catch (err) {
    console.error("Seed aborted: could not connect to MongoDB.");
    console.error("Tip: If this is a timeout/ETIMEDOUT, your network/ISP may be blocking port 27017 or Atlas IP access is not allowed. Try another network, allow your IP in Atlas, or set MONGO_URI_DIRECT to a non-SRV mongodb:// URI.");
    process.exit(1);
  }

  for (const cls of classes) {
    await ClassInfo.findOneAndUpdate({ className: cls.className }, cls, {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
    });

    const existing = await Student.countDocuments({ className: cls.className });
    if (existing === 0) {
      const docs = Array.from({ length: cls.total }, (_, i) => {
        const rollNumber = i + 1;
        const left = isLeftRoll(cls.className, rollNumber);
        return {
          className: cls.className,
          rollNumber,
          name: left ? "" : getRosterName(cls.className, rollNumber),
          gender: "",
          left,
          isLeft: left,
          status: left ? "left" : "active",
        };
      });
      await Student.insertMany(docs);
      console.log(`Seeded ${cls.total} roll numbers for ${cls.className}`);
    } else {
      for (let rollNumber = 1; rollNumber <= cls.total; rollNumber++) {
        const left = isLeftRoll(cls.className, rollNumber);
        await Student.findOneAndUpdate(
          { className: cls.className, rollNumber },
          {
            $set: {
              className: cls.className,
              rollNumber,
              left,
              isLeft: left,
              status: left ? "left" : "active",
              name: left ? "" : getRosterName(cls.className, rollNumber),
            },
          },
          { upsert: true, new: true, setDefaultsOnInsert: true }
        );
      }
      console.log(`Synced roster for ${cls.className} (${cls.total} rolls).`);
    }
  }

  const totalStudents = await Student.countDocuments();
  console.log(`Seed complete. Classes: ${classes.length}, Students: ${totalStudents}`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
