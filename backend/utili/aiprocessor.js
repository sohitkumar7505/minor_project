import { PDFParse } from "pdf-parse";
import mammoth from "mammoth";

export async function extractRawText(buffer, mimeType) {
  // ---- PDF ----
  if (mimeType === "application/pdf") {
    const parser = new PDFParse({ data: buffer });
    const result = await parser.getText();
    await parser.destroy(); // IMPORTANT: free memory
    return result.text;
  }

  // ---- DOCX ----
  if (
    mimeType ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    mimeType === "application/msword"
  ) {
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  }

  throw new Error("Unsupported file type");
}