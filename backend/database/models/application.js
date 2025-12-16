import mongoose  from 'mongoose';
const { Schema } = mongoose;

const ApplicationSchema = new Schema(
  {
    candidateId: { type: Schema.Types.ObjectId, ref: 'Candidate', required: true },
    internshipId: { type: Schema.Types.ObjectId, ref: 'Internship', required: true },
    companyId: { type: Schema.Types.ObjectId, ref: 'Company' },

    resumeSnapshot: String, // resume at time of apply

    aiScore: Number,
    aiRemarks: String,

    status: String // applied / shortlisted / interview / selected / rejected
  },
  { timestamps: { createdAt: 'appliedAt', updatedAt: 'updatedAt' } }
);

export default mongoose.model('Application', ApplicationSchema);
