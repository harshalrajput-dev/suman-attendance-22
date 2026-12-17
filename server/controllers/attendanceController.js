import Attendance from "../models/Attendance.js";
import ClassInfo from "../models/ClassInfo.js";

function isValidDate(date) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(new Date(date).getTime());
}

export async function getAttendance(req, res) {
  try {
    const { date, className } = req.query;
    const filter = {};
    if (date) {
      if (!isValidDate(date)) return res.status(400).json({ message: "Invalid date format. Use YYYY-MM-DD" });
      filter.date = date;
    }
    if (className) filter.className = className;
    const records = await Attendance.find(filter).sort({ className: 1 });
    res.json(records);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch attendance", error: err.message });
  }
}

export async function upsertAttendance(req, res) {
  try {
    const { date, className, absentRollNumbers } = req.body;
    if (!date || !isValidDate(date)) {
      return res.status(400).json({ message: "Valid date (YYYY-MM-DD) is required" });
    }
    if (!className) return res.status(400).json({ message: "className is required" });

    const cls = await ClassInfo.findOne({ className });
    if (!cls) return res.status(404).json({ message: "Class not found" });

    const total = cls.total;
    const cleaned = Array.isArray(absentRollNumbers) ? absentRollNumbers : [];
    const unique = [...new Set(cleaned.map((n) => Number(n)))].filter(
      (n) => Number.isInteger(n) && n >= 1 && n <= total
    );
    unique.sort((a, b) => a - b);

    const absentCount = unique.length;
    const presentCount = total - absentCount;

    const record = await Attendance.findOneAndUpdate(
      { date, className },
      {
        date,
        className,
        teacherName: cls.teacherName,
        absentRollNumbers: unique,
        presentCount,
        absentCount,
        totalStudents: total,
        markedAt: new Date(),
      },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    res.json({ message: "Attendance saved successfully", record });
  } catch (err) {
    res.status(500).json({ message: "Failed to save attendance", error: err.message });
  }
}

export async function getAttendanceHistory(req, res) {
  try {
    const { className } = req.query;
    const filter = {};
    if (className) filter.className = className;
    const records = await Attendance.find(filter).sort({ date: -1, className: 1 }).limit(200);
    res.json(records);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch history", error: err.message });
  }
}
