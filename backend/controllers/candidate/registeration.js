import Candidate from '../../database/models/candidate.js';

import bcrypt from 'bcryptjs';
export const Registeration = async (req, res) => {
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
      internshipType,
      password
    } = req.body;

    if (!candidateId) {
      return res.status(400).json({ message: 'Candidate ID is required' });
    }

    const candidate = await Candidate.findById(candidateId);
    if (!candidate) {
      return res.status(404).json({ message: 'Candidate not found' });
    }

    candidate.personalInfo.name = name || candidate.personalInfo.name;
    candidate.personalInfo.email = email || candidate.personalInfo.email;
    candidate.personalInfo.phone = phone || candidate.personalInfo.phone;
    candidate.personalInfo.location = location || candidate.personalInfo.location;

    candidate.skills.technical = technicalSkills || candidate.skills.technical || [];
    candidate.skills.soft = softSkills || candidate.skills.soft || [];

    candidate.experienceLevel = experienceLevel || candidate.experienceLevel;
    candidate.preferences.domains = domains || candidate.preferences.domains || [];
    candidate.preferences.internshipType = internshipType || candidate.preferences.internshipType || [];
    if (password) {
      const salt = await bcrypt.genSalt(10);
      candidate.password = await bcrypt.hash(password, salt);
    }

    candidate.profileCompleted = true;

    await candidate.save();

    res.status(200).json({
      message: 'Candidate registered successfully',
      candidateId: candidate._id,
      candidate
    });

  } catch (error) {
    console.error('Candidate register error:', error);
    res.status(500).json({ message: 'Server error during candidate registration', error: error.message });
  }
};

