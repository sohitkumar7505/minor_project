import fs from "fs";
import Candidate from "../../database/models/candidate.js";
import { processResume } from "../../utili/resumeutilis.js";

export const uploadResumeController = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const { rawText, parsedData } = await processResume(
      req.file.path,
      req.file.mimetype
    );

    // Safely access nested fields with defaults
    const personalInfo = parsedData?.personalInfo || {};
    const skills = parsedData?.skills || { technical: [], soft: [] };
    const professional = parsedData?.professional || {};
    const education = parsedData?.education || [];
    const experienceLevel =
      professional.experienceLevel || "Fresher";

    const candidate = new Candidate({
      personalInfo: {
        name: personalInfo.name || "",
        email: personalInfo.email || "",
        phone: personalInfo.phone || "",
        location: personalInfo.location || "",
      },
      skills: {
        technical: Array.isArray(skills.technical) ? skills.technical : [],
        soft: Array.isArray(skills.soft) ? skills.soft : [],
      },
      education: Array.isArray(education) ? education : [],
      experienceLevel,
      resume: {
        // Store the raw text — required for AI scoring at application time
        resumeText: rawText || "",
        resumeUrl: req.file.path,
      },
      aiProfile: {
        skillVector: [],
        profileScore: 0,
      },
    });

    await candidate.save();

    // Clean up uploaded file from disk after saving text to DB
    // (optional — keep the file if you want the URL to serve the PDF)
    // fs.unlinkSync(req.file.path);

    return res.status(201).json({
      message: "Resume uploaded and parsed successfully",
      candidateId: candidate._id,
      parsedData: {
        personalInfo: candidate.personalInfo,
        skills: candidate.skills,
        education: candidate.education,
        experienceLevel: candidate.experienceLevel,
      },
    });

  } catch (error) {
    console.error("[ResumeUpload] Error:", error.message);

    // Clean up on failure
    if (req.file) {
      try { fs.unlinkSync(req.file.path); } catch (_) { /* ignore */ }
    }

    return res.status(500).json({
      message: error.message || "Resume upload failed",
    });
  }
};
