import Application from '../../database/models/application.js';
import Internship from '../../database/models/internshipprofile.js';

// GET /api/company/jobs/:jobId/applicants
export const getApplicantsForJob = async (req, res) => {
  try {
    const companyId = req.user.id;
    const { jobId } = req.params;

    // Verify the job belongs to the company
    const internship = await Internship.findOne({
      _id: jobId,
      companyId: companyId
    });

    if (!internship) {
      return res.status(404).json({
        success: false,
        message: 'Job not found or does not belong to your company'
      });
    }

    // Get all applications for this job
    const applications = await Application.find({ internshipId: jobId })
      .populate({
        path: 'candidateId',
        select: 'personalInfo education skills experienceLevel resume profileCompleted aiProfile'
      })
      .sort({ appliedAt: -1 });

    res.status(200).json({
      success: true,
      count: applications.length,
      job: {
        id: internship._id,
        title: internship.title,
        location: internship.location,
        stipend: internship.stipend
      },
      data: applications
    });

  } catch (error) {
    console.error('Error fetching applicants:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// PUT /api/company/jobs/:jobId/applicants/:applicationId/status
export const updateApplicationStatus = async (req, res) => {
  try {
    const companyId = req.user.id;
    const { jobId, applicationId } = req.params;
    const { status } = req.body;

    // Valid statuses
    const validStatuses = ['applied', 'shortlisted', 'interview', 'selected', 'rejected'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Must be one of: ' + validStatuses.join(', ')
      });
    }

    // Verify the job belongs to the company
    const internship = await Internship.findOne({
      _id: jobId,
      companyId: companyId
    });

    if (!internship) {
      return res.status(404).json({
        success: false,
        message: 'Job not found or does not belong to your company'
      });
    }

    // Find and update the application
    const application = await Application.findOneAndUpdate(
      { _id: applicationId, internshipId: jobId },
      { status },
      { new: true }
    ).populate({
      path: 'candidateId',
      select: 'personalInfo education skills experienceLevel resume profileCompleted aiProfile'
    });

    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Application status updated successfully',
      data: application
    });

  } catch (error) {
    console.error('Error updating application status:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};