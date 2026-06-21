import Project from "../models/Project.js";
import Document from "../models/Document.js";
import Analysis from "../models/Analysis.js";

// GET /api/projects
export const getProjects = async (req, res) => {
  const projects = await Project.find({ owner: req.user._id })
    .sort({ updatedAt: -1 })
    .lean();
  res.json({ success: true, count: projects.length, data: projects });
};

// POST /api/projects
export const createProject = async (req, res) => {
  const { name, description, targetCompany, dealType, tags } = req.body;
  if (!name) return res.status(400).json({ success: false, message: "Project name required." });

  const project = await Project.create({
    name,
    description,
    targetCompany,
    dealType,
    tags,
    owner: req.user._id,
  });
  res.status(201).json({ success: true, data: project });
};

// GET /api/projects/:id
export const getProject = async (req, res) => {
  const project = await Project.findOne({ _id: req.params.id, owner: req.user._id });
  if (!project) return res.status(404).json({ success: false, message: "Project not found." });
  res.json({ success: true, data: project });
};

// PATCH /api/projects/:id
export const updateProject = async (req, res) => {
  const project = await Project.findOneAndUpdate(
    { _id: req.params.id, owner: req.user._id },
    req.body,
    { new: true, runValidators: true }
  );
  if (!project) return res.status(404).json({ success: false, message: "Project not found." });
  res.json({ success: true, data: project });
};

// DELETE /api/projects/:id
export const deleteProject = async (req, res) => {
  const project = await Project.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
  if (!project) return res.status(404).json({ success: false, message: "Project not found." });

  // Cascade delete documents and analyses
  await Document.deleteMany({ project: req.params.id });
  await Analysis.deleteMany({ project: req.params.id });

  res.json({ success: true, message: "Project and all associated data deleted." });
};
