import mongoose  from 'mongoose';
const { Schema } = mongoose;

const CompanySchema = new Schema(
  {
    companyName: String,
    email: String,
    website: String,
    location: String,
    industry: String,
    password: String,
    description: String,

    verified: { type: Boolean, default: false },

    postedInternships: [{ type: Schema.Types.ObjectId, ref: 'Internship' }]
  },
  { timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' } }
);

export default mongoose.model('Company', CompanySchema);
