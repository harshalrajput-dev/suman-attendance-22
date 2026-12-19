import { Router } from "express";
import { getAttendance, upsertAttendance, getAttendanceHistory } from "../controllers/attendanceController.js";
import { requireClassWriteAccess } from "../middleware/auth.js";

const router = Router();
router.get("/", getAttendance);
router.get("/history", getAttendanceHistory);
router.post("/", requireClassWriteAccess, upsertAttendance);
export default router;
