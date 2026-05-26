import { Router } from 'express';
import { protect, interviewerOnly } from '../middleware/auth.middleware.js';
import {
  getIntelligence,
  buildIntelligence,
  getGrowthTimeline,
  getCoachingRecommendations,
} from '../controllers/memory/candidateIntelligence.js';
import {
  getHistory,
  getReport,
  getReportsByCandidate,
} from '../controllers/memory/interviewHistory.js';
import RepoCache from '../database/models/repoCache.js';

const router = Router();

// ── Candidate Intelligence ───────────────────────────────────────────────────

// Get intelligence profile for a candidate
router.get('/intelligence/:candidateId', protect, interviewerOnly, getIntelligence);

// Trigger AI service to build intelligence profile
router.post('/intelligence/build', protect, interviewerOnly, buildIntelligence);

// Get candidate growth timeline
router.get('/growth/:candidateId', protect, interviewerOnly, getGrowthTimeline);

// Get coaching recommendations (accessible to candidate too)
router.get('/coaching/:candidateId', protect, getCoachingRecommendations);

// ── Interview History & Reports ──────────────────────────────────────────────

// Get paginated interview history (candidates can see their own history)
router.get('/history/:candidateId', protect, getHistory);

// Get specific interview report
router.get('/report/:interviewId', protect, interviewerOnly, getReport);

// Get all reports for a candidate
router.get('/reports/candidate/:candidateId', protect, interviewerOnly, getReportsByCandidate);

// ── Repo Cache ───────────────────────────────────────────────────────────────

// Check if a repo analysis is cached
router.get('/repo-cache', protect, async (req, res) => {
  try {
    const { repoUrl } = req.query;
    if (!repoUrl) {
      return res.status(400).json({ message: 'repoUrl query parameter is required.' });
    }

    const cached = await RepoCache.findOne({ repoUrl })
      .sort({ updatedAt: -1 })
      .select({ repoHash: 1, updatedAt: 1, techStack: 1, chunkCount: 1, fileCount: 1 })
      .lean();

    if (!cached) {
      return res.json({ cached: false });
    }

    return res.json({
      cached: true,
      repoHash: cached.repoHash,
      lastUpdated: cached.updatedAt,
      techStack: cached.techStack,
      chunkCount: cached.chunkCount,
      fileCount: cached.fileCount,
    });
  } catch (error) {
    console.error('[Memory] repo-cache check error:', error.message);
    return res.status(500).json({ message: 'Failed to check repo cache.' });
  }
});

export default router;
