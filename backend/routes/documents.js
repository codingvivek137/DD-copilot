import express from "express";
import { uploadDocument, getDocuments, deleteDocument } from "../controllers/documentController.js";
import { protect } from "../middleware/auth.js";
import { upload } from "../config/cloudinary.js";

const router = express.Router();

router.use(protect);

router.post("/upload/:projectId", upload.single("file"), uploadDocument);
router.get("/:projectId", getDocuments);
router.delete("/:id", deleteDocument);

export default router;
