import { createRequire } from "module";
import mammoth from "mammoth";

// pdf-parse v2.x exports a named class `PDFParse`, not a callable function.
// We must use createRequire to load it in ESM context.
const require = createRequire(import.meta.url);
const { PDFParse } = require("pdf-parse");

/**
 * Extract raw text from a buffer depending on MIME type.
 * @param {Buffer} buffer
 * @param {string} mimeType
 * @returns {Promise<string>}
 */
export async function extractRawText(buffer, mimeType) {
  const type = (mimeType || "").toLowerCase();

  // ---- PDF ----
  if (type === "application/pdf" || type.includes("pdf")) {
    try {
      const parser = new PDFParse({ data: buffer });
      const result = await parser.getText();
      // pdf-parse v2 puts extracted text in result.text
      const text = result?.text?.trim();
      if (!text) throw new Error("pdf-parse returned empty text.");
      return text;
    } catch (err) {
      console.error("[aiprocessor] PDFParse error:", err.message);
      throw new Error("PDF text extraction failed: " + err.message);
    }
  }

  // ---- DOCX / DOC ----
  if (
    type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    type === "application/msword" ||
    type.includes("word")
  ) {
    try {
      const result = await mammoth.extractRawText({ buffer });
      const text = result?.value?.trim();
      if (!text) throw new Error("mammoth returned empty text.");
      return text;
    } catch (err) {
      console.error("[aiprocessor] mammoth error:", err.message);
      throw new Error("DOCX text extraction failed: " + err.message);
    }
  }

  throw new Error(`Unsupported file type: ${mimeType}`);
}