import React, { useState } from 'react';
import { Briefcase, User, LogOut, Heart, Send, Building2, MapPin, DollarSign } from 'lucide-react';

const JobMatchingPlatform = () => {
  const [currentUser, setCurrentUser] = useState(null);
  const [userType, setUserType] = useState(null);
  const [view, setView] = useState('login');
  const [loginType, setLoginType] = useState('candidate');
  
  const [candidates, setCandidates] = useState([]);
  const [jobs, setJobs] = useState([]);
  
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [candidateForm, setCandidateForm] = useState({
    name: '', email: '', phone: '', domains: '', summary: '',
    skills: '', degree: '', branch: '', institute: ''
  });
  const [jobForm, setJobForm] = useState({
    title: '', company: '', description: '', jobType: 'Full-Time',
    mode: 'Remote', location: '', requiredSkills: '', preferredSkills: '',
    domains: '', experienceLevel: 'Fresher', minSalary: '', maxSalary: ''
  });

  // Generate embedding by calling API
  const generateEmbedding = async (text) => {
    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          messages: [{
            role: "user",
            content: `Generate a semantic embedding vector (128 dimensions) for this text. Return ONLY a valid JSON array of 128 numbers between -1 and 1, no other text:\n\n${text}`
          }]
        })
      });
      
      const data = await response.json();
      const content = data.content[0].text.trim();
      const cleaned = content.replace(/```json|```/g, '').trim();
      const embedding = JSON.parse(cleaned);
      return embedding;
    } catch (err) {
      console.error("Embedding generation failed:", err);
      return Array(128).fill(0).map(() => Math.random() * 2 - 1);
    }
  };

  const handleLogin = (e) => {
    e.preventDefault();
    const user = loginType === 'candidate' 
      ? candidates.find(c => c.email === loginForm.email)
      : { email: loginForm.email, type: 'recruiter' };
    
    if (user || loginType === 'recruiter') {
      setCurrentUser(user || { email: loginForm.email });
      setUserType(loginType);
      setView(loginType === 'candidate' ? 'candidateDashboard' : 'recruiterDashboard');
      setLoginForm({ email: '', password: '' });
    } else {
      alert('Please create a profile first');
    }
  };

  const handleCandidateSubmit = async (e) => {
    e.preventDefault();
    
    const profileText = `${candidateForm.name} ${candidateForm.summary} ${candidateForm.skills} ${candidateForm.domains}`;
    const embedding = await generateEmbedding(profileText);
    
    const newCandidate = {
      id: Date.now(),
      name: candidateForm.name,
      email: candidateForm.email,
      phone: candidateForm.phone,
      domains: candidateForm.domains.split(',').map(d => d.trim()),
      summary: candidateForm.summary,
      skills: candidateForm.skills.split(',').map(s => s.trim()),
      education: {
        degree: candidateForm.degree,
        branch: candidateForm.branch,
        institute: candidateForm.institute
      },
      likedJobs: [],
      appliedJobs: [],
      embedding
    };
    
    setCandidates([...candidates, newCandidate]);
    setCurrentUser(newCandidate);
    setUserType('candidate');
    setView('candidateDashboard');
    setCandidateForm({
      name: '', email: '', phone: '', domains: '', summary: '',
      skills: '', degree: '', branch: '', institute: ''
    });
  };

  const handleJobSubmit = async (e) => {
    e.preventDefault();
    
    const jobText = `${jobForm.title} ${jobForm.description} ${jobForm.requiredSkills} ${jobForm.domains}`;
    const embedding = await generateEmbedding(jobText);
    
    const newJob = {
      id: Date.now(),
      title: jobForm.title,
      company: jobForm.company,
      description: jobForm.description,
      jobType: jobForm.jobType,
      mode: jobForm.mode,
      location: jobForm.location,
      requiredSkills: jobForm.requiredSkills.split(',').map(s => s.trim()),
      preferredSkills: jobForm.preferredSkills.split(',').map(s => s.trim()),
      domains: jobForm.domains.split(',').map(d => d.trim()),
      experienceLevel: jobForm.experienceLevel,
      salary: {
        min: parseInt(jobForm.minSalary) || 0,
        max: parseInt(jobForm.maxSalary) || 0,
        currency: 'INR'
      },
      status: 'Open',
      appliedCandidates: [],
      embedding
    };
    
    setJobs([...jobs, newJob]);
    setView('recruiterDashboard');
    setJobForm({
      title: '', company: '', description: '', jobType: 'Full-Time',
      mode: 'Remote', location: '', requiredSkills: '', preferredSkills: '',
      domains: '', experienceLevel: 'Fresher', minSalary: '', maxSalary: ''
    });
  };

  const handleLikeJob = (jobId) => {
    const updatedCandidates = candidates.map(c => {
      if (c.id === currentUser.id) {
        const liked = c.likedJobs.includes(jobId);
        return {
          ...c,
          likedJobs: liked 
            ? c.likedJobs.filter(id => id !== jobId)
            : [...c.likedJobs, jobId]
        };
      }
      return c;
    });
    setCandidates(updatedCandidates);
    setCurrentUser(updatedCandidates.find(c => c.id === currentUser.id));
  };

  const handleApplyJob = (jobId) => {
    const updatedCandidates = candidates.map(c => {
      if (c.id === currentUser.id && !c.appliedJobs?.includes(jobId)) {
        return { ...c, appliedJobs: [...(c.appliedJobs || []), jobId] };
      }
      return c;
    });
    
    const updatedJobs = jobs.map(j => {
      if (j.id === jobId && !j.appliedCandidates.includes(currentUser.id)) {
        return { ...j, appliedCandidates: [...j.appliedCandidates, currentUser.id] };
      }
      return j;
    });
    
    setCandidates(updatedCandidates);
    setJobs(updatedJobs);
    setCurrentUser(updatedCandidates.find(c => c.id === currentUser.id));
    alert('Application submitted successfully!');
  };

  const logout = () => {
    setCurrentUser(null);
    setUserType(null);
    setView('login');
  };

  if (view === 'login') {
    return (
      <div className="min-h-screen bg-linear-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-xl p-8 w-full max-w-md">
          <div className="text-center mb-6">
            <Briefcase className="w-16 h-16 text-indigo-600 mx-auto mb-4" />
            <h1 className="text-3xl font-bold text-gray-800">Job Portal</h1>
            <p className="text-gray-600 mt-2">Find your dream job or perfect candidate</p>
          </div>

          <div className="flex gap-2 mb-6">
            <button
              onClick={() => setLoginType('candidate')}
              className={`flex-1 py-2 px-4 rounded-lg font-medium transition ${
                loginType === 'candidate'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <User className="w-4 h-4 inline mr-2" />
              Candidate
            </button>
            <button
              onClick={() => setLoginType('recruiter')}
              className={`flex-1 py-2 px-4 rounded-lg font-medium transition ${
                loginType === 'recruiter'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <Building2 className="w-4 h-4 inline mr-2" />
              Recruiter
            </button>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input
                type="email"
                value={loginForm.email}
                onChange={(e) => setLoginForm({...loginForm, email: e.target.value})}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
              <input
                type="password"
                value={loginForm.password}
                onChange={(e) => setLoginForm({...loginForm, password: e.target.value})}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                required
              />
            </div>
            <button
              type="submit"
              className="w-full bg-indigo-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-indigo-700 transition"
            >
              Login
            </button>
          </form>

          <div className="mt-6 text-center">
            <button
              onClick={() => setView(loginType === 'candidate' ? 'createCandidate' : 'createJob')}
              className="text-indigo-600 hover:text-indigo-700 font-medium"
            >
              {loginType === 'candidate' ? 'Create Candidate Profile' : 'Post a Job'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (view === 'createCandidate') {
    return (
      <div className="min-h-screen bg-linear-to-br from-blue-50 to-indigo-100 p-4">
        <div className="max-w-2xl mx-auto bg-white rounded-lg shadow-xl p-8 my-8">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">Create Candidate Profile</h2>
          <form onSubmit={handleCandidateSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
                <input
                  type="text"
                  value={candidateForm.name}
                  onChange={(e) => setCandidateForm({...candidateForm, name: e.target.value})}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
                <input
                  type="email"
                  value={candidateForm.email}
                  onChange={(e) => setCandidateForm({...candidateForm, email: e.target.value})}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
              <input
                type="tel"
                value={candidateForm.phone}
                onChange={(e) => setCandidateForm({...candidateForm, phone: e.target.value})}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Summary</label>
              <textarea
                value={candidateForm.summary}
                onChange={(e) => setCandidateForm({...candidateForm, summary: e.target.value})}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                rows="3"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Skills (comma-separated)</label>
              <input
                type="text"
                value={candidateForm.skills}
                onChange={(e) => setCandidateForm({...candidateForm, skills: e.target.value})}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                placeholder="JavaScript, React, Node.js"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Domains (comma-separated)</label>
              <input
                type="text"
                value={candidateForm.domains}
                onChange={(e) => setCandidateForm({...candidateForm, domains: e.target.value})}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                placeholder="Web Development, AI, Cloud"
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Degree</label>
                <input
                  type="text"
                  value={candidateForm.degree}
                  onChange={(e) => setCandidateForm({...candidateForm, degree: e.target.value})}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Branch</label>
                <input
                  type="text"
                  value={candidateForm.branch}
                  onChange={(e) => setCandidateForm({...candidateForm, branch: e.target.value})}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Institute</label>
                <input
                  type="text"
                  value={candidateForm.institute}
                  onChange={(e) => setCandidateForm({...candidateForm, institute: e.target.value})}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="flex gap-4 pt-4">
              <button
                type="submit"
                className="flex-1 bg-indigo-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-indigo-700 transition"
              >
                Create Profile & Generate Embedding
              </button>
              <button
                type="button"
                onClick={() => setView('login')}
                className="px-6 py-2 border border-gray-300 rounded-lg font-medium hover:bg-gray-50 transition"
              >
                Back
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  if (view === 'candidateDashboard') {
    return (
      <div className="min-h-screen bg-gray-50">
        <nav className="bg-white shadow-sm border-b">
          <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
            <div className="flex items-center gap-3">
              <Briefcase className="w-8 h-8 text-indigo-600" />
              <div>
                <h1 className="text-xl font-bold text-gray-800">{currentUser.name}</h1>
                <p className="text-sm text-gray-600">{currentUser.email}</p>
              </div>
            </div>
            <button
              onClick={logout}
              className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>
        </nav>

        <div className="max-w-7xl mx-auto px-4 py-8">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">Available Jobs</h2>
          <div className="grid gap-6">
            {jobs.filter(j => j.status === 'Open').map(job => (
              <div key={job.id} className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-xl font-bold text-gray-800">{job.title}</h3>
                    <p className="text-indigo-600 font-medium">{job.company}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleLikeJob(job.id)}
                      className={`p-2 rounded-full transition ${
                        currentUser.likedJobs.includes(job.id)
                          ? 'bg-red-100 text-red-600'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      <Heart className={`w-5 h-5 ${currentUser.likedJobs.includes(job.id) ? 'fill-current' : ''}`} />
                    </button>
                  </div>
                </div>

                <p className="text-gray-600 mb-4">{job.description}</p>

                <div className="flex flex-wrap gap-4 mb-4 text-sm">
                  <span className="flex items-center gap-1 text-gray-600">
                    <MapPin className="w-4 h-4" />
                    {job.location || 'Remote'}
                  </span>
                  <span className="px-3 py-1 bg-indigo-100 text-indigo-700 rounded-full">
                    {job.jobType}
                  </span>
                  <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full">
                    {job.mode}
                  </span>
                  <span className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full">
                    {job.experienceLevel}
                  </span>
                  {job.salary.min > 0 && (
                    <span className="flex items-center gap-1 text-gray-600">
                      <DollarSign className="w-4 h-4" />
                      {job.salary.min}-{job.salary.max} {job.salary.currency}
                    </span>
                  )}
                </div>

                <div className="mb-4">
                  <p className="text-sm font-medium text-gray-700 mb-2">Required Skills:</p>
                  <div className="flex flex-wrap gap-2">
                    {job.requiredSkills.map((skill, idx) => (
                      <span key={idx} className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-sm">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                <button
                  onClick={() => handleApplyJob(job.id)}
                  disabled={currentUser.appliedJobs?.includes(job.id)}
                  className={`w-full py-2 px-4 rounded-lg font-medium transition flex items-center justify-center gap-2 ${
                    currentUser.appliedJobs?.includes(job.id)
                      ? 'bg-gray-300 text-gray-600 cursor-not-allowed'
                      : 'bg-indigo-600 text-white hover:bg-indigo-700'
                  }`}
                >
                  <Send className="w-4 h-4" />
                  {currentUser.appliedJobs?.includes(job.id) ? 'Applied' : 'Apply Now'}
                </button>
              </div>
            ))}
            {jobs.filter(j => j.status === 'Open').length === 0 && (
              <div className="text-center py-12 text-gray-500">
                No jobs available at the moment
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (view === 'recruiterDashboard' || view === 'createJob') {
    return (
      <div className="min-h-screen bg-gray-50">
        <nav className="bg-white shadow-sm border-b">
          <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
            <div className="flex items-center gap-3">
              <Building2 className="w-8 h-8 text-indigo-600" />
              <h1 className="text-xl font-bold text-gray-800">Recruiter Dashboard</h1>
            </div>
            <div className="flex gap-4">
              <button
                onClick={() => setView('recruiterDashboard')}
                className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition"
              >
                My Jobs
              </button>
              <button
                onClick={() => setView('createJob')}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition"
              >
                Post New Job
              </button>
              <button
                onClick={logout}
                className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </div>
          </div>
        </nav>

        <div className="max-w-7xl mx-auto px-4 py-8">
          {view === 'createJob' ? (
            <div className="bg-white rounded-lg shadow-xl p-8">
              <h2 className="text-2xl font-bold text-gray-800 mb-6">Post a New Job</h2>
              <form onSubmit={handleJobSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Job Title *</label>
                    <input
                      type="text"
                      value={jobForm.title}
                      onChange={(e) => setJobForm({...jobForm, title: e.target.value})}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Company *</label>
                    <input
                      type="text"
                      value={jobForm.company}
                      onChange={(e) => setJobForm({...jobForm, company: e.target.value})}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Description *</label>
                  <textarea
                    value={jobForm.description}
                    onChange={(e) => setJobForm({...jobForm, description: e.target.value})}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                    rows="4"
                    required
                  />
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Job Type *</label>
                    <select
                      value={jobForm.jobType}
                      onChange={(e) => setJobForm({...jobForm, jobType: e.target.value})}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                    >
                      <option>Internship</option>
                      <option>Full-Time</option>
                      <option>Part-Time</option>
                      <option>Contract</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Mode *</label>
                    <select
                      value={jobForm.mode}
                      onChange={(e) => setJobForm({...jobForm, mode: e.target.value})}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                    >
                      <option>Remote</option>
                      <option>Onsite</option>
                      <option>Hybrid</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Experience Level</label>
                    <select
                      value={jobForm.experienceLevel}
                      onChange={(e) => setJobForm({...jobForm, experienceLevel: e.target.value})}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                    >
                      <option>Fresher</option>
                      <option>Junior</option>
                      <option>Mid</option>
                      <option>Senior</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
                    <input
                      type="text"
                      value={jobForm.location}
                      onChange={(e) => setJobForm({...jobForm, location: e.target.value})}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Min Salary (INR)</label>
                    <input
                      type="number"
                      value={jobForm.minSalary}
                      onChange={(e) => setJobForm({...jobForm, minSalary: e.target.value})}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Max Salary (INR)</label>
                    <input
                      type="number"
                      value={jobForm.maxSalary}
                      onChange={(e) => setJobForm({...jobForm, maxSalary: e.target.value})}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Required Skills (comma-separated)</label>
                  <input
                    type="text"
                    value={jobForm.requiredSkills}
                    onChange={(e) => setJobForm({...jobForm, requiredSkills: e.target.value})}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                    placeholder="JavaScript, React, Node.js"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Preferred Skills (comma-separated)</label>
                  <input
                    type="text"
                    value={jobForm.preferredSkills}
                    onChange={(e) => setJobForm({...jobForm, preferredSkills: e.target.value})}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                    placeholder="TypeScript, AWS, Docker"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Domains (comma-separated)</label>
                  <input
                    type="text"
                    value={jobForm.domains}
                    onChange={(e) => setJobForm({...jobForm, domains: e.target.value})}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                    placeholder="Web Development, AI, Cloud"
                  />
                </div>

                <div className="flex gap-4 pt-4">
                  <button
                    type="submit"
                    className="flex-1 bg-indigo-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-indigo-700 transition"
                  >
                    Post Job & Generate Embedding
                  </button>
                  <button
                    type="button"
                    onClick={() => setView('recruiterDashboard')}
                    className="px-6 py-2 border border-gray-300 rounded-lg font-medium hover:bg-gray-50 transition"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div>
              <div className="mb-8">
                <h2 className="text-2xl font-bold text-gray-800 mb-4">Posted Jobs</h2>
                <div className="grid gap-6">
                  {jobs.length === 0 ? (
                    <div className="text-center py-12 text-gray-500">
                      No jobs posted yet. Click "Post New Job" to get started.
                    </div>
                  ) : (
                    jobs.map(job => (
                      <div key={job.id} className="bg-white rounded-lg shadow-md p-6">
                        <div className="flex justify-between items-start mb-4">
                          <div>
                            <h3 className="text-xl font-bold text-gray-800">{job.title}</h3>
                            <p className="text-indigo-600 font-medium">{job.company}</p>
                            <div className="flex flex-wrap gap-2 mt-2">
                              <span className="px-2 py-1 bg-indigo-100 text-indigo-700 rounded text-sm">
                                {job.jobType}
                              </span>
                              <span className="px-2 py-1 bg-green-100 text-green-700 rounded text-sm">
                                {job.mode}
                              </span>
                              <span className="px-2 py-1 bg-purple-100 text-purple-700 rounded text-sm">
                                {job.experienceLevel}
                              </span>
                              <span className={`px-2 py-1 rounded text-sm ${
                                job.status === 'Open' 
                                  ? 'bg-green-100 text-green-700'
                                  : 'bg-gray-100 text-gray-700'
                              }`}>
                                {job.status}
                              </span>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-gray-600 mb-2">{job.appliedCandidates.length} applicants</p>
                            <button
                              onClick={() => {
                                const updatedJobs = jobs.map(j => 
                                  j.id === job.id 
                                    ? {...j, status: j.status === 'Open' ? 'Closed' : 'Open'} 
                                    : j
                                );
                                setJobs(updatedJobs);
                              }}
                              className={`px-4 py-2 rounded-lg font-medium transition ${
                                job.status === 'Open'
                                  ? 'bg-red-100 text-red-700 hover:bg-red-200'
                                  : 'bg-green-100 text-green-700 hover:bg-green-200'
                              }`}
                            >
                              {job.status === 'Open' ? 'Close Job' : 'Reopen Job'}
                            </button>
                          </div>
                        </div>

                        <p className="text-gray-600 mb-4">{job.description}</p>

                        <div className="mb-4">
                          <p className="text-sm font-medium text-gray-700 mb-2">Required Skills:</p>
                          <div className="flex flex-wrap gap-2">
                            {job.requiredSkills.map((skill, idx) => (
                              <span key={idx} className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-sm">
                                {skill}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="mb-6">
                          <p className="text-sm font-medium text-gray-700 mb-2">Preferred Skills:</p>
                          <div className="flex flex-wrap gap-2">
                            {job.preferredSkills.map((skill, idx) => (
                              <span key={idx} className="px-2 py-1 bg-blue-50 text-blue-700 rounded text-sm">
                                {skill}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div>
                          <h4 className="font-medium text-gray-700 mb-2">Applicants ({job.appliedCandidates.length})</h4>
                          <div className="space-y-3">
                            {job.appliedCandidates.length === 0 ? (
                              <p className="text-gray-500 text-sm">No applicants yet</p>
                            ) : (
                              job.appliedCandidates.map(candidateId => {
                                const candidate = candidates.find(c => c.id === candidateId);
                                return candidate ? (
                                  <div key={candidateId} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                                    <div>
                                      <p className="font-medium text-gray-800">{candidate.name}</p>
                                      <p className="text-sm text-gray-600">{candidate.email}</p>
                                      <div className="flex flex-wrap gap-1 mt-1">
                                        {candidate.skills.slice(0, 3).map((skill, idx) => (
                                          <span key={idx} className="px-2 py-0.5 bg-white text-gray-700 rounded text-xs">
                                            {skill}
                                          </span>
                                        ))}
                                      </div>
                                    </div>
                                    <button
                                      onClick={() => {
                                        alert(`Viewing ${candidate.name}'s profile\nEmail: ${candidate.email}\nSkills: ${candidate.skills.join(', ')}`);
                                      }}
                                      className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition"
                                    >
                                      View Profile
                                    </button>
                                  </div>
                                ) : null;
                              })
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return null;
};

export default JobMatchingPlatform;