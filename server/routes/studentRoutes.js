import { Router } from "express";
import { getStudentsByClass, updateStudent } from "../controllers/studentController.js";

const router = Router();
router.get("/:className", getStudentsByClass);
router.put("/:id", updateStudent);
export default router;
