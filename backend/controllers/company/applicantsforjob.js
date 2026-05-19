import Application from '../../database/models/application.js';
import Candidate from '../../database/models/candidate.js';
import Internship from '../../database/models/internshipprofile.js';
import { computeApplicationScore } from '../../services/scoringservice.js';

// GET /api/company/jobs/:jobId/applicants?sort=score|date
export const getApplicantsForJob = async (req, res) => {
  try {
    const companyId = req.user.id;
    const { jobId } = req.params;
    const sortBy = req.query.sort || 'score'; // 'score' or 'date'

    // Verify the job belongs to the company
    const internship = await Internship.findOne({ _id: jobId, companyId });
    if (!internship) {
      return res.status(404).json({
        success: false,
        message: 'Job not found or does not belong to your company',
      });
    }

    // Fetch all applications for this job
    let applications = await Application.find({ internshipId: jobId })
      .populate({
        path: 'candidateId',
        select: 'personalInfo education skills experienceLevel resume profileCompleted aiProfile',
      });

    // Sort by AI score (desc) or date (desc)
    if (sortBy === 'score') {
      applications = applications.sort((a, b) => (b.aiScore || 0) - (a.aiScore || 0));
    } else {
      applications = applications.sort(
        (a, b) => new Date(b.appliedAt) - new Date(a.appliedAt)
      );
    }

    return res.status(200).json({
      success: true,
      count: applications.length,
      sortedBy: sortBy,
      job: {
        id: internship._id,
        title: internship.title,
        location: internship.location,
        stipend: internship.stipend,
        internshipType: internship.internshipType,
        description: internship.description,
      },
      data: applications,
    });

  } catch (error) {
    console.error('Error fetching applicants:', error);
    res.status(500).json({ success: false, message: 'Server error: ' + error.message });
  }
};

// PUT /api/company/jobs/:jobId/applicants/:applicationId/status
export const updateApplicationStatus = async (req, res) => {
  try {
    const companyId = req.user.id;
    const { jobId, applicationId } = req.params;
    const { status } = req.body;

    const validStatuses = ['applied', 'shortlisted', 'interview', 'selected', 'rejected'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Must be one of: ' + validStatuses.join(', '),
      });
    }

    const internship = await Internship.findOne({ _id: jobId, companyId });
    if (!internship) {
      return res.status(404).json({
        success: false,
        message: 'Job not found or does not belong to your company',
      });
    }

    const application = await Application.findOneAndUpdate(
      { _id: applicationId, internshipId: jobId },
      { status },
      { new: true }
    ).populate({
      path: 'candidateId',
      select: 'personalInfo education skills experienceLevel resume profileCompleted aiProfile',
    });

    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }

    return res.status(200).json({
      success: true,
      message: 'Application status updated successfully',
      data: application,
    });

  } catch (error) {
    console.error('Error updating application status:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// POST /api/company/jobs/:jobId/applicants/:applicationId/rescore
// Recomputes AI score for a specific application on demand
export const rescoreApplication = async (req, res) => {
  try {
    const companyId = req.user.id;
    const { jobId, applicationId } = req.params;

    const internship = await Internship.findOne({ _id: jobId, companyId });
    if (!internship) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }

    const application = await Application.findOne({ _id: applicationId, internshipId: jobId })
      .populate({ path: 'candidateId', select: 'personalInfo skills experienceLevel resume aiProfile' });

    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }

    const { score, remarks } = await computeApplicationScore(
      application.candidateId,
      internship
    );

    application.aiScore = score;
    application.aiRemarks = remarks;
    await application.save();

    return res.status(200).json({
      success: true,
      message: 'Score recomputed successfully',
      data: { applicationId, aiScore: score, aiRemarks: remarks },
    });

  } catch (error) {
    console.error('Error rescoring application:', error);
    res.status(500).json({ success: false, message: 'Server error: ' + error.message });
  }
};