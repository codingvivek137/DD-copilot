import Document from "../models/Document.js";
import Project from "../models/Project.js";
import { extractText, detectDocType, chunkText } from "../services/extractionService.js";
import { uploadBufferToCloudinary } from "../config/cloudinary.js";

const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

// POST /api/documents/upload/:projectId
export const uploadDocument = asyncHandler(async (req, res) => {
  const { projectId } = req.params;

  const project = await Project.findOne({ _id: projectId, owner: req.user._id });
  if (!project) return res.status(404).json({ success: false, message: "Project not found." });

  if (!req.file) return res.status(400).json({ success: false, message: "No file uploaded." });

  let cloudinaryResult;
  try {
    cloudinaryResult = await uploadBufferToCloudinary(req.file.buffer, req.file.originalname);
  } catch (err) {
    return res.status(502).json({ success: false, message: `Cloudinary upload failed: ${err.message}` });
  }

  const doc = await Document.create({
    project: projectId,
    uploadedBy: req.user._id,
    originalName: req.file.originalname,
    fileType: detectDocType(req.file.originalname),
    mimeType: req.file.mimetype,
    fileSize: req.file.size,
    cloudinaryUrl: cloudinaryResult.url,
    cloudinaryPublicId: cloudinaryResult.publicId,
    extractionStatus: "processing",
  });

  await Project.findByIdAndUpdate(projectId, { $inc: { documentCount: 1 } });

  res.status(201).json({ success: true, data: doc });

  // Background extraction — runs after response is sent
  extractText(req.file.buffer, req.file.mimetype)
    .then(async ({ text, pageCount }) => {
      const chunks = chunkText(text);
      await Document.findByIdAndUpdate(doc._id, {
        extractedText: text,
        textLength: text.length,
        pageCount,
        chunks: chunks.slice(0, 50),
        extractionStatus: "done",
      });
    })
    .catch(async (err) => {
      await Document.findByIdAndUpdate(doc._id, {
        extractionStatus: "failed",
        extractionError: err.message,
      });
    });
});

// GET /api/documents/:projectId
export const getDocuments = asyncHandler(async (req, res) => {
  const project = await Project.findOne({ _id: req.params.projectId, owner: req.user._id });
  if (!project) return res.status(404).json({ success: false, message: "Project not found." });

  const docs = await Document.find({ project: req.params.projectId }).sort({ createdAt: -1 }).lean();
  res.json({ success: true, count: docs.length, data: docs });
});

// DELETE /api/documents/:id
export const deleteDocument = asyncHandler(async (req, res) => {
  const doc = await Document.findOne({ _id: req.params.id, uploadedBy: req.user._id });
  if (!doc) return res.status(404).json({ success: false, message: "Document not found." });

  await Document.findByIdAndDelete(req.params.id);
  await Project.findByIdAndUpdate(doc.project, { $inc: { documentCount: -1 } });

  res.json({ success: true, message: "Document deleted." });
});