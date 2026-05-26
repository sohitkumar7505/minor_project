import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import Candidate from "../../database/models/candidate.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const viewResumeController = async (req, res) => {
  try {
    const { candidateId } = req.params;
    
    const candidate = await Candidate.findById(candidateId);
    if (!candidate) {
      return res.status(404).json({ message: "Candidate not found" });
    }

    if (!candidate.resume || !candidate.resume.resumeUrl) {
      return res.status(404).json({ message: "No resume found for this candidate" });
    }

    let filePath = candidate.resume.resumeUrl;

    // Check if the path exists directly
    if (!fs.existsSync(filePath)) {
      // Try resolving filename in the uploads directory relative to backend/
      const filename = path.basename(filePath);
      filePath = path.join(__dirname, "..", "..", "uploads", filename);
    }

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: "Resume file does not exist on server" });
    }

    // Set appropriate headers to let the browser know how to handle the file
    const ext = path.extname(filePath).toLowerCase();
    if (ext === ".pdf") {
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", "inline; filename=" + path.basename(filePath));
    } else if (ext === ".docx") {
      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    } else if (ext === ".doc") {
      res.setHeader("Content-Type", "application/msword");
    }

    return res.sendFile(filePath);
  } catch (error) {
    console.error("[ViewResume] Error:", error.message);
    return res.status(500).json({ message: "Internal server error while retrieving resume" });
  }
};
