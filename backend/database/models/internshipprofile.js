import mongoose  from 'mongoose';
const { Schema } = mongoose;

const InternshipSchema = new Schema(
  {
    title: String,
    companyId: { type: Schema.Types.ObjectId, ref: 'Company' },

    description: String, // Raw JD (AI input)
    responsibilities: [String],

    requiredSkills: {
      mustHave: [String],
      goodToHave: [String]
    },

    eligibility: {
      degree: [String],
      branch: [String],
      minYear: Number
    },

    internshipType: String, // Remote / Onsite / Hybrid
    durationMonths: Number,
    stipend: Number,
    location: String,

    openings: Number,

    aiData: {
      jdVector: [Number], // embeddings
      difficultyLevel: String
    },

    applicants: [
      {
        candidateId: { type: Schema.Types.ObjectId, ref: 'Candidate' },
        score: Number, // AI match score
        status: String
      }
    ],

    deadline: Date
  },
  { timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' } }
);

export default mongoose.model('Internship', InternshipSchema);
