import mongoose from 'mongoose';
const { Schema } = mongoose;

/**
 * CandidateMemory — Cross-session candidate intelligence.
 * Persists strengths, weaknesses, growth timeline, topic mastery,
 * behavioral patterns, and coaching recommendations across
 * both real and mock interviews.
 */
const CandidateMemorySchema = new Schema(
  {
    candidateId: {
      type: Schema.Types.ObjectId,
      ref: 'Candidate',
      required: true,
      unique: true,
      index: true,
    },

    // Cumulative strengths and weaknesses
    strengths: { type: [String], default: [] },
    weaknesses: { type: [String], default: [] },

    // Rolling averages (0–10 scale)
    communicationAvg: { type: Number, default: 0 },
    technicalAvg: { type: Number, default: 0 },
    confidenceAvg: { type: Number, default: 0 },

    // Interview count
    interviewCount: { type: Number, default: 0 },

    // Growth over time
    growthTimeline: [
      {
        date: { type: Date, default: Date.now },
        technicalScore: Number,
        communicationScore: Number,
        confidenceScore: Number,
        mode: { type: String, enum: ['real', 'mock'], default: 'real' },
        turns: Number,
      },
    ],

    // Behavioral patterns observed
    behaviorPatterns: { type: [String], default: [] },

    // Topic mastery map: { "react": 8, "system_design": 4 }
    topicMastery: { type: Schema.Types.Mixed, default: {} },

    // Weak topics across sessions
    weakTopicsHistory: { type: [String], default: [] },

    // Last interview summary
    lastInterviewSummary: { type: String, default: '' },

    // Coaching recommendations
    coachingRecommendations: { type: [String], default: [] },

    // Full intelligence profile (from intelligence_agent.py)
    intelligenceProfile: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

// Ensure fast lookups
CandidateMemorySchema.index({ updatedAt: -1 });

export default mongoose.model('CandidateMemory', CandidateMemorySchema);
