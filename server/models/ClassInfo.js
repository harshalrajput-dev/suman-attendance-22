import mongoose from "mongoose";

const classInfoSchema = new mongoose.Schema(
  {
    className: { type: String, required: true, unique: true, enum: ["9A", "9B", "10A", "10B"] },
    teacherName: { type: String, required: true },
    boys: { type: Number, required: true },
    girls: { type: Number, required: true },
    total: { type: Number, required: true },
    order: { type: Number, required: true },
  },
  { timestamps: true }
);

export default mongoose.model("ClassInfo", classInfoSchema);
