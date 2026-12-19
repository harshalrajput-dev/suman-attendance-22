import express from "express";
import cors from "cors";
import morgan from "morgan";
import dotenv from "dotenv";
import dns from "dns";
import { connectDB, getMongoUri } from "./config/db.js";
import classRoutes from "./routes/classRoutes.js";
import studentRoutes from "./routes/studentRoutes.js";
import attendanceRoutes from "./routes/attendanceRoutes.js";
import { requireAuth } from "./middleware/auth.js";

dotenv.config();

try {
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
} catch {
  // ignore if not supported in the current runtime
}

const app = express();
const PORT = process.env.PORT || 5000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";

app.use(cors({ origin: CLIENT_ORIGIN, credentials: true }));
app.use(express.json());
app.use(morgan("dev"));

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", school: "Suman High School - 22 (English Medium)" });
});

app.use("/api", requireAuth);

app.use("/api/classes", classRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/attendance", attendanceRoutes);

app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

app.use((err, req, res, next) => {
  console.error("Unhandled error:", err);
  res.status(500).json({ message: "Internal server error" });
});

async function start() {
  const { uri, source } = getMongoUri();
  if (!uri) {
    console.error("MONGO_URI is missing. Create server/.env from .env.example");
    process.exit(1);
  }
  console.log(`Server starting (Mongo URI source: ${source})...`);
  try {
    await connectDB(uri);
  } catch (err) {
    console.error("Server startup aborted: could not connect to MongoDB.");
    console.error("If you see ETIMEDOUT on port 27017, the network/ISP/firewall may be blocking MongoDB Atlas or your Atlas IP allowlist is missing this IP.");
    process.exit(1);
  }
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

start();
