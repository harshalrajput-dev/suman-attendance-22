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
import { db } from "../firebase.js";

export const CLASS_DEFS = [
  { className: "9A", teacherName: "Shraddha Ma'am", boys: 32, girls: 33, total: 65, order: 1 },
  { className: "9B", teacherName: "Sejal Ma'am", boys: 33, girls: 35, total: 68, order: 2 },
  { className: "10A", teacherName: "Jayshree Ma'am", boys: 25, girls: 27, total: 52, order: 3 },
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

export async function seedDatabase({ force = false } = {}) {
  // Seed 243 roll-number students across 4 classes. Idempotent by default.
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
    // Fixed class metadata (keeps app working even offline-first before seed)
    return CLASS_DEFS.map((c) => ({ ...c }));
  },

  getStudents: async (className) => {
    const classInfo = getClassDef(className);
    if (!classInfo) throw new Error("Class not found");

    const snap = await getDocs(query(collection(db, "students"), where("className", "==", className)));
    let students = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

    // Auto-seed this class if missing
    if (students.length === 0) {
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
    }

    students.sort((a, b) => (a.rollNumber || 0) - (b.rollNumber || 0));
    // Keep `_id` field for compatibility with existing UI code
    students = students.map((s) => ({ ...s, _id: s.id }));
    return { classInfo, students };
  },

  updateStudent: async (id, payload) => {
    const ref = doc(db, "students", id);
    const update = {};
    if (payload.name !== undefined) update.name = String(payload.name).trim();
    if (payload.gender !== undefined) {
      const g = payload.gender;
      update.gender = ["Boy", "Girl", ""].includes(g) ? g : "";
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
      return [{ id: snap.id, ...snap.data() }];
    }

    if (date) {
      const snap = await getDocs(query(collection(db, "attendance"), where("date", "==", date)));
      const records = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      records.sort((a, b) => (a.className || "").localeCompare(b.className || ""));
      return records;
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
      records = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    } else {
      const snap = await getDocs(collection(db, "attendance"));
      records = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    }
    records.sort((a, b) => (b.date || "").localeCompare(a.date || "") || (a.className || "").localeCompare(b.className || ""));
    return records.slice(0, 200);
  },

  saveAttendance: async (payload) => {
    const { date, className, absentRollNumbers } = payload;
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("Valid date (YYYY-MM-DD) is required");
    const classInfo = getClassDef(className);
    if (!classInfo) throw new Error("Class not found");

    const cleaned = Array.isArray(absentRollNumbers) ? absentRollNumbers : [];
    const unique = [...new Set(cleaned.map((n) => Number(n)))].filter(
      (n) => Number.isInteger(n) && n >= 1 && n <= classInfo.total
    );
    unique.sort((a, b) => a - b);

    const record = {
      date,
      className,
      teacherName: classInfo.teacherName,
      absentRollNumbers: unique,
      presentCount: classInfo.total - unique.length,
      absentCount: unique.length,
      totalStudents: classInfo.total,
      markedAt: new Date().toISOString(),
    };

    const ref = doc(db, "attendance", attendanceDocId(date, className));
    await setDoc(ref, record, { merge: true });
    return { message: "Attendance saved successfully", record: { id: ref.id, ...record } };
  },
};
