import Candidate from '../../database/models/candidate.js';

export const getCandidateProfile = async (req, res) => {
  try {
    const candidateId = req.user.id; // from JWT

    const candidate = await Candidate.findById(candidateId)
      .select("-password"); // never send password

    if (!candidate) {
      return res.status(404).json({ message: "Candidate not found" });
    }

    res.status(200).json(candidate);

  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};