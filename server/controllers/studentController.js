import Student from "../models/Student.js";
import ClassInfo from "../models/ClassInfo.js";

export async function getStudentsByClass(req, res) {
  try {
    const { className } = req.params;
    const cls = await ClassInfo.findOne({ className });
    if (!cls) return res.status(404).json({ message: "Class not found" });
    const students = await Student.find({ className }).sort({ rollNumber: 1 });
    res.json({ classInfo: cls, students });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch students", error: err.message });
  }
}

export async function updateStudent(req, res) {
  try {
    const { id } = req.params;
    const { name, gender } = req.body;
    const update = {};
    if (name !== undefined) update.name = String(name).trim();
    if (gender !== undefined) {
      if (!["Boy", "Girl", ""].includes(gender)) {
        return res.status(400).json({ message: "Invalid gender" });
      }
      update.gender = gender;
    }
    const student = await Student.findByIdAndUpdate(id, update, { new: true });
    if (!student) return res.status(404).json({ message: "Student not found" });
    res.json(student);
  } catch (err) {
    res.status(500).json({ message: "Failed to update student", error: err.message });
  }
}
