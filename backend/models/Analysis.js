import mongoose from "mongoose";

const insightItemSchema = new mongoose.Schema({
  text: String,
  source: String,
  page: Number,
  severity: { type: String, enum: ["high", "medium", "low", null] },
});

const sectionSchema = new mongoose.Schema({
  type: { type: String, enum: ["risk", "opportunity", "summary", "financial"] },
  title: String,
  severity: { type: String, enum: ["high", "medium", "low", null] },
  items: [insightItemSchema],
});

const scoreCardSchema = new mongoose.Schema({
  label: String,
  value: String,
  color: { type: String, enum: ["red", "green", "amber", "cyan"] },
});

const analysisSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    documents: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Document",
      },
    ],

    // Input
    mode: {
      type: String,
      enum: ["full", "risk", "growth", "exec", "financial", "competitive"],
      required: true,
    },
    query: { type: String, required: true },

    // Output (Claude's structured response)
    result: {
      mode: String,
      summary: String,
      sections: [sectionSchema],
      scoreCard: [scoreCardSchema],
      confidence: Number,
      processingNote: String,
    },

    // Meta
    status: {
      type: String,
      enum: ["processing", "done", "failed"],
      default: "processing",
    },
    errorMessage: { type: String },
    tokensUsed: { type: Number },
    durationMs: { type: Number },
  },
  { timestamps: true }
);

export default mongoose.model("Analysis", analysisSchema);
