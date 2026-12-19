import mongoose from "mongoose";

const attendanceSchema = new mongoose.Schema(
  {
    date: { type: String, required: true, index: true }, // YYYY-MM-DD
    className: { type: String, required: true, enum: ["9A", "9B", "10A", "10B"], index: true },
    teacherName: { type: String, required: true },
    absentRollNumbers: { type: [Number], default: [] },
    presentCount: { type: Number, required: true },
    absentCount: { type: Number, required: true },
    totalStudents: { type: Number, required: true },
    markedAt: { type: Date, default: Date.now },
    markedByUid: { type: String, required: true },
    markedByRole: { type: String, required: true, enum: ["principal", "operator", "teacher"] },
    markedByName: { type: String, default: "" },
  },
  { timestamps: true }
);

attendanceSchema.index({ date: 1, className: 1 }, { unique: true });

export default mongoose.model("Attendance", attendanceSchema);
