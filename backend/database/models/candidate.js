import mongoose  from 'mongoose';
const { Schema } = mongoose;

const CandidateSchema = new Schema(
  {
    personalInfo: {
      name: String,
      email: String,
      phone: String,
      location: String
    },
    password:{ type: String},

    profileCompleted: { type: Boolean, default: false },

    education: [
      {
        degree: String,
        branch: String,
        institute: String,
        startYear: Number,
        endYear: Number
      }
    ],

    skills: {
      technical: [String],
      soft: [String]
    },

    experienceLevel: String, // Fresher / Intermediate / Advanced

    resume: {
      resumeText: String, // IMPORTANT for AI (parsed resume)
      resumeUrl: String
    },

    preferences: {
      internshipType: [String], // Remote / Onsite / Hybrid
      domains: [String], // AI, Web, Cybersecurity
      location: [String]
    },

    appliedInternships: [
      {
        internshipId: { type: Schema.Types.ObjectId, ref: 'Internship' },
        appliedAt: { type: Date, default: Date.now },
        status: String // applied / shortlisted / rejected / selected
      }
    ],

    aiProfile: {
      skillVector: [Number], // optional – embeddings
      profileScore: Number
    },
    
  },
  { timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' } }
);

export default mongoose.model('Candidate', CandidateSchema);