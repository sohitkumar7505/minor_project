import CandidateMemory from '../../database/models/candidateMemory.js';

/**
 * Get candidate intelligence profile.
 * GET /api/memory/intelligence/:candidateId
 */
export async function getIntelligence(req, res) {
  try {
    const { candidateId } = req.params;
    const memory = await CandidateMemory.findOne({ candidateId }).lean();

    if (!memory) {
      return res.status(404).json({
        message: 'No intelligence profile found for this candidate.',
        data: null,
      });
    }

    return res.json({ data: memory });
  } catch (error) {
    console.error('[Memory] getIntelligence error:', error.message);
    return res.status(500).json({ message: 'Failed to fetch intelligence profile.' });
  }
}

/**
 * Trigger intelligence profile build via Python AI service.
 * POST /api/memory/intelligence/build
 * Body: { candidateId }
 */
export async function buildIntelligence(req, res) {
  try {
    const { candidateId } = req.body;

    if (!candidateId) {
      return res.status(400).json({ message: 'candidateId is required.' });
    }

    const aiServiceUrl = process.env.PYTHON_AI_SERVICE_URL || 'http://localhost:8001';

    const response = await fetch(`${aiServiceUrl}/api/build-intelligence`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ candidate_id: candidateId }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      return res.status(response.status).json({
        message: 'AI service failed to build intelligence.',
        error: errorText,
      });
    }

    const result = await response.json();

    // Save intelligence profile to MongoDB
    await CandidateMemory.updateOne(
      { candidateId },
      {
        $set: {
          intelligenceProfile: result.intelligence || {},
          updatedAt: new Date(),
        },
      },
      { upsert: true }
    );

    return res.json({
      message: 'Intelligence profile built successfully.',
      data: result.intelligence,
    });
  } catch (error) {
    console.error('[Memory] buildIntelligence error:', error.message);
    return res.status(500).json({ message: 'Failed to build intelligence profile.' });
  }
}

/**
 * Get growth timeline.
 * GET /api/memory/growth/:candidateId
 */
export async function getGrowthTimeline(req, res) {
  try {
    const { candidateId } = req.params;
    const memory = await CandidateMemory.findOne(
      { candidateId },
      { growthTimeline: 1, technicalAvg: 1, communicationAvg: 1, confidenceAvg: 1, interviewCount: 1 }
    ).lean();

    if (!memory) {
      return res.json({
        data: {
          growthTimeline: [],
          interviewCount: 0,
          technicalAvg: 0,
          communicationAvg: 0,
          confidenceAvg: 0,
        },
      });
    }

    return res.json({ data: memory });
  } catch (error) {
    console.error('[Memory] getGrowthTimeline error:', error.message);
    return res.status(500).json({ message: 'Failed to fetch growth timeline.' });
  }
}

/**
 * Get coaching recommendations.
 * GET /api/memory/coaching/:candidateId
 */
export async function getCoachingRecommendations(req, res) {
  try {
    const { candidateId } = req.params;
    const memory = await CandidateMemory.findOne(
      { candidateId },
      {
        coachingRecommendations: 1,
        weakTopicsHistory: 1,
        weaknesses: 1,
        strengths: 1,
        topicMastery: 1,
        growthTimeline: 1,
        interviewCount: 1,
      }
    ).lean();

    if (!memory) {
      return res.json({
        data: {
          coaching: [],
          weakTopics: [],
          interviewCount: 0,
        },
      });
    }

    // Compute trend from growth timeline
    const timeline = memory.growthTimeline || [];
    let trend = 'stable';
    if (timeline.length >= 3) {
      const recent = timeline.slice(-3).map((g) => g.technicalScore || 0);
      const older = timeline.length >= 6
        ? timeline.slice(-6, -3).map((g) => g.technicalScore || 0)
        : [0];
      const recentAvg = recent.reduce((a, b) => a + b, 0) / recent.length;
      const olderAvg = older.reduce((a, b) => a + b, 0) / older.length;
      if (recentAvg > olderAvg + 0.5) trend = 'improving';
      else if (recentAvg < olderAvg - 0.5) trend = 'declining';
    }

    return res.json({
      data: {
        coaching: memory.coachingRecommendations || [],
        weakTopics: memory.weakTopicsHistory || [],
        strengths: memory.strengths || [],
        weaknesses: memory.weaknesses || [],
        topicMastery: memory.topicMastery || {},
        interviewCount: memory.interviewCount || 0,
        growthTimeline: memory.growthTimeline || [],   // ← was missing!
        trend,
      },
    });
  } catch (error) {
    console.error('[Memory] getCoachingRecommendations error:', error.message);
    return res.status(500).json({ message: 'Failed to fetch coaching recommendations.' });
  }
}
