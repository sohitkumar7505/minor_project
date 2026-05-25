import mongoose from 'mongoose';
const { Schema } = mongoose;

/**
 * RepoCache — Repository analysis cache.
 * Prevents redundant GitHub cloning, chunking, and LLM analysis.
 * Shared between Python AI service and Node.js backend.
 */
const RepoCacheSchema = new Schema(
  {
    repoHash: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    repoUrl: {
      type: String,
      required: true,
      index: true,
    },
    latestCommit: String,
    branch: { type: String, default: 'main' },

    // Cached analysis results
    architectureSummary: String,
    techStack: { type: [String], default: [] },
    interviewTopics: { type: [String], default: [] },
    importantFiles: { type: [String], default: [] },

    // Qdrant reference
    qdrantCollection: String,
    chunkCount: Number,
    fileCount: Number,

    // Full GitHub report (as returned by github_agent.py)
    githubReport: Schema.Types.Mixed,

    // TTL: auto-expire after 30 days
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
  },
  { timestamps: true }
);

// TTL index — MongoDB auto-deletes expired entries
RepoCacheSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model('RepoCache', RepoCacheSchema);
