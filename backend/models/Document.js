import mongoose from "mongoose";

const documentSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    originalName: {
      type: String,
      required: true,
    },
    fileType: {
      type: String,
      enum: ["10k", "financial", "investor", "market", "custom"],
      default: "custom",
    },
    mimeType: { type: String },
    fileSize: { type: Number }, // bytes
    pageCount: { type: Number },

    // Cloudinary storage
    cloudinaryUrl: { type: String },
    cloudinaryPublicId: { type: String },

    // Extracted text content (for RAG)
    extractedText: {
      type: String,
      select: false, // don't return by default (large field)
    },
    textLength: { type: Number, default: 0 },
    extractionStatus: {
      type: String,
      enum: ["pending", "processing", "done", "failed"],
      default: "pending",
    },
    extractionError: { type: String },

    // Chunked text for vector search (future)
    chunks: [
      {
        index: Number,
        text: String,
        startPage: Number,
        endPage: Number,
      },
    ],
  },
  { timestamps: true }
);

export default mongoose.model("Document", documentSchema);
