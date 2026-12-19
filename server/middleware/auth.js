import { getAdminAuth, getAdminDb, isFirebaseAdminReady } from "../config/firebaseAdmin.js";

const ALLOWED_ROLES = new Set(["principal", "operator", "teacher"]);
const KNOWN_CLASSES = new Set(["9A", "9B", "10A", "10B"]);

function getBearerToken(req) {
  const value = String(req.headers.authorization || "");
  const match = value.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : "";
}

export async function requireAuth(req, res, next) {
  try {
    if (!isFirebaseAdminReady()) {
      return res.status(503).json({ message: "Firebase Admin is not configured" });
    }

    const token = getBearerToken(req);
    if (!token) return res.status(401).json({ message: "Unauthorized" });

    const decoded = await getAdminAuth().verifyIdToken(token);
    const snap = await getAdminDb().doc(`users/${decoded.uid}`).get();
    if (!snap.exists) return res.status(401).json({ message: "Unauthorized" });

    const data = snap.data() || {};
    if (!ALLOWED_ROLES.has(data.role)) return res.status(403).json({ message: "Forbidden" });

    req.user = {
      uid: decoded.uid,
      email: decoded.email || data.email || "",
      role: data.role,
      assignedClass: data.assignedClass || null,
      name: data.name || "",
    };
    next();
  } catch (err) {
    console.error("Auth verification failed:", err?.message || err);
    return res.status(401).json({ message: "Unauthorized" });
  }
}

export function canWriteClass(user, className, now = new Date()) {
  if (!user || !KNOWN_CLASSES.has(className)) return false;
  if (user.role === "principal") return true;

  const utcMinutes = now.getUTCHours() * 60 + now.getUTCMinutes();
  if (utcMinutes < 6 * 60 + 45) return false;
  if (user.role === "operator") return true;
  return user.role === "teacher" && user.assignedClass === className;
}

export function requireClassWriteAccess(req, res, next) {
  const className = String(req.body?.className || req.params?.className || "");
  if (!canWriteClass(req.user, className)) return res.status(403).json({ message: "Forbidden" });
  next();
}

export function requireRoles(...roles) {
  const allowed = new Set(roles);
  return (req, res, next) => {
    if (!req.user || !allowed.has(req.user.role)) return res.status(403).json({ message: "Forbidden" });
    next();
  };
}
