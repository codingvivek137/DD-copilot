import { v2 as cloudinary } from "cloudinary";
import multer from "multer";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/csv",
  "text/plain",
];

// Multer keeps the file in memory (as a Buffer) instead of writing to disk
// or depending on the unmaintained multer-storage-cloudinary package,
// which only supports cloudinary v1 and breaks on v2.
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 }, // 20MB
  fileFilter: (req, file, cb) => {
    if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`File type ${file.mimetype} not supported`), false);
    }
  },
});

/**
 * Streams a file buffer (from multer memoryStorage) up to Cloudinary.
 * Use this in controllers after `upload.single("file")` middleware runs.
 *
 * @param {Buffer} buffer  req.file.buffer
 * @param {string} originalName  req.file.originalname (used for public_id)
 * @returns {Promise<{ url: string, publicId: string }>}
 */
export const uploadBufferToCloudinary = (buffer, originalName) =>
  new Promise((resolve, reject) => {
    const safeName = originalName.replace(/\.[^/.]+$/, "").replace(/[^a-zA-Z0-9-_]/g, "_");
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "dd-copilot/documents",
        resource_type: "raw",
        public_id: `${safeName}-${Date.now()}`,
      },
      (error, result) => {
        if (error) return reject(error);
        resolve({ url: result.secure_url, publicId: result.public_id });
      }
    );
    stream.end(buffer);
  });

export { cloudinary };
