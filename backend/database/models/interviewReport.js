import mongoose from 'mongoose';
const { Schema } = mongoose;

/**
 * InterviewReport — Persistent, detailed interview evaluation report.
 * Stored permanently for analytics, hiring decisions, and growth tracking.
 */
const InterviewReportSchema = new Schema(
  {
    interviewId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    candidateId: { type: Schema.Types.ObjectId, ref: 'Candidate' },
    companyId: { type: Schema.Types.ObjectId, ref: 'Company' },

    mode: {
      type: String,
      enum: ['real', 'mock'],
      default: 'real',
    },

    repoUrl: String,
    difficulty: String,

    // Per-round breakdown
    rounds: [
      {
        question: String,
        answer: String,
        score: Number,
        verdict: String,
        topic: String,
        technicalDepth: String,      // surface | adequate | deep | expert
        confidenceLevel: String,      // low | medium | high
        followUps: [
          {
            question: String,
            answer: String,
            score: Number,
          },
        ],
      },
    ],

    // Aggregated final report from report_agent.py
    finalReport: Schema.Types.Mixed,

    // Summary scores
    totalRounds: Number,
    averageScore: Number,
    overallScore: Number,
    hiringRecommendation: String,     // Strong Yes | Yes | Maybe | No
    performanceLevel: String,         // Beginner | Intermediate | Senior-Ready | Expert

    // Behavioral assessment
    behavioralAssessment: Schema.Types.Mixed,

    // Duration
    durationMins: Number,

    // Full transcript
    transcript: [
      {
        speaker: String,
        text: String,
        timestamp: Date,
      },
    ],

    // Red flags
    redFlags: { type: [String], default: [] },
  },
  { timestamps: true }
);

// Compound indexes for efficient queries
InterviewReportSchema.index({ candidateId: 1, createdAt: -1 });
InterviewReportSchema.index({ mode: 1 });
InterviewReportSchema.index({ companyId: 1, createdAt: -1 });

export default mongoose.model('InterviewReport', InterviewReportSchema);
