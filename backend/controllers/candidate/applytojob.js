import Application from '../../database/models/application.js';
import Candidate from '../../database/models/candidate.js';
import Internship from '../../database/models/internshipprofile.js';

// POST /api/candidate/apply

export const applyToJob = async (req, res) => {
  try {
    const candidateId = req.user.id;
    const { internshipId } = req.body;

    if (!internshipId) {
      return res.status(400).json({
        success: false,
        message: 'Internship ID is required'
      });
    }

    const internship = await Internship.findById(internshipId);
    if (!internship) {
      return res.status(404).json({
        success: false,
        message: 'Internship not found'
      });
    }

    const existingApplication = await Application.findOne({
      candidateId,
      internshipId
    });

    if (existingApplication) {
      return res.status(400).json({
        success: false,
        message: 'You have already applied to this internship'
      });
    }

    const application = await Application.create({
      candidateId,
      internshipId,
      companyId: internship.companyId,
      status: 'applied'
    });

    res.status(201).json({
      success: true,
      message: 'Application submitted successfully',
      data: application
    });

  } catch (error) {
    console.error('Error applying to job:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};
