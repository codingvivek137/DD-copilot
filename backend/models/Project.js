import mongoose from "mongoose";

const projectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Project name is required"],
      trim: true,
      maxlength: [120, "Project name too long"],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, "Description too long"],
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ["active", "archived", "completed"],
      default: "active",
    },
    tags: [{ type: String, trim: true }],
    targetCompany: {
      type: String,
      trim: true,
    },
    dealType: {
      type: String,
      enum: ["acquisition", "investment", "partnership", "ipo", "other"],
      default: "other",
    },
    documentCount: { type: Number, default: 0 },
    analysisCount: { type: Number, default: 0 },
    lastAnalyzed: { type: Date },
  },
  { timestamps: true }
);

export default mongoose.model("Project", projectSchema);
