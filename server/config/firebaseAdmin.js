import admin from "firebase-admin";
import { readFileSync } from "node:fs";

function cleanEnv(value) {
  if (typeof value !== "string") return "";
  return value.trim().replace(/^['"]|['"]$/g, "");
}

function parseServiceAccount(raw) {
  const parsed = JSON.parse(raw);
  if (parsed.private_key && typeof parsed.private_key === "string") {
    parsed.private_key = parsed.private_key.replace(/\\n/g, "\n");
  }
  return parsed;
}

function loadServiceAccount() {
  const inline = cleanEnv(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
  if (inline) return parseServiceAccount(inline);

  const filePath = cleanEnv(process.env.GOOGLE_APPLICATION_CREDENTIALS || process.env.FIREBASE_SERVICE_ACCOUNT_PATH);
  if (filePath) return parseServiceAccount(readFileSync(filePath, "utf8"));

  const projectId = cleanEnv(process.env.FIREBASE_PROJECT_ID);
  const clientEmail = cleanEnv(process.env.FIREBASE_CLIENT_EMAIL);
  const privateKey = cleanEnv(process.env.FIREBASE_PRIVATE_KEY);
  if (projectId && clientEmail && privateKey) {
    return { projectId, clientEmail, private_key: privateKey.replace(/\\n/g, "\n") };
  }

  return null;
}

let adminApp = null;

try {
  const serviceAccount = loadServiceAccount();
  if (serviceAccount && !admin.apps.length) {
    admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
  }
  if (admin.apps.length) adminApp = admin.app();
} catch (err) {
  console.error("Firebase Admin initialization failed:", err?.message || err);
}

export function isFirebaseAdminReady() {
  return Boolean(adminApp);
}

export function getAdminAuth() {
  if (!adminApp) throw new Error("Firebase Admin is not configured");
  return admin.auth(adminApp);
}

export function getAdminDb() {
  if (!adminApp) throw new Error("Firebase Admin is not configured");
  return admin.firestore(adminApp);
}
