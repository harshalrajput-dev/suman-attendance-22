import mongoose from "mongoose";

const studentSchema = new mongoose.Schema(
  {
    className: { type: String, required: true, enum: ["9A", "9B", "10A", "10B"], index: true },
    rollNumber: { type: Number, required: true },
    name: { type: String, default: "" },
    gender: { type: String, enum: ["Boy", "Girl", ""], default: "" },
    left: { type: Boolean, default: false },
    isLeft: { type: Boolean, default: false },
    status: { type: String, enum: ["active", "left"], default: "active" },
  },
  { timestamps: true }
);

studentSchema.index({ className: 1, rollNumber: 1 }, { unique: true });

export default mongoose.model("Student", studentSchema);
