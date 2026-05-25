import express from 'express';
import { Companylogin } from '../controllers/company/companylogin.js';
import { getCompanyProfile } from '../controllers/company/companyprofile.js';
import { protect } from '../middleware/auth.middleware.js';
import { Registeration } from '../controllers/company/registeration.js';
import { getjobsbycompany } from '../controllers/company/jobsbycompany.js';
import { jobcreatedbycompany } from '../controllers/company/jobcreatedbycompany.js';
import {
  getApplicantsForJob,
  updateApplicationStatus,
  rescoreApplication,
} from '../controllers/company/applicantsforjob.js';
import { getCandidateById } from '../controllers/company/candidate.js';

const router = express.Router();
router.post("/login", Companylogin);
router.post("/register", Registeration);
router.get("/profile", protect, getCompanyProfile);
router.get("/jobs", protect, getjobsbycompany);
router.post("/jobs/create", protect, jobcreatedbycompany);
router.get("/jobs/:jobId/applicants", protect, getApplicantsForJob);
router.put("/jobs/:jobId/applicants/:applicationId/status", protect, updateApplicationStatus);
router.post("/jobs/:jobId/applicants/:applicationId/rescore", protect, rescoreApplication);
router.get("/candidate/:candidateId", protect, getCandidateById);
export default router;