import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  setDoc,
  updateDoc,
  writeBatch,
  serverTimestamp,
} from "firebase/firestore";
import { db, auth } from "../firebase.js";
import { canMarkClass, isAttendanceWindowOpen, sortClasses, sortRolls } from "./authRules.js";

export const CLASS_DEFS = [
  { className: "9A", teacherName: "Jayshree Ma'am", boys: 32, girls: 33, total: 65, order: 1 },
  { className: "9B", teacherName: "Sejal Ma'am", boys: 33, girls: 35, total: 68, order: 2 },
  { className: "10A", teacherName: "Shailesh Sir", boys: 25, girls: 27, total: 52, order: 3 },
  { className: "10B", teacherName: "Praful Sir", boys: 33, girls: 25, total: 58, order: 4 },
];

export function getClassDef(className) {
  return CLASS_DEFS.find((c) => c.className === className) || null;
}

function studentDocId(className, rollNumber) {
  return `${className}_${rollNumber}`;
}

function attendanceDocId(date, className) {
  return `${date}_${className}`;
}

export function todayISO() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function formatDateLong(iso) {
  if (!iso) return "";
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export function formatDateShort(iso) {
  if (!iso) return "";
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

async function waitForAuthUser() {
  if (auth.currentUser) return auth.currentUser;
  if (typeof auth.authStateReady === "function") {
    await auth.authStateReady();
    return auth.currentUser;
  }
  // Fallback for older SDKs: poll briefly while auth initializes.
  for (let i = 0; i < 20; i++) {
    if (auth.currentUser) return auth.currentUser;
    await new Promise((r) => setTimeout(r, 100));
  }
  return auth.currentUser;
}

async function requireAuthContext(profile) {
  const user = await waitForAuthUser();
  if (!user) throw new Error("Not authenticated. Please log in again.");
  const token = await user.getIdToken();
  let resolvedProfile = profile;
  if (!resolvedProfile) {
    const snap = await getDoc(doc(db, "users", user.uid));
    if (snap.exists()) {
      const data = snap.data() || {};
      resolvedProfile = {
        uid: user.uid,
        email: user.email || data.email || "",
        role: data.role || "",
        assignedClass: data.assignedClass || null,
        name: data.name || "",
      };
    }
  }
  if (!resolvedProfile) throw new Error("Not authenticated. Please log in again.");
  return { user, token, profile: resolvedProfile };
}

export async function getAuthHeaders() {
  const user = await waitForAuthUser();
  if (!user) return {};
  const token = await user.getIdToken();
  return { Authorization: `Bearer ${token}` };
}

export async function seedDatabase({ force = false, profile = null } = {}) {
  // Seed 243 roll-number students across 4 classes. Idempotent by default.
  const { profile: activeProfile } = await requireAuthContext(profile);
  if (activeProfile.role !== "principal" && activeProfile.role !== "operator") {
    throw new Error("Only Principal/Computer Operator can seed data.");
  }
  const existingSnap = await getDocs(query(collection(db, "students"), where("className", "==", "9A")));
  if (!force && !existingSnap.empty) {
    // Check if all classes have expected counts; if yes, skip.
    const counts = await Promise.all(
      CLASS_DEFS.map(async (cls) => {
        const snap = await getDocs(query(collection(db, "students"), where("className", "==", cls.className)));
        return snap.size;
      })
    );
    const allPresent = counts.every((count, i) => count >= CLASS_DEFS[i].total);
    if (allPresent) {
      return { seeded: false, message: "Database already seeded." };
    }
  }

  const batch = writeBatch(db);
  let total = 0;
  for (const cls of CLASS_DEFS) {
    for (let roll = 1; roll <= cls.total; roll++) {
      const id = studentDocId(cls.className, roll);
      batch.set(
        doc(db, "students", id),
        {
          className: cls.className,
          rollNumber: roll,
          name: "",
          gender: "",
        },
        { merge: true }
      );
      total++;
    }
  }
  await batch.commit();
  return { seeded: true, message: `Seeded ${total} students across ${CLASS_DEFS.length} classes.` };
}

export async function ensureSeeded() {
  try {
    // Lightweight check: see if 9A roll 1 exists
    const probe = await getDoc(doc(db, "students", studentDocId("9A", 1)));
    if (probe.exists()) return { seeded: false };
    return await seedDatabase({ force: false });
  } catch (err) {
    // If read fails (e.g. permissions), surface the error to caller
    throw err;
  }
}

export const api = {
  getClasses: async () => {
    return sortClasses(CLASS_DEFS.map((c) => ({ ...c })));
  },

  getStudents: async (className) => {
    const classInfo = getClassDef(className);
    if (!classInfo) throw new Error("Class not found");

    const snap = await getDocs(query(collection(db, "students"), where("className", "==", className)));
    let students = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

    if (students.length === 0) {
      try {
        const batch = writeBatch(db);
        for (let roll = 1; roll <= classInfo.total; roll++) {
          const id = studentDocId(className, roll);
          batch.set(doc(db, "students", id), {
            className,
            rollNumber: roll,
            name: "",
            gender: "",
          });
        }
        await batch.commit();
        const snap2 = await getDocs(query(collection(db, "students"), where("className", "==", className)));
        students = snap2.docs.map((d) => ({ id: d.id, ...d.data() }));
      } catch (err) {
        console.warn("Auto-seed blocked by rules (view-only access):", err?.message || err);
      }
    }

    students.sort((a, b) => (Number(a.rollNumber) || 0) - (Number(b.rollNumber) || 0));
    // Keep `_id` field for compatibility with existing UI code
    students = students.map((s) => ({ ...s, _id: s.id }));
    return { classInfo, students };
  },

  updateStudent: async (id, payload, profile) => {
    const { profile: activeProfile } = await requireAuthContext(profile);
    const ref = doc(db, "students", id);
    const update = {};
    if (payload.name !== undefined) update.name = String(payload.name).trim();
    if (payload.gender !== undefined) {
      const g = payload.gender;
      update.gender = ["Boy", "Girl", ""].includes(g) ? g : "";
    }
    // Client-side guard for clearer UX; Firestore rules enforce server-side.
    const className = id.split("_")[0];
    if (!canMarkClass(activeProfile, className, new Date())) {
      if (activeProfile.role === "teacher" && activeProfile.assignedClass !== className) {
        throw new Error("You can edit names only for your assigned class.");
      }
      if (activeProfile.role !== "principal" && !isAttendanceWindowOpen(new Date())) {
        throw new Error("Student name editing opens at 12:15 PM IST.");
      }
      throw new Error("You are not allowed to edit this class.");
    }
    await updateDoc(ref, update);
    const snap = await getDoc(ref);
    return { id: snap.id, _id: snap.id, ...snap.data() };
  },

  getAttendance: async (date, className) => {
    if (date && className) {
      const ref = doc(db, "attendance", attendanceDocId(date, className));
      const snap = await getDoc(ref);
      if (!snap.exists()) return [];
      const data = { id: snap.id, ...snap.data() };
      data.absentRollNumbers = sortRolls(data.absentRollNumbers || []);
      return [data];
    }

    if (date) {
      const snap = await getDocs(query(collection(db, "attendance"), where("date", "==", date)));
      const records = snap.docs.map((d) => ({ id: d.id, ...d.data(), absentRollNumbers: sortRolls(d.data().absentRollNumbers || []) }));
      return sortClasses(records);
    }

    // fallback: recent records (limited client-side)
    const snap = await getDocs(collection(db, "attendance"));
    const records = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    records.sort((a, b) => (b.date || "").localeCompare(a.date || "") || (a.className || "").localeCompare(b.className || ""));
    return records.slice(0, 200);
  },

  getAttendanceHistory: async (className) => {
    let records = [];
    if (className) {
      const snap = await getDocs(query(collection(db, "attendance"), where("className", "==", className)));
      records = snap.docs.map((d) => ({ id: d.id, ...d.data(), absentRollNumbers: sortRolls(d.data().absentRollNumbers || []) }));
    } else {
      const snap = await getDocs(collection(db, "attendance"));
      records = snap.docs.map((d) => ({ id: d.id, ...d.data(), absentRollNumbers: sortRolls(d.data().absentRollNumbers || []) }));
    }
    records.sort((a, b) => (b.date || "").localeCompare(a.date || "") || (["9A","9B","10A","10B"].indexOf(a.className) - ["9A","9B","10A","10B"].indexOf(b.className)));
    return records.slice(0, 200);
  },

  saveAttendance: async (payload, profile) => {
    const { profile: activeProfile, user } = await requireAuthContext(profile);
    const { date, className, absentRollNumbers } = payload;
    if (!canMarkClass(activeProfile, className, new Date())) {
      const windowOpen = isAttendanceWindowOpen(new Date());
      if (activeProfile.role === "teacher" && activeProfile.assignedClass !== className) {
        throw new Error("You can mark attendance only for your assigned class.");
      }
      if (!windowOpen && activeProfile.role !== "principal") {
        throw new Error("Attendance marking opens at 12:15 PM IST.");
      }
      throw new Error("You are not allowed to mark this class attendance.");
    }
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("Valid date (YYYY-MM-DD) is required");
    const classInfo = getClassDef(className);
    if (!classInfo) throw new Error("Class not found");

    const cleaned = Array.isArray(absentRollNumbers) ? absentRollNumbers : [];
    const unique = sortRolls([...new Set(cleaned.map((n) => Number(n)))].filter(
      (n) => Number.isInteger(n) && n >= 1 && n <= classInfo.total
    ));

    const record = {
      date,
      className,
      teacherName: classInfo.teacherName,
      absentRollNumbers: unique,
      presentCount: classInfo.total - unique.length,
      absentCount: unique.length,
      totalStudents: classInfo.total,
      markedAt: new Date().toISOString(),
      markedByUid: activeProfile.uid || user.uid || "",
      markedByRole: activeProfile.role || "",
      markedByName: activeProfile.name || "",
    };

    const ref = doc(db, "attendance", attendanceDocId(date, className));
    await setDoc(ref, record, { merge: true });
    return { message: "Attendance saved successfully", record: { id: ref.id, ...record } };
  },
};
