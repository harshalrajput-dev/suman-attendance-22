import { Router } from "express";
import { getAttendance, upsertAttendance, getAttendanceHistory } from "../controllers/attendanceController.js";

const router = Router();
router.get("/", getAttendance);
router.get("/history", getAttendanceHistory);
router.post("/", upsertAttendance);
export default router;
