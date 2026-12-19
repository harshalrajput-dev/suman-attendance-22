import ClassInfo from "../models/ClassInfo.js";

export async function getClasses(req, res) {
  try {
    const classes = await ClassInfo.find().sort({ order: 1 });
    res.json(classes);
  } catch (err) {
    console.error("Failed to fetch classes:", err?.message || err);
    res.status(500).json({ message: "Failed to fetch classes" });
  }
}
