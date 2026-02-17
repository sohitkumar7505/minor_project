import Candidate from '../../database/models/candidate.js';
import Internship from '../../database/models/internshipprofile.js';

// GET /api/candidate/jobs-matched
export const getMatchedJobs = async (req, res) => {
  try {
    const candidateId = req.user.id;

    const candidate = await Candidate.findById(candidateId);
    if (!candidate) {
      return res.status(404).json({
        success: false,
        message: 'Candidate not found'
      });
    }

    // Build match criteria based on candidate preferences
    const matchCriteria = {
      deadline: { $gte: new Date() } // only active jobs
    };

    // Match by preferred domains (if specified)
    if (candidate.preferences?.domains?.length > 0) {
      // For now, simple matching - in future could use AI embeddings
      // This is a placeholder for domain matching
    }

    // Match by preferred internship type
    if (candidate.preferences?.internshipType?.length > 0) {
      matchCriteria.internshipType = { $in: candidate.preferences.internshipType };
    }

    // Match by preferred location
    if (candidate.preferences?.location?.length > 0) {
      matchCriteria.location = { $in: candidate.preferences.location };
    }

    // For now, return all active jobs (since AI matching not implemented)
    // In future, sort by AI match score
    const matchedJobs = await Internship.find(matchCriteria)
      .populate('companyId', 'companyName personalInfo.name')
      .sort({ createdAt: -1 })
      .limit(20); // Limit to prevent too many results

    res.status(200).json({
      success: true,
      count: matchedJobs.length,
      data: matchedJobs
    });

  } catch (error) {
    console.error('Error fetching matched jobs:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};