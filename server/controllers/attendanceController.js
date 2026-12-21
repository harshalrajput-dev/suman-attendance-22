import Attendance from "../models/Attendance.js";
import ClassInfo from "../models/ClassInfo.js";
import { canWriteClass } from "../middleware/auth.js";
import { getActiveTotal, isLeftRoll } from "../config/roster.js";

const KNOWN_CLASSES = new Set(["9A", "9B", "10A", "10B"]);

function isValidDate(date) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(new Date(date).getTime());
}

function normalizeRecord(record) {
  const obj = typeof record?.toObject === "function" ? record.toObject() : { ...record };
  const absentRollNumbers = [...new Set((obj.absentRollNumbers || []).map((n) => Number(n)))]
    .filter((n) => Number.isInteger(n) && n >= 1 && !isLeftRoll(obj.className, n))
    .sort((a, b) => a - b);
  const totalStudents = getActiveTotal(obj.className, obj.totalStudents || 0) || obj.totalStudents || 0;
  const absentCount = absentRollNumbers.length;
  return {
    ...obj,
    absentRollNumbers,
    totalStudents,
    absentCount,
    presentCount: Math.max(totalStudents - absentCount, 0),
  };
}

export async function getAttendance(req, res) {
  try {
    const { date, className } = req.query;
    const filter = {};
    if (date) {
      if (!isValidDate(date)) return res.status(400).json({ message: "Invalid date format. Use YYYY-MM-DD" });
      filter.date = date;
    }
    if (className) {
      if (!KNOWN_CLASSES.has(className)) return res.status(400).json({ message: "Invalid className" });
      filter.className = className;
    }
    const records = await Attendance.find(filter).sort({ className: 1 });
    res.json(records.map(normalizeRecord));
  } catch (err) {
    console.error("Failed to fetch attendance:", err?.message || err);
    res.status(500).json({ message: "Failed to fetch attendance" });
  }
}

export async function upsertAttendance(req, res) {
  try {
    const { date, className, absentRollNumbers } = req.body;
    if (!date || !isValidDate(date)) {
      return res.status(400).json({ message: "Valid date (YYYY-MM-DD) is required" });
    }
    if (!className) return res.status(400).json({ message: "className is required" });
    if (!KNOWN_CLASSES.has(className)) return res.status(400).json({ message: "Invalid className" });
    if (!canWriteClass(req.user, className)) return res.status(403).json({ message: "Forbidden" });

    const cls = await ClassInfo.findOne({ className });
    if (!cls) return res.status(404).json({ message: "Class not found" });

    const total = cls.total;
    const activeTotal = getActiveTotal(className, total);
    const cleaned = Array.isArray(absentRollNumbers) ? absentRollNumbers : [];
    const unique = [...new Set(cleaned.map((n) => Number(n)))].filter(
      (n) => Number.isInteger(n) && n >= 1 && n <= total && !isLeftRoll(className, n)
    );
    unique.sort((a, b) => a - b);

    const absentCount = unique.length;
    const presentCount = activeTotal - absentCount;

    const record = await Attendance.findOneAndUpdate(
      { date, className },
      {
        date,
        className,
        teacherName: cls.teacherName,
        absentRollNumbers: unique,
        presentCount,
        absentCount,
        totalStudents: activeTotal,
        markedAt: new Date(),
        markedByUid: req.user.uid,
        markedByRole: req.user.role,
        markedByName: req.user.name,
      },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    res.json({ message: "Attendance saved successfully", record: normalizeRecord(record) });
  } catch (err) {
    console.error("Failed to save attendance:", err?.message || err);
    res.status(500).json({ message: "Failed to save attendance" });
  }
}

export async function getAttendanceHistory(req, res) {
  try {
    const { className } = req.query;
    const filter = {};
    if (className) {
      if (!KNOWN_CLASSES.has(className)) return res.status(400).json({ message: "Invalid className" });
      filter.className = className;
    }
    const records = await Attendance.find(filter).sort({ date: -1, className: 1 }).limit(200);
    res.json(records.map(normalizeRecord));
  } catch (err) {
    console.error("Failed to fetch history:", err?.message || err);
    res.status(500).json({ message: "Failed to fetch history" });
  }
}
