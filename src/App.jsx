import { BrowserRouter, Routes, Route } from "react-router-dom";
import Login from "./pages/login_signup";

//interview
import InterviewPage from "./pages/interviewpage";
// candidate
import ResumeUpload from "./pages/candidate/resumeupload";
import CandidateRegister from "./pages/candidate/candidateregister";
import Profile from "./pages/candidate/candidateprofile";
import DashboardCandidate from "./pages/candidate/candidatedashbaord";
import AllJobs from "./pages/candidate/alljobs";
// company
import CompanyRegister from "./pages/company/companyregister";
import CompanyProfile from "./pages/company/companyprofile";
import CreateInternship from "./pages/company/createinternship";
import PostedInternships from "./pages/company/postedinternship";
import DashboardCompany from "./pages/company/companydashboard";
import JobApplicants from "./pages/company/jobapplicants";





function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/interview" element={<InterviewPage />} />
{/* candidate */}

<Route path="/candidate/resume-upload" element={<ResumeUpload />} />
<Route path="/candidate/register" element={<CandidateRegister />} />
<Route path="/candidate/dashboard" element={<DashboardCandidate />} />
<Route path="/candidate/profile" element={<Profile />} />
<Route path="/candidate/all-jobs" element={<AllJobs />} />

{/* company */}
        <Route path="/company/register" element={<CompanyRegister />} />
        <Route path="/company/dashboard" element={<DashboardCompany />} />
        <Route path="/company/profile" element={<CompanyProfile />} />
        <Route path="/company/create-job" element={<CreateInternship />} />
        <Route path="/company/jobs" element={<PostedInternships />} />
        <Route path="/company/jobs/:jobId/applicants" element={<JobApplicants />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
