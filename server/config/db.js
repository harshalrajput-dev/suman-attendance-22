import mongoose from "mongoose";
import dns from "dns";

// Fix Windows DNS SRV lookup issues (e.g. querySrv ECONNREFUSED _mongodb._tcp.*)
try {
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
} catch {
  // ignore if not supported in the current runtime
}

function cleanEnv(value) {
  if (typeof value !== "string") return "";
  // Trim whitespace and strip accidental wrapping quotes
  return value.trim().replace(/^['"]|['"]$/g, "");
}

export function getMongoUri() {
  const direct = cleanEnv(process.env.MONGO_URI_DIRECT || process.env.MONGO_URI_FALLBACK);
  const primary = cleanEnv(process.env.MONGO_URI);
  const uri = direct || primary;
  const source = direct ? "MONGO_URI_DIRECT" : "MONGO_URI";
  return { uri, source, direct, primary };
}

function isSrvUri(uri = "") {
  return uri.startsWith("mongodb+srv://");
}

function isSrvDnsError(err) {
  const msg = `${err?.message || ""} ${err?.code || ""} ${err?.syscall || ""} ${err?.reason || ""}`;
  return /querySrv|ENOTFOUND|ECONNREFUSED|EAI_AGAIN|EREFUSED/i.test(msg);
}

function isTimeoutOrNetworkError(err) {
  const msg = `${err?.message || ""} ${err?.code || ""} ${err?.reason || ""}`;
  return /ETIMEDOUT|ECONNREFUSED|ENETUNREACH|EHOSTUNREACH|server selection timed out|timed out/i.test(msg);
}

function redactUri(uri = "") {
  return uri.replace(/(mongodb(?:\+srv)?:\/\/[^:]+:)([^@]+)@/i, "$1***@");
}

function printNetworkDiagnostics(err, uri) {
  const msg = `${err?.message || ""}`;
  const looksLikeAtlas = /mongodb\.net|mongodb\+srv/i.test(uri);
  const portBlocked = /:27017\b/.test(msg) || /27017/.test(uri);
  if (isTimeoutOrNetworkError(err)) {
    console.error("MongoDB network diagnostic: connection timed out before the server could be selected.");
    if (looksLikeAtlas) {
      console.error("- Check MongoDB Atlas Network Access: your current public IP must be allowed (or use 0.0.0.0/0 temporarily for testing).");
    }
    if (portBlocked) {
      console.error("- Port 27017 may be blocked by your local network/ISP/firewall. Try a different network (mobile hotspot) or use a standard non-SRV mongodb:// URI (MONGO_URI_DIRECT) from Atlas.");
    }
    console.error("- Also confirm the cluster is running and the username/password in the URI are correct.");
  }
}

async function connectOnce(uri, label) {
  mongoose.set("strictQuery", true);
  await mongoose.connect(uri, {
    dbName: "suman_attendance_db",
    family: 4,
    serverSelectionTimeoutMS: 20000,
    connectTimeoutMS: 20000,
  });
  console.log(`MongoDB connected (${label}): ${mongoose.connection.host}/${mongoose.connection.name}`);
}

export async function connectDB(uriOverride) {
  const { uri: envUri, source, direct, primary } = getMongoUri();
  const uri = cleanEnv(uriOverride) || envUri;

  if (!uri) {
    throw new Error("MONGO_URI is missing. Set MONGO_URI (or MONGO_URI_DIRECT) in server/.env");
  }

  const usingDirect = Boolean(direct) && uri === direct;
  const fallbackUri = !usingDirect && direct ? direct : (!direct && primary && primary !== uri ? primary : "");
  console.log(`MongoDB connecting using ${usingDirect ? "MONGO_URI_DIRECT" : source} (${isSrvUri(uri) ? "SRV" : "standard"} URI)...`);

  try {
    await connectOnce(uri, usingDirect ? "direct" : "primary");
    return mongoose.connection;
  } catch (err) {
    console.error(`MongoDB connection error (${usingDirect ? "direct" : "primary"}):`, err.message);

    // If SRV DNS fails and a non-SRV/direct URI is available, retry with it.
    const canFallback = isSrvUri(uri) && fallbackUri && fallbackUri !== uri && isSrvDnsError(err);
    if (canFallback) {
      console.warn(`SRV DNS lookup failed. Retrying with fallback URI (${isSrvUri(fallbackUri) ? "SRV" : "standard"})...`);
      try {
        await connectOnce(fallbackUri, "fallback");
        return mongoose.connection;
      } catch (fallbackErr) {
        console.error("MongoDB fallback connection error:", fallbackErr.message);
        printNetworkDiagnostics(fallbackErr, fallbackUri);
        throw fallbackErr;
      }
    }

    printNetworkDiagnostics(err, uri);
    if (isSrvDnsError(err)) {
      console.error("Tip: SRV DNS lookup failed. Set MONGO_URI_DIRECT in server/.env to the non-SRV mongodb:// URI from Atlas (Connect > Drivers).");
    }
    throw err;
  }
}

