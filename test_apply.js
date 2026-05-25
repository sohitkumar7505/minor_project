import mongoose from "mongoose";
import dotenv from "dotenv";
import Application from "./backend/database/models/application.js";
import Candidate from "./backend/database/models/candidate.js";
import Internship from "./backend/database/models/internshipprofile.js";

dotenv.config({ path: "./backend/.env" });

async function run() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected");
  
  const cand = await Candidate.findOne();
  const job = await Internship.findOne();
  if(!cand || !job) { console.log("No cand or job"); return process.exit(0); }
  
  console.log("Applying", cand._id, "to", job._id);
  try {
    const existingApplication = await Application.findOne({ candidateId: cand._id, internshipId: job._id });
    if (existingApplication) {
       console.log("Already applied");
       await Application.deleteOne({ _id: existingApplication._id });
       console.log("Deleted old app");
    }

    const application = await Application.create({
      candidateId: cand._id,
      internshipId: job._id,
      companyId: job.companyId,
      resumeSnapshot: cand.resume?.resumeText?.substring(0, 2000) || '',
      aiScore: 0,
      aiRemarks: "test",
      status: 'applied',
    });
    console.log("Success", application._id);
  } catch (e) {
    console.log("ERROR:", e);
  }
  process.exit(0);
}
run();
