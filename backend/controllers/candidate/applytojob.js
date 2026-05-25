import Application from '../../database/models/application.js';
import Candidate from '../../database/models/candidate.js';
import Internship from '../../database/models/internshipprofile.js';
import { computeApplicationScore } from '../../services/scoringservice.js';

// POST /api/candidate/apply
export const applyToJob = async (req, res) => {
  try {
    const candidateId = req.user.id;
    const { internshipId } = req.body;

    if (!internshipId) {
      return res.status(400).json({ success: false, message: 'Internship ID is required' });
    }

    // Fetch job and candidate in parallel
    const [internship, candidate, existingApplication] = await Promise.all([
      Internship.findById(internshipId),
      Candidate.findById(candidateId),
      Application.findOne({ candidateId, internshipId }),
    ]);

    if (!internship) {
      return res.status(404).json({ success: false, message: 'Internship not found' });
    }

    if (!candidate) {
      return res.status(404).json({ success: false, message: 'Candidate not found' });
    }

    if (existingApplication) {
      return res.status(400).json({
        success: false,
        message: 'You have already applied to this internship',
      });
    }

    // ── Compute AI match score ──────────────────────────────────────────
    let aiScore = 0;
    let aiRemarks = '';

    try {
      const result = await computeApplicationScore(candidate, internship);
      aiScore = result.score;
      aiRemarks = result.remarks;
    } catch (scoringError) {
      // Non-fatal — application still goes through even if scoring fails
      console.error('[applyToJob] Scoring error (non-fatal):', scoringError.message);
      aiScore = 0;
      aiRemarks = 'Score could not be computed at this time.';
    }
    // ───────────────────────────────────────────────────────────────────

    // Save application with score
    const application = await Application.create({
      candidateId,
      internshipId,
      companyId: internship.companyId,
      resumeSnapshot: candidate.resume?.resumeText?.substring(0, 2000) || '',
      aiScore,
      aiRemarks,
      status: 'applied',
    });

    // Also update the candidate's profileScore with a running average
    // so it reflects their overall quality across all applications
    const allApps = await Application.find({ candidateId, aiScore: { $gt: 0 } });
    if (allApps.length > 0) {
      const avg = Math.round(
        allApps.reduce((sum, a) => sum + (a.aiScore || 0), 0) / allApps.length
      );
      await Candidate.findByIdAndUpdate(candidateId, {
        'aiProfile.profileScore': avg,
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Application submitted successfully',
      data: {
        applicationId: application._id,
        aiScore,
        aiRemarks,
        status: application.status,
      },
    });

  } catch (error) {
    console.error('Error applying to job:', error);
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: 'You have already applied to this internship' });
    }
    res.status(500).json({ success: false, message: 'Server error: ' + error.message });
  }
};
