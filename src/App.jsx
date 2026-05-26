import { BrowserRouter, Routes, Route } from "react-router-dom";
import "./index.css";
import { ThemeProvider } from "./context/ThemeContext";

import Login from "./pages/login_signup";
import LandingPage from "./pages/LandingPage";
import InterviewPage from "./pages/interviewpage";
import AIInterviewPage from "./pages/aiinterviewpage";
import LiveInterviewRoom from "./pages/liveinterviewroom";
import CandidateRoom from "./pages/candidate/CandidateRoom";
import CandidateJoin from "./pages/candidate/CandidateJoin";
import CandidateLivePage from "./pages/CandidateLivePage";
import InterviewerDashboard from "./pages/interviewer/InterviewerDashboard";
// candidate
import ResumeUpload from "./pages/candidate/resumeupload";
import CandidateRegister from "./pages/candidate/candidateregister";
import Profile from "./pages/candidate/candidateprofile";
import DashboardCandidate from "./pages/candidate/candidatedashbaord";
import AllJobs from "./pages/candidate/alljobs";
import CandidateCoaching from "./pages/candidate/CandidateCoaching";
import CandidateIntelligence from "./pages/interviewer/CandidateIntelligence";
// company
import CompanyRegister from "./pages/company/companyregister";
import CompanyProfile from "./pages/company/companyprofile";
import CreateInternship from "./pages/company/createinternship";
import PostedInternships from "./pages/company/postedinternship";
import DashboardCompany from "./pages/company/companydashboard";
import JobApplicants from "./pages/company/jobapplicants";
import InterviewMeeting from "./pages/interviewmeeting";

function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/interview" element={<InterviewPage />} />
          <Route path="/ai-interview" element={<AIInterviewPage />} />
          <Route path="/interview/join/:secureToken" element={<CandidateJoin />} />
          {/* Role-separated interview rooms */}
          <Route path="/interview/room/:roomId" element={<LiveInterviewRoom />} />
          <Route path="/interview/candidate/:roomId" element={<CandidateRoom />} />
          <Route path="/interview/interviewer/:roomId" element={<InterviewerDashboard />} />
          {/* Candidate live interview screen (share link) */}
          <Route path="/live/:token" element={<CandidateLivePage />} />
          {/* candidate */}
          <Route path="/candidate/resume-upload" element={<ResumeUpload />} />
          <Route path="/candidate/register" element={<CandidateRegister />} />
          <Route path="/candidate/dashboard" element={<DashboardCandidate />} />
          <Route path="/candidate/profile" element={<Profile />} />
          <Route path="/candidate/all-jobs" element={<AllJobs />} />
          <Route path="/candidate/coaching" element={<CandidateCoaching />} />
          <Route path="/interviewer/candidate/:candidateId/intelligence" element={<CandidateIntelligence />} />
          {/* company */}
          <Route path="/company/register" element={<CompanyRegister />} />
          <Route path="/company/dashboard" element={<DashboardCompany />} />
          <Route path="/company/profile" element={<CompanyProfile />} />
          <Route path="/company/create-job" element={<CreateInternship />} />
          <Route path="/company/jobs" element={<PostedInternships />} />
          <Route path="/company/jobs/:jobId/applicants" element={<JobApplicants />} />        <Route path="/interview/meeting" element={<InterviewMeeting />} />        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
