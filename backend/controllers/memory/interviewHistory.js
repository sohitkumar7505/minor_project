import InterviewReport from '../../database/models/interviewReport.js';

/**
 * Get paginated interview history for a candidate.
 * GET /api/memory/history/:candidateId?page=1&limit=10&mode=real
 */
export async function getHistory(req, res) {
  try {
    const { candidateId } = req.params;
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10));
    const mode = req.query.mode; // 'real' | 'mock' | undefined (all)

    const query = { candidateId };
    if (mode && ['real', 'mock'].includes(mode)) {
      query.mode = mode;
    }

    const [reports, total] = await Promise.all([
      InterviewReport.find(query)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .select({
          interviewId: 1,
          mode: 1,
          repoUrl: 1,
          difficulty: 1,
          totalRounds: 1,
          averageScore: 1,
          overallScore: 1,
          hiringRecommendation: 1,
          performanceLevel: 1,
          durationMins: 1,
          createdAt: 1,
        })
        .lean(),
      InterviewReport.countDocuments(query),
    ]);

    return res.json({
      data: reports,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('[Memory] getHistory error:', error.message);
    return res.status(500).json({ message: 'Failed to fetch interview history.' });
  }
}

/**
 * Get a specific interview report.
 * GET /api/memory/report/:interviewId
 */
export async function getReport(req, res) {
  try {
    const { interviewId } = req.params;
    const report = await InterviewReport.findOne({ interviewId }).lean();

    if (!report) {
      return res.status(404).json({ message: 'Report not found.' });
    }

    return res.json({ data: report });
  } catch (error) {
    console.error('[Memory] getReport error:', error.message);
    return res.status(500).json({ message: 'Failed to fetch report.' });
  }
}

/**
 * Get all reports for a candidate (summary view).
 * GET /api/memory/reports/candidate/:candidateId
 */
export async function getReportsByCandidate(req, res) {
  try {
    const { candidateId } = req.params;
    const limit = Math.min(100, parseInt(req.query.limit) || 20);

    const reports = await InterviewReport.find({ candidateId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .select({
        interviewId: 1,
        mode: 1,
        totalRounds: 1,
        overallScore: 1,
        hiringRecommendation: 1,
        performanceLevel: 1,
        createdAt: 1,
      })
      .lean();

    return res.json({ data: reports });
  } catch (error) {
    console.error('[Memory] getReportsByCandidate error:', error.message);
    return res.status(500).json({ message: 'Failed to fetch reports.' });
  }
}
