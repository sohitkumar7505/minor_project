import mongoose from 'mongoose';
const { Schema } = mongoose;

const InterviewSessionSchema = new Schema(
  {
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: false },
    candidateId: { type: Schema.Types.ObjectId, ref: 'Candidate', required: false }, // Optional, can just use candidateEmail/Name if external
    
    // Candidate Context
    candidateName: String,
    candidateEmail: String,
    resumeText: String,
    githubUrl: String,
    leetcodeUsername: String,
    linkedinUrl: String,

    // Interview Configuration
    type: { type: String, required: true },       // DSA, Full Stack, System Design, etc.
    difficulty: { type: String, enum: ['easy', 'medium', 'hard', 'adaptive'], default: 'medium' },
    jobDescription: String,
    aiEnabled: { type: Boolean, default: true },
    adaptiveQuestioning: { type: Boolean, default: true },

    // Security & Join Links
    secureToken: { type: String, required: false, unique: true, sparse: true },
    tokenExpiresAt: { type: Date },
    tokenUsed: { type: Boolean, default: false },

    // Interview State (LangGraph will update this/sync with its checkpointer)
    langgraphSessionId: String,  // The thread_id in LangGraph
    questions: [String],
    answers: [String],
    feedback: [String],
    currentIndex: { type: Number, default: 0 },
    
    // Status & Metrics
    status: {
      type: String,
      enum: ['scheduled', 'active', 'completed', 'abandoned'],
      default: 'scheduled'
    },
    scheduledAt: { type: Date },
    
    // Real-Time Analytics & Report
    report: Schema.Types.Mixed, // Storing structured report JSON
    transcript: [
      {
        speaker: String,
        text: String,
        timestamp: Date
      }
    ],
    redFlags: [String],
    
    // Auto-cleanup for scheduled sessions that never started (e.g. older than 30 days)
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
    },
  },
  { timestamps: true }
);

// TTL index: MongoDB auto-deletes expired sessions if needed
InterviewSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model('InterviewSession', InterviewSessionSchema);
