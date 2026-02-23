import fs from "fs";
import Candidate from "../../database/models/candidate.js";
import { processResume } from "../../utili/resumeutilis.js";

export const uploadResumeController = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const { rawText, parsedData, aiData } = await processResume(
      req.file.path,
      req.file.mimetype
    );

    const candidate = new Candidate({
      personalInfo: parsedData.personalInfo,
      skills: parsedData.skills,
      experienceLevel: parsedData.professional.experienceLevel,
      resume: {
        resumeText: rawText,
        resumeUrl: req.file.path
      },
      aiProfile: {
        skillVector: aiData.embedding || [],
        profileScore: 0
      }
    });

    await candidate.save();

    // Return parsed data for frontend to auto-fill form
    res.status(201).json({
      message: "Resume uploaded successfully",
      candidateId: candidate._id,
      parsedData: {
        personalInfo: parsedData.personalInfo,
        skills: parsedData.skills,
        experienceLevel: parsedData.professional.experienceLevel
      }
    });

  } catch (error) {
    console.error("Resume upload error:", error);
    if (req.file) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (e) {
        console.error("Error deleting file:", e);
      }
    }
    res.status(500).json({ message: error.message || "Resume upload failed" });
  }
};
