import Student from "../models/Student.js";
import ClassInfo from "../models/ClassInfo.js";
import { canWriteClass } from "../middleware/auth.js";
import { getRosterName, isLeftRoll } from "../config/roster.js";

const KNOWN_CLASSES = new Set(["9A", "9B", "10A", "10B"]);

function withRosterFlags(student) {
  const obj = typeof student?.toObject === "function" ? student.toObject() : { ...student };
  const left = isLeftRoll(obj.className, obj.rollNumber) || Boolean(obj.left || obj.isLeft || obj.status === "left");
  return {
    ...obj,
    name: left ? "" : (obj.name || getRosterName(obj.className, obj.rollNumber) || ""),
    left,
    isLeft: left,
    status: left ? "left" : "active",
  };
}

export async function getStudentsByClass(req, res) {
  try {
    const { className } = req.params;
    if (!KNOWN_CLASSES.has(className)) return res.status(400).json({ message: "Invalid className" });
    const cls = await ClassInfo.findOne({ className });
    if (!cls) return res.status(404).json({ message: "Class not found" });
    const students = await Student.find({ className }).sort({ rollNumber: 1 });
    res.json({ classInfo: cls, students: students.map(withRosterFlags) });
  } catch (err) {
    console.error("Failed to fetch students:", err?.message || err);
    res.status(500).json({ message: "Failed to fetch students" });
  }
}

export async function updateStudent(req, res) {
  try {
    const { id } = req.params;
    const { name, gender } = req.body;
    const existing = await Student.findById(id);
    if (!existing) return res.status(404).json({ message: "Student not found" });
    if (!canWriteClass(req.user, existing.className)) return res.status(403).json({ message: "Forbidden" });
    if (isLeftRoll(existing.className, existing.rollNumber)) {
      return res.status(400).json({ message: "LEFT roll cannot be edited" });
    }

    const update = {};
    if (name !== undefined) update.name = String(name).trim();
    if (gender !== undefined) {
      if (!["Boy", "Girl", ""].includes(gender)) {
        return res.status(400).json({ message: "Invalid gender" });
      }
      update.gender = gender;
    }
    const student = await Student.findByIdAndUpdate(id, update, { new: true });
    res.json(withRosterFlags(student));
  } catch (err) {
    console.error("Failed to update student:", err?.message || err);
    res.status(500).json({ message: "Failed to update student" });
  }
}
