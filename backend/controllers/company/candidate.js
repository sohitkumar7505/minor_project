import Candidate from '../../database/models/candidate.js';

// GET /api/company/candidate/:candidateId
export const getCandidateById = async (req, res) => {
  try {
    const { candidateId } = req.params;
    
    // In a real application, you might want to verify the company has access to this candidate
    // (e.g. candidate has applied to a job from this company), but for this scope we'll allow it.
    
    const candidate = await Candidate.findById(candidateId)
      .select('-password -__v')
      .lean();

    if (!candidate) {
      return res.status(404).json({ success: false, message: 'Candidate not found' });
    }

    return res.status(200).json({
      success: true,
      data: candidate
    });

  } catch (error) {
    console.error('Error fetching candidate:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
