import Application from '../../database/models/application.js';

// GET /api/candidate/jobs-applied
export const getAppliedJobs = async (req, res) => {
  try {
    const candidateId = req.user.id;

    const applications = await Application.find({ candidateId })
      .populate({
        path: 'internshipId',
        select: 'title description location internshipType stipend durationMonths companyId'
      })
      .populate({
        path: 'companyId',
        select: 'companyName personalInfo.name'
      })
      .sort({ appliedAt: -1 });

    res.status(200).json({
      success: true,
      count: applications.length,
      data: applications
    });

  } catch (error) {
    console.error('Error fetching applied jobs:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};