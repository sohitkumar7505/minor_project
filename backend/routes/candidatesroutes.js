import express from 'express';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import axios from 'axios';
import Candidate from '../database/models/candidate.js';
import { extractRawText, parseResumeText, generateVectorEmbedding } from '../utili/aiprocessor.js';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

// --- Multer Storage Configuration ---
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadPath = path.join(__dirname, '..', 'uploads');
        // Ensure the directory exists
        if (!fs.existsSync(uploadPath)) {
            fs.mkdirSync(uploadPath);
        }
        cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
        // Prepend timestamp to avoid collisions
        cb(null, Date.now() + '-' + file.originalname);
    }
});
const upload = multer({ 
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
    fileFilter: (req, file, cb) => {
        if (file.mimetype === 'application/pdf' || 
            file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
            file.mimetype === 'application/msword' // doc files
        ) {
            cb(null, true);
        } else {
            cb(new Error('Only PDF and DOCX files are allowed!'), false);
        }
    }
});

router.post(
  '/resume/upload',
  upload.single('resume'),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: 'No file uploaded.' });
      }

      const filePath = req.file.path;
      const mimeType = req.file.mimetype;

      // 1. Extract raw text
      const buffer = fs.readFileSync(filePath);
      const rawText = await extractRawText(buffer, mimeType);

      if (!rawText) {
        return res.status(500).json({ message: 'Failed to extract text from resume.' });
      }

      // 2. Parse resume text
      const parsedData = parseResumeText(rawText);

      // 3. CREATE Candidate document
      const candidate = new Candidate({
        personalInfo: {
          name: parsedData.personalInfo?.name || '',
          email: parsedData.personalInfo?.email || '',
          phone: parsedData.personalInfo?.phone || '',
          location: parsedData.personalInfo?.location || ''
        },

        skills: {
          technical: parsedData.skills?.technical || [],
          soft: parsedData.skills?.soft || []
        },

        experienceLevel: parsedData.professional?.experienceLevel || 'Fresher',

        resume: {
          resumeText: rawText,
          resumeUrl: filePath
        }
      });

      // 4. SAVE to MongoDB
      await candidate.save();

      // 5. Response
      res.status(201).json({
        message: 'Resume uploaded & candidate saved successfully.',
        candidateId: candidate._id,
        parsedData
      });

    } catch (error) {
      console.error('Resume upload error:', error);

      if (req.file) fs.unlinkSync(req.file.path);

      res.status(500).json({
        message: 'Server error during file processing.',
        error: error.message
      });
    }
  }
);

router.post("/candidate/register", async (req, res) => {
  try {
    const {
      candidateId,
      name,
      email,
      phone,
      location,
      technicalSkills,
      softSkills,
      experienceLevel,
      domains,
      internshipType
    } = req.body;
   console.log("Registering candidate:", candidateId);
   console.log("Received data:", req.body);
    if (!candidateId) {
      return res.status(400).json({ message: "Candidate ID is required" });
    }

    // 1. Find candidate
    const candidate = await Candidate.findById(candidateId);
    if (!candidate) {
      return res.status(404).json({ message: "Candidate not found" });
    }
     
    // 2. Update candidate fields
    candidate.personalInfo.name = name || candidate.personalInfo.name;
    candidate.personalInfo.email = email || candidate.personalInfo.email;
    candidate.personalInfo.phone = phone || candidate.personalInfo.phone;
    candidate.personalInfo.location = location || candidate.personalInfo.location;

    candidate.skills.technical = technicalSkills || candidate.skills.technical;
    candidate.skills.soft = softSkills || candidate.skills.soft;

    candidate.experienceLevel = experienceLevel || candidate.experienceLevel;
    candidate.domains = domains || [];
    candidate.preferences.internshipType = internshipType || [];

    // 3. Generate vector embedding (resume + skills)
    const embeddingText = `
      ${candidate.resume.resumeText}
      ${technicalSkills?.join(" ")}
      ${softSkills?.join(" ")}
      ${domains?.join(" ")}
    `;

    try {
      candidate.embedding = await generateVectorEmbedding(embeddingText);
    } catch (err) {
      console.warn("⚠️ Embedding generation failed:", err.message);
    }

    // 4. Mark profile completed
    candidate.profileCompleted = true;

    // 5. Save
    await candidate.save();

    res.status(200).json({
      message: "Candidate registered successfully",
      candidateId: candidate._id,
      candidate
    });

  } catch (error) {
    console.error("Candidate register error:", error);
    res.status(500).json({
      message: "Server error during candidate registration",
      error: error.message
    });
  }
});

export default router;