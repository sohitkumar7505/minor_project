import Candidate from '../../database/models/candidate.js';

export const createEmptyCandidate = async (req, res) => {
  try {
    const candidate = new Candidate({
      personalInfo: {
        name: "",
        email: "",
        phone: "",
        location: ""
      },
      skills: {
        technical: [],
        soft: []
      },
      preferences: {
        domains: [],
        internshipType: []
      },
      experienceLevel: "",
      resume: null,
      aiProfile: {
        skillVector: [],
        profileScore: 0
      },
      profileCompleted: false
    });

    await candidate.save();

    res.status(201).json({
      message: "Empty candidate created",
      candidateId: candidate._id
    });

  } catch (error) {
    console.error("Create empty candidate error:", error);
    res.status(500).json({
      message: "Failed to create candidate",
      error: error.message
    });
  }
};
