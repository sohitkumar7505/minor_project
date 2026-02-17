import { BrowserRouter, Routes, Route } from "react-router-dom";
import Login from "./pages/login_signup";

//interview
import InterviewPage from "./pages/interviewpage";
// candidate
import ResumeUpload from "./pages/candidate/resumeupload";
import CandidateRegister from "./pages/candidate/candidateregister";
import Profile from "./pages/candidate/candidateprofile";
import DashboardCandidate from "./pages/candidate/candidatedashbaord";
// company
import CompanyRegister from "./pages/company/companyregister";
import CompanyProfile from "./pages/company/companyprofile";
import CreateInternship from "./pages/company/createinternship";
import PostedInternships from "./pages/company/postedinternship";
import DashboardCompany from "./pages/company/companydashboard";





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

{/* company */}
        <Route path="/company/register" element={<CompanyRegister />} />
        <Route path="/company/dashboard" element={<DashboardCompany />} />
        <Route path="/company/profile" element={<CompanyProfile />} />
        <Route path="/company/create-job" element={<CreateInternship />} />
        <Route path="/company/jobs" element={<PostedInternships />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
