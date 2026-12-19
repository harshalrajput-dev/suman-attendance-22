import Student from "../models/Student.js";
import ClassInfo from "../models/ClassInfo.js";
import { canWriteClass } from "../middleware/auth.js";

const KNOWN_CLASSES = new Set(["9A", "9B", "10A", "10B"]);

export async function getStudentsByClass(req, res) {
  try {
    const { className } = req.params;
    if (!KNOWN_CLASSES.has(className)) return res.status(400).json({ message: "Invalid className" });
    const cls = await ClassInfo.findOne({ className });
    if (!cls) return res.status(404).json({ message: "Class not found" });
    const students = await Student.find({ className }).sort({ rollNumber: 1 });
    res.json({ classInfo: cls, students });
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

    const update = {};
    if (name !== undefined) update.name = String(name).trim();
    if (gender !== undefined) {
      if (!["Boy", "Girl", ""].includes(gender)) {
        return res.status(400).json({ message: "Invalid gender" });
      }
      update.gender = gender;
    }
    const student = await Student.findByIdAndUpdate(id, update, { new: true });
    res.json(student);
  } catch (err) {
    console.error("Failed to update student:", err?.message || err);
    res.status(500).json({ message: "Failed to update student" });
  }
}
