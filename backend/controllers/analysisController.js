import Analysis from "../models/Analysis.js";
import Document from "../models/Document.js";
import Project from "../models/Project.js";
import { runAnalysis, buildDefaultQuery } from "../services/aiService.js";

// POST /api/analysis/run
export const runAnalysisController = async (req, res) => {
  const { projectId, documentIds, mode, query } = req.body;

  if (!projectId || !documentIds?.length || !mode) {
    return res.status(400).json({ success: false, message: "projectId, documentIds, and mode are required." });
  }

  // Verify project ownership
  const project = await Project.findOne({ _id: projectId, owner: req.user._id });
  if (!project) return res.status(404).json({ success: false, message: "Project not found." });

  // Fetch documents WITH extracted text
  const documents = await Document.find({
    _id: { $in: documentIds },
    project: projectId,
  }).select("+extractedText");

  if (!documents.length) {
    return res.status(400).json({ success: false, message: "No documents found for analysis." });
  }

  // Check if any docs still processing
  const notReady = documents.filter((d) => d.extractionStatus !== "done");
  if (notReady.length > 0) {
    return res.status(400).json({
      success: false,
      message: `${notReady.length} document(s) still being processed. Please wait.`,
    });
  }

  const finalQuery = query?.trim() || buildDefaultQuery(mode, documents.length);

  // Create analysis record (in progress)
  const analysis = await Analysis.create({
    project: projectId,
    createdBy: req.user._id,
    documents: documentIds,
    mode,
    query: finalQuery,
    status: "processing",
  });

  try {
    const { result, tokensUsed, durationMs } = await runAnalysis({ documents, mode, query: finalQuery });

    // Save result
    await Analysis.findByIdAndUpdate(analysis._id, {
      result,
      status: "done",
      tokensUsed,
      durationMs,
    });

    // Update project stats
    await Project.findByIdAndUpdate(projectId, {
      $inc: { analysisCount: 1 },
      lastAnalyzed: new Date(),
    });

    // Update user stats
    req.user.analysisCount += 1;
    await req.user.save({ validateBeforeSave: false });

    res.json({
      success: true,
      data: {
        analysisId: analysis._id,
        mode,
        query: finalQuery,
        result,
        tokensUsed,
        durationMs,
        documentCount: documents.length,
      },
    });
  } catch (err) {
    await Analysis.findByIdAndUpdate(analysis._id, {
      status: "failed",
      errorMessage: err.message,
    });
    throw err;
  }
};

// GET /api/analysis/:projectId
export const getAnalysisHistory = async (req, res) => {
  const project = await Project.findOne({ _id: req.params.projectId, owner: req.user._id });
  if (!project) return res.status(404).json({ success: false, message: "Project not found." });

  const analyses = await Analysis.find({ project: req.params.projectId })
    .sort({ createdAt: -1 })
    .limit(20)
    .populate("documents", "originalName fileType")
    .lean();

  res.json({ success: true, count: analyses.length, data: analyses });
};

// GET /api/analysis/single/:id
export const getSingleAnalysis = async (req, res) => {
  const analysis = await Analysis.findOne({
    _id: req.params.id,
    createdBy: req.user._id,
  }).populate("documents", "originalName fileType");

  if (!analysis) return res.status(404).json({ success: false, message: "Analysis not found." });
  res.json({ success: true, data: analysis });
};
