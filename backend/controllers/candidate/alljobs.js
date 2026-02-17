import Candidate from '../../database/models/candidate.js';
import Internship from '../../database/models/internshipprofile.js';
import Application from '../../database/models/application.js';

// GET /api/candidate/all-jobs

export const getAllJobs = async (req, res) => {
  try {
    const internships = await Internship.find({
      deadline: { $gte: new Date() } // only active jobs
    })
      .populate('companyId', 'companyName personalInfo.name')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: internships.length,
      data: internships
    });

  } catch (error) {
    console.error('Error fetching all jobs:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};
