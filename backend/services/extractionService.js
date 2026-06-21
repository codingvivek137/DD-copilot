import pdf from "pdf-parse";
import mammoth from "mammoth";
import * as XLSX from "xlsx";

/**
 * Extract text directly from an in-memory file buffer.
 * The buffer comes from multer's memoryStorage (req.file.buffer),
 * so no network round-trip to Cloudinary is needed for extraction.
 */
export const extractText = async (buffer, mimeType) => {
  try {
    // PDF
    if (mimeType === "application/pdf") {
      const data = await pdf(buffer);
      return {
        text: data.text,
        pageCount: data.numpages,
      };
    }

    // DOCX
    if (mimeType.includes("wordprocessingml")) {
      const result = await mammoth.extractRawText({ buffer });
      return { text: result.value, pageCount: null };
    }

    // XLSX / CSV
    if (mimeType.includes("spreadsheetml") || mimeType === "text/csv") {
      const workbook = XLSX.read(buffer, { type: "buffer" });
      let text = "";
      workbook.SheetNames.forEach((sheetName) => {
        const sheet = workbook.Sheets[sheetName];
        text += `\n=== Sheet: ${sheetName} ===\n`;
        text += XLSX.utils.sheet_to_csv(sheet);
      });
      return { text, pageCount: null };
    }

    // Plain text
    if (mimeType === "text/plain") {
      return { text: buffer.toString("utf-8"), pageCount: null };
    }

    throw new Error(`Unsupported mime type: ${mimeType}`);
  } catch (err) {
    throw new Error(`Text extraction failed: ${err.message}`);
  }
};

/**
 * Split text into chunks (for future vector DB integration)
 */
export const chunkText = (text, chunkSize = 1500, overlap = 200) => {
  const chunks = [];
  let start = 0;
  while (start < text.length) {
    const end = Math.min(start + chunkSize, text.length);
    chunks.push({ index: chunks.length, text: text.slice(start, end) });
    start += chunkSize - overlap;
  }
  return chunks;
};

/**
 * Detect document type from filename
 */
export const detectDocType = (filename) => {
  const n = filename.toLowerCase();
  if (n.includes("10k") || n.includes("annual") || n.includes("10-k")) return "10k";
  if (n.includes("financial") || n.includes("earnings") || n.includes("income") || n.includes("balance")) return "financial";
  if (n.includes("investor") || n.includes("deck") || n.includes("pitch") || n.includes("series")) return "investor";
  if (n.includes("market") || n.includes("report") || n.includes("industry")) return "market";
  return "custom";
};
