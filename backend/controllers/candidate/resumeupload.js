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
        profileScore: aiData.profileScore || 0
      }
    });

    await candidate.save();

    res.status(201).json({
      message: "Resume uploaded successfully",
      candidateId: candidate._id
    });

  } catch (error) {
    if (req.file) fs.unlinkSync(req.file.path);
    res.status(500).json({ message: error.message });
  }
};
