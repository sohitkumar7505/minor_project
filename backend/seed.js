/**
 * =============================================
 *  MOCK DATA SEED SCRIPT
 *  Internship AI Platform — Minor Project
 * =============================================
 *  Run with:  node seed.js
 *  (from the /backend directory)
 * =============================================
 */

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { v4 as uuidv4 } from 'uuid';

dotenv.config();

// ── Models ────────────────────────────────────────────────────────────────────
import Candidate        from './database/models/candidate.js';
import Company          from './database/models/company.js';
import Internship       from './database/models/internshipprofile.js';
import Application      from './database/models/application.js';
import InterviewSession from './database/models/interviewSession.js';
import InterviewReport  from './database/models/interviewReport.js';
import CandidateMemory  from './database/models/candidateMemory.js';

// ── Helpers ───────────────────────────────────────────────────────────────────
const hash    = (pw)           => bcrypt.hashSync(pw, 10);
const past    = (daysAgo)      => new Date(Date.now() - daysAgo  * 86400000);
const future  = (daysAhead)    => new Date(Date.now() + daysAhead * 86400000);

// ── Connect ───────────────────────────────────────────────────────────────────
const MONGO_URI = process.env.MONGODB_URL || process.env.MONGO_URI;
if (!MONGO_URI) { console.error('❌  MONGODB_URL not set in .env'); process.exit(1); }

await mongoose.connect(MONGO_URI);
console.log('✅  MongoDB connected');

// ── Clear ─────────────────────────────────────────────────────────────────────
console.log('🗑   Clearing existing collections…');
await Promise.all([
  Candidate.deleteMany({}),
  Company.deleteMany({}),
  Internship.deleteMany({}),
  Application.deleteMany({}),
  InterviewSession.deleteMany({}),
  InterviewReport.deleteMany({}),
  CandidateMemory.deleteMany({}),
]);
console.log('✅  Collections cleared\n');

// ═══════════════════════════════════════════════════════════════════════════════
//  1. COMPANIES
// ═══════════════════════════════════════════════════════════════════════════════
console.log('📦  Seeding Companies…');

const companies = await Company.insertMany([
  {
    companyName: 'TechNova Solutions',
    email: 'hr@technova.io',
    password: hash('technova123'),
    website: 'https://technova.io',
    location: 'Bangalore, India',
    industry: 'Software Development',
    description: 'TechNova is a fast-growing SaaS company building AI-powered enterprise tools.',
    verified: true,
  },
  {
    companyName: 'DataMind Analytics',
    email: 'careers@datamind.ai',
    password: hash('datamind123'),
    website: 'https://datamind.ai',
    location: 'Hyderabad, India',
    industry: 'Data Science & AI',
    description: 'DataMind builds cutting-edge ML pipelines for BFSI and healthcare clients.',
    verified: true,
  },
  {
    companyName: 'CloudStack Inc.',
    email: 'intern@cloudstack.com',
    password: hash('cloudstack123'),
    website: 'https://cloudstack.com',
    location: 'Pune, India',
    industry: 'Cloud Infrastructure',
    description: 'CloudStack provides multi-cloud orchestration and DevOps automation at scale.',
    verified: true,
  },
  {
    companyName: 'CyberGuard Labs',
    email: 'team@cyberguard.in',
    password: hash('cyberguard123'),
    website: 'https://cyberguard.in',
    location: 'Chennai, India',
    industry: 'Cybersecurity',
    description: 'CyberGuard is a boutique cybersecurity firm focused on penetration testing.',
    verified: false,
  },
  {
    companyName: 'PixelForge Studios',
    email: 'hr@pixelforge.io',
    password: hash('pixelforge123'),
    website: 'https://pixelforge.io',
    location: 'Mumbai, India',
    industry: 'UI/UX & Product Design',
    description: 'PixelForge crafts world-class digital products for startups and Fortune 500 brands.',
    verified: true,
  },
]);

const [techNova, dataMind, cloudStack, cyberGuard, pixelForge] = companies;
console.log(`   ✅  ${companies.length} companies created`);

// ═══════════════════════════════════════════════════════════════════════════════
//  2. INTERNSHIPS
// ═══════════════════════════════════════════════════════════════════════════════
console.log('\n📋  Seeding Internships…');

const internships = await Internship.insertMany([
  {
    title: 'Full Stack Developer Intern',
    companyId: techNova._id,
    description: 'Build end-to-end features for our SaaS platform using React + Node.js.',
    responsibilities: ['Develop React components and REST APIs', 'Write unit & integration tests', 'Participate in weekly design reviews'],
    requiredSkills: { mustHave: ['JavaScript', 'React', 'Node.js', 'MongoDB'], goodToHave: ['TypeScript', 'Docker', 'Redis'] },
    eligibility: { degree: ['B.Tech', 'B.E.', 'MCA'], branch: ['CSE', 'IT', 'ECE'], minYear: 3 },
    internshipType: 'Hybrid', durationMonths: 6, stipend: 25000, location: 'Bangalore, India', openings: 4,
    aiData: { difficultyLevel: 'Intermediate' }, applicants: [], deadline: future(30),
  },
  {
    title: 'AI/ML Research Intern',
    companyId: dataMind._id,
    description: 'Work on real NLP and computer-vision projects alongside our ML team.',
    responsibilities: ['Train and fine-tune transformer models', 'Write data preprocessing pipelines'],
    requiredSkills: { mustHave: ['Python', 'PyTorch', 'scikit-learn', 'Pandas'], goodToHave: ['HuggingFace', 'LangChain'] },
    eligibility: { degree: ['B.Tech', 'M.Tech', 'M.Sc'], branch: ['CSE', 'DS', 'AI'], minYear: 3 },
    internshipType: 'Remote', durationMonths: 4, stipend: 30000, location: 'Remote', openings: 3,
    aiData: { difficultyLevel: 'Advanced' }, applicants: [], deadline: future(20),
  },
  {
    title: 'DevOps & Cloud Intern',
    companyId: cloudStack._id,
    description: 'Help us automate infrastructure provisioning and CI/CD pipelines.',
    responsibilities: ['Write Terraform & Ansible scripts', 'Monitor system health with Grafana/Prometheus'],
    requiredSkills: { mustHave: ['Linux', 'Docker', 'Git', 'Bash scripting'], goodToHave: ['Kubernetes', 'Terraform', 'AWS/GCP'] },
    eligibility: { degree: ['B.Tech', 'B.E.'], branch: ['CSE', 'IT', 'EEE'], minYear: 2 },
    internshipType: 'Onsite', durationMonths: 3, stipend: 20000, location: 'Pune, India', openings: 2,
    aiData: { difficultyLevel: 'Intermediate' }, applicants: [], deadline: future(15),
  },
  {
    title: 'Cybersecurity Analyst Intern',
    companyId: cyberGuard._id,
    description: 'Learn offensive and defensive security under senior pen-testers.',
    responsibilities: ['Conduct OWASP-top-10 assessments', 'Write penetration testing reports'],
    requiredSkills: { mustHave: ['Networking basics', 'Linux', 'Python'], goodToHave: ['Burp Suite', 'Metasploit', 'Wireshark'] },
    eligibility: { degree: ['B.Tech', 'B.Sc'], branch: ['CSE', 'IT', 'IS'], minYear: 2 },
    internshipType: 'Onsite', durationMonths: 3, stipend: 15000, location: 'Chennai, India', openings: 2,
    aiData: { difficultyLevel: 'Intermediate' }, applicants: [], deadline: future(45),
  },
  {
    title: 'UI/UX Design Intern',
    companyId: pixelForge._id,
    description: 'Create delightful user experiences for web and mobile apps.',
    responsibilities: ['Design wireframes in Figma', 'Conduct usability testing sessions'],
    requiredSkills: { mustHave: ['Figma', 'UI/UX principles', 'Prototyping'], goodToHave: ['CSS', 'After Effects', 'User Research'] },
    eligibility: { degree: ['B.Des', 'B.Tech', 'BCA'], branch: ['Design', 'CSE', 'Multimedia'], minYear: 2 },
    internshipType: 'Hybrid', durationMonths: 4, stipend: 18000, location: 'Mumbai, India', openings: 3,
    aiData: { difficultyLevel: 'Beginner' }, applicants: [], deadline: future(25),
  },
  {
    title: 'Backend Developer Intern',
    companyId: techNova._id,
    description: 'Work on high-performance APIs and microservices using Node.js and Go.',
    responsibilities: ['Design and build RESTful and GraphQL APIs', 'Implement caching with Redis'],
    requiredSkills: { mustHave: ['Node.js', 'MongoDB', 'REST APIs', 'Git'], goodToHave: ['Go', 'Redis', 'GraphQL', 'Kafka'] },
    eligibility: { degree: ['B.Tech', 'B.E.', 'MCA'], branch: ['CSE', 'IT'], minYear: 3 },
    internshipType: 'Remote', durationMonths: 6, stipend: 22000, location: 'Remote', openings: 3,
    aiData: { difficultyLevel: 'Intermediate' }, applicants: [], deadline: future(35),
  },
]);

await Company.findByIdAndUpdate(techNova._id,   { $push: { postedInternships: { $each: [internships[0]._id, internships[5]._id] } } });
await Company.findByIdAndUpdate(dataMind._id,   { $push: { postedInternships: internships[1]._id } });
await Company.findByIdAndUpdate(cloudStack._id, { $push: { postedInternships: internships[2]._id } });
await Company.findByIdAndUpdate(cyberGuard._id, { $push: { postedInternships: internships[3]._id } });
await Company.findByIdAndUpdate(pixelForge._id, { $push: { postedInternships: internships[4]._id } });
console.log(`   ✅  ${internships.length} internships created`);

// ═══════════════════════════════════════════════════════════════════════════════
//  3. CANDIDATES
// ═══════════════════════════════════════════════════════════════════════════════
console.log('\n👤  Seeding Candidates…');

const candidates = await Candidate.insertMany([
  // ── Arjun (primary test user — rich coaching data) ─────────────────────────
  {
    personalInfo: { name: 'Arjun Sharma', email: 'arjun.sharma@gmail.com', phone: '9876543210', location: 'Jaipur, India' },
    password: hash('arjun123'),
    profileCompleted: true,
    education: [{ degree: 'B.Tech', branch: 'CSE', institute: 'NIT Jaipur', startYear: 2021, endYear: 2025 }],
    skills: { technical: ['JavaScript', 'React', 'Node.js', 'MongoDB', 'Python', 'DSA'], soft: ['Communication', 'Team Player', 'Problem Solving'] },
    experienceLevel: 'Intermediate',
    resume: {
      resumeText: 'Arjun Sharma | B.Tech CSE NIT Jaipur | Skills: React, Node.js, MongoDB, Python | Projects: E-Commerce Platform, Chat App | CGPA: 8.5',
      resumeUrl: '/uploads/arjun_resume.pdf',
    },
    preferences: { internshipType: ['Remote', 'Hybrid'], domains: ['Web Development', 'AI/ML'], location: ['Bangalore', 'Remote'] },
    appliedInternships: [],
    aiProfile: { profileScore: 82 },
  },
  // ── Priya ──────────────────────────────────────────────────────────────────
  {
    personalInfo: { name: 'Priya Patel', email: 'priya.patel@outlook.com', phone: '8765432109', location: 'Ahmedabad, India' },
    password: hash('priya123'),
    profileCompleted: true,
    education: [{ degree: 'B.Tech', branch: 'AI & DS', institute: 'DAIICT Gandhinagar', startYear: 2022, endYear: 2026 }],
    skills: { technical: ['Python', 'PyTorch', 'scikit-learn', 'Pandas', 'NumPy', 'HuggingFace'], soft: ['Research Mindset', 'Presentation', 'Detail-Oriented'] },
    experienceLevel: 'Intermediate',
    resume: { resumeText: 'Priya Patel | B.Tech AI&DS DAIICT | Skills: PyTorch, HuggingFace, LangChain | CGPA: 9.1', resumeUrl: '/uploads/priya_resume.pdf' },
    preferences: { internshipType: ['Remote'], domains: ['AI/ML', 'Data Science'], location: ['Remote', 'Hyderabad'] },
    appliedInternships: [],
    aiProfile: { profileScore: 91 },
  },
  // ── Rahul ──────────────────────────────────────────────────────────────────
  {
    personalInfo: { name: 'Rahul Verma', email: 'rahul.verma@yahoo.com', phone: '7654321098', location: 'Noida, India' },
    password: hash('rahul123'),
    profileCompleted: true,
    education: [{ degree: 'B.Tech', branch: 'IT', institute: 'AKTU Lucknow', startYear: 2021, endYear: 2025 }],
    skills: { technical: ['Linux', 'Docker', 'Kubernetes', 'AWS', 'Terraform', 'Python', 'Bash'], soft: ['Ownership', 'Quick Learner', 'Adaptability'] },
    experienceLevel: 'Fresher',
    resume: { resumeText: 'Rahul Verma | B.Tech IT AKTU | Skills: Docker, Kubernetes, AWS, Terraform | CGPA: 7.8', resumeUrl: '/uploads/rahul_resume.pdf' },
    preferences: { internshipType: ['Onsite', 'Hybrid'], domains: ['DevOps', 'Cloud'], location: ['Pune', 'Noida'] },
    appliedInternships: [],
    aiProfile: { profileScore: 74 },
  },
  // ── Sneha ──────────────────────────────────────────────────────────────────
  {
    personalInfo: { name: 'Sneha Menon', email: 'sneha.menon@gmail.com', phone: '6543210987', location: 'Kochi, India' },
    password: hash('sneha123'),
    profileCompleted: true,
    education: [{ degree: 'B.Tech', branch: 'CSE', institute: 'NIT Calicut', startYear: 2021, endYear: 2025 }],
    skills: { technical: ['Figma', 'Adobe XD', 'HTML', 'CSS', 'After Effects', 'User Research'], soft: ['Creativity', 'Empathy', 'Collaboration'] },
    experienceLevel: 'Fresher',
    resume: { resumeText: 'Sneha Menon | B.Tech CSE NIT Calicut | Skills: Figma, Adobe XD, HTML/CSS | CGPA: 8.9', resumeUrl: '/uploads/sneha_resume.pdf' },
    preferences: { internshipType: ['Hybrid', 'Remote'], domains: ['UI/UX', 'Product Design'], location: ['Mumbai', 'Bangalore'] },
    appliedInternships: [],
    aiProfile: { profileScore: 78 },
  },
  // ── Karthik ────────────────────────────────────────────────────────────────
  {
    personalInfo: { name: 'Karthik Subramanian', email: 'karthik.sub@gmail.com', phone: '9543210876', location: 'Chennai, India' },
    password: hash('karthik123'),
    profileCompleted: true,
    education: [{ degree: 'B.Tech', branch: 'CSE', institute: 'Anna University', startYear: 2020, endYear: 2024 }],
    skills: { technical: ['Python', 'Networking', 'Linux', 'Burp Suite', 'Metasploit', 'Wireshark'], soft: ['Analytical Thinking', 'Patience', 'Ethics'] },
    experienceLevel: 'Intermediate',
    resume: { resumeText: 'Karthik Subramanian | B.Tech CSE Anna University | Skills: Penetration Testing, Burp Suite, Metasploit | CGPA: 8.2', resumeUrl: '/uploads/karthik_resume.pdf' },
    preferences: { internshipType: ['Onsite'], domains: ['Cybersecurity'], location: ['Chennai', 'Bangalore'] },
    appliedInternships: [],
    aiProfile: { profileScore: 85 },
  },
  // ── Ananya (incomplete profile) ────────────────────────────────────────────
  {
    personalInfo: { name: 'Ananya Gupta', email: 'ananya.gupta@student.com', phone: '8432109765', location: 'Delhi, India' },
    password: hash('ananya123'),
    profileCompleted: false,
    education: [{ degree: 'B.Tech', branch: 'CSE', institute: 'DTU Delhi', startYear: 2022, endYear: 2026 }],
    skills: { technical: ['JavaScript', 'React', 'Python'], soft: ['Curious', 'Eager to Learn'] },
    experienceLevel: 'Fresher',
    resume: { resumeText: 'Ananya Gupta | B.Tech CSE DTU | Skills: React, Python, JavaScript', resumeUrl: '' },
    preferences: { internshipType: ['Remote'], domains: ['Web Development'], location: ['Remote'] },
    appliedInternships: [],
    aiProfile: { profileScore: 62 },
  },
]);

const [arjun, priya, rahul, sneha, karthik, ananya] = candidates;
console.log(`   ✅  ${candidates.length} candidates created`);

// ═══════════════════════════════════════════════════════════════════════════════
//  4. APPLICATIONS
// ═══════════════════════════════════════════════════════════════════════════════
console.log('\n📝  Seeding Applications…');

await Application.insertMany([
  { candidateId: arjun._id,   internshipId: internships[0]._id, companyId: techNova._id,   resumeSnapshot: arjun.resume.resumeText,   aiScore: 88, aiRemarks: 'Strong React & Node.js. Good portfolio.', status: 'shortlisted' },
  { candidateId: arjun._id,   internshipId: internships[5]._id, companyId: techNova._id,   resumeSnapshot: arjun.resume.resumeText,   aiScore: 84, aiRemarks: 'Solid backend fundamentals.', status: 'applied' },
  { candidateId: priya._id,   internshipId: internships[1]._id, companyId: dataMind._id,   resumeSnapshot: priya.resume.resumeText,   aiScore: 95, aiRemarks: 'Exceptional ML profile.', status: 'selected' },
  { candidateId: rahul._id,   internshipId: internships[2]._id, companyId: cloudStack._id, resumeSnapshot: rahul.resume.resumeText,   aiScore: 79, aiRemarks: 'Good Docker basics. Needs AWS depth.', status: 'interview' },
  { candidateId: sneha._id,   internshipId: internships[4]._id, companyId: pixelForge._id, resumeSnapshot: sneha.resume.resumeText,   aiScore: 81, aiRemarks: 'Creative portfolio with solid Figma skills.', status: 'shortlisted' },
  { candidateId: karthik._id, internshipId: internships[3]._id, companyId: cyberGuard._id, resumeSnapshot: karthik.resume.resumeText, aiScore: 90, aiRemarks: 'Excellent security fundamentals.', status: 'selected' },
  { candidateId: ananya._id,  internshipId: internships[0]._id, companyId: techNova._id,   resumeSnapshot: ananya.resume.resumeText,  aiScore: 60, aiRemarks: 'Beginner-level skills. Needs project experience.', status: 'rejected' },
  { candidateId: priya._id,   internshipId: internships[0]._id, companyId: techNova._id,   resumeSnapshot: priya.resume.resumeText,   aiScore: 72, aiRemarks: 'AI/ML focused. React skills are basic.', status: 'applied' },
]);

await Candidate.findByIdAndUpdate(arjun._id,   { $push: { appliedInternships: { $each: [{ internshipId: internships[0]._id, status: 'shortlisted' }, { internshipId: internships[5]._id, status: 'applied' }] } } });
await Candidate.findByIdAndUpdate(priya._id,   { $push: { appliedInternships: { $each: [{ internshipId: internships[1]._id, status: 'selected'   }, { internshipId: internships[0]._id, status: 'applied'      }] } } });
await Candidate.findByIdAndUpdate(rahul._id,   { $push: { appliedInternships: { internshipId: internships[2]._id, status: 'interview'   } } });
await Candidate.findByIdAndUpdate(sneha._id,   { $push: { appliedInternships: { internshipId: internships[4]._id, status: 'shortlisted' } } });
await Candidate.findByIdAndUpdate(karthik._id, { $push: { appliedInternships: { internshipId: internships[3]._id, status: 'selected'   } } });
await Candidate.findByIdAndUpdate(ananya._id,  { $push: { appliedInternships: { internshipId: internships[0]._id, status: 'rejected'   } } });
console.log('   ✅  8 applications created + candidates updated');

// ═══════════════════════════════════════════════════════════════════════════════
//  5. INTERVIEW SESSIONS  (5 mock + 1 real for Arjun)
// ═══════════════════════════════════════════════════════════════════════════════
console.log('\n🎙   Seeding Interview Sessions…');

// Helper: build a completed session
const mkSession = (overrides) => ({
  aiEnabled: true,
  adaptiveQuestioning: true,
  secureToken: uuidv4(),
  tokenExpiresAt: future(30),
  tokenUsed: false,
  status: 'completed',
  redFlags: [],
  transcript: [],
  ...overrides,
});

const sessions = await InterviewSession.insertMany([
  // ── Mock 1: DSA — Arjun (35 days ago, weakest) ────────────────────────────
  mkSession({
    candidateId: arjun._id, candidateName: 'Arjun Sharma', candidateEmail: 'arjun.sharma@gmail.com',
    resumeText: arjun.resume.resumeText, githubUrl: 'https://github.com/arjun-sharma',
    type: 'DSA', difficulty: 'easy',
    jobDescription: 'Practice session — DSA fundamentals',
    langgraphSessionId: `lg_${uuidv4()}`,
    questions: ['What is a stack and where is it used?', 'Explain bubble sort.'],
    answers:   ['A stack is a LIFO data structure used in function calls and undo operations.', 'Bubble sort compares adjacent elements and swaps them — O(n²).'],
    feedback:  ['Correct.', 'Basic but correct.'],
    currentIndex: 2, scheduledAt: past(35),
    report: { overallScore: 62, recommendation: 'Maybe', summary: 'Basic DSA — needs to strengthen algorithms.' },
  }),

  // ── Mock 2: Full Stack — Arjun (22 days ago) ─────────────────────────────
  mkSession({
    candidateId: arjun._id, candidateName: 'Arjun Sharma', candidateEmail: 'arjun.sharma@gmail.com',
    resumeText: arjun.resume.resumeText, githubUrl: 'https://github.com/arjun-sharma',
    type: 'Full Stack', difficulty: 'medium',
    jobDescription: 'Practice — React + Node.js',
    langgraphSessionId: `lg_${uuidv4()}`,
    questions: ['How does React reconciliation work?', 'What is middleware in Express?', 'Explain the event loop in Node.js.'],
    answers:   ['React uses a virtual DOM and diffing algorithm to minimise real DOM updates.', 'Middleware is a function that has access to req, res and next — used for auth, logging, etc.', 'The event loop processes the call stack and task queue alternately enabling non-blocking I/O.'],
    feedback:  ['Excellent.', 'Good definition with example.', 'Very clear.'],
    currentIndex: 3, scheduledAt: past(22),
    report: { overallScore: 76, recommendation: 'Yes', summary: 'Good React & Node.js grasp. Improving steadily.' },
  }),

  // ── Mock 3: System Design — Arjun (14 days ago) ───────────────────────────
  mkSession({
    candidateId: arjun._id, candidateName: 'Arjun Sharma', candidateEmail: 'arjun.sharma@gmail.com',
    resumeText: arjun.resume.resumeText, githubUrl: 'https://github.com/arjun-sharma',
    type: 'System Design', difficulty: 'medium',
    jobDescription: 'Practice — HLD/LLD concepts',
    langgraphSessionId: `lg_${uuidv4()}`,
    questions: ['Design a URL shortener.', 'What is horizontal vs vertical scaling?', 'Explain CAP theorem.'],
    answers:   ['Use a hash function on the long URL, store the mapping in a DB, add a CDN for reads.', 'Horizontal scaling adds more machines; vertical scaling upgrades a single machine.', 'CAP states that a distributed system can only guarantee 2 of Consistency, Availability, and Partition tolerance.'],
    feedback:  ['Good structure but missed rate limiting.', 'Perfect.', 'Correct.'],
    currentIndex: 3, scheduledAt: past(14),
    report: { overallScore: 81, recommendation: 'Yes', summary: 'Solid system design foundations. Showing good growth.' },
  }),

  // ── Mock 4: DSA Advanced — Arjun (7 days ago) ────────────────────────────
  mkSession({
    candidateId: arjun._id, candidateName: 'Arjun Sharma', candidateEmail: 'arjun.sharma@gmail.com',
    resumeText: arjun.resume.resumeText, githubUrl: 'https://github.com/arjun-sharma', leetcodeUsername: 'arjun_codes',
    type: 'DSA', difficulty: 'medium',
    jobDescription: 'Practice — Trees, Graphs, DP',
    langgraphSessionId: `lg_${uuidv4()}`,
    questions: ['Explain BFS vs DFS.', 'What is memoisation in DP?', 'Solve: find the longest increasing subsequence.'],
    answers:   ['BFS uses a queue and explores level by level; DFS uses a stack (or recursion) and goes deep first.', 'Memoisation stores results of overlapping sub-problems to avoid recomputation — top-down DP.', 'Use DP: dp[i] = max LIS ending at index i. O(n²) time, O(n log n) with patience sorting.'],
    feedback:  ['Excellent comparison.', 'Great explanation.', 'Correct — good time complexity analysis.'],
    currentIndex: 3, scheduledAt: past(7),
    report: { overallScore: 87, recommendation: 'Yes', summary: 'Strong DSA skills. Significant improvement since first session.' },
  }),

  // ── Mock 5: Full Stack (Latest) — Arjun (2 days ago, best) ───────────────
  mkSession({
    candidateId: arjun._id, candidateName: 'Arjun Sharma', candidateEmail: 'arjun.sharma@gmail.com',
    resumeText: arjun.resume.resumeText, githubUrl: 'https://github.com/arjun-sharma', leetcodeUsername: 'arjun_codes',
    linkedinUrl: 'https://linkedin.com/in/arjun-sharma',
    type: 'Full Stack', difficulty: 'hard',
    jobDescription: 'Final prep — Advanced Full Stack + System Design combo',
    langgraphSessionId: `lg_${uuidv4()}`,
    questions: ['How does JWT authentication work?', 'Design a real-time chat feature.', 'Explain database indexing.', 'What are React hooks and why were they introduced?'],
    answers:   [
      'JWT has three parts: header, payload, signature. Server signs the token; client sends it in every request for stateless auth.',
      'Use WebSockets (Socket.io) for bi-directional communication. Store messages in MongoDB, use Redis pub/sub for multi-server sync.',
      'Indexes are data structures (B-tree, hash) that speed up reads at the cost of write performance. Compound indexes cover multiple fields.',
      'Hooks allow functional components to use state and lifecycle methods. Introduced to avoid class components and enable better code reuse via custom hooks.',
    ],
    feedback: ['Excellent — covered refresh tokens too.', 'Great architecture mention of Redis.', 'Perfect.', 'Clear and concise.'],
    currentIndex: 4, scheduledAt: past(2),
    report: { overallScore: 93, recommendation: 'Strong Yes', summary: 'Outstanding performance. Interview-ready for senior intern roles.' },
  }),

  // ── Real interview — Arjun at TechNova (5 days ago) ──────────────────────
  mkSession({
    companyId: techNova._id,
    candidateId: arjun._id, candidateName: 'Arjun Sharma', candidateEmail: 'arjun.sharma@gmail.com',
    resumeText: arjun.resume.resumeText, githubUrl: 'https://github.com/arjun-sharma',
    type: 'Full Stack', difficulty: 'medium',
    jobDescription: 'Full Stack Developer Intern — TechNova Solutions',
    langgraphSessionId: `lg_${uuidv4()}`,
    questions: ['Walk me through your E-Commerce project.', 'How do you handle authentication in your projects?', 'What databases have you worked with and why?'],
    answers:   [
      'I built a full-stack e-commerce app with React frontend, Node.js/Express backend, and MongoDB. Added JWT auth, product search with filters, and Stripe integration.',
      'I use JWT stored in httpOnly cookies to prevent XSS. Refresh tokens extend sessions without re-login.',
      'Primarily MongoDB for flexibility during development and PostgreSQL for relational data. Redis for caching hot data.',
    ],
    feedback:  ['Great project depth.', 'Excellent security awareness.', 'Good justification.'],
    currentIndex: 3, scheduledAt: past(5),
    transcript: [
      { speaker: 'Interviewer', text: 'Welcome Arjun! Let\'s start with your project.', timestamp: past(5) },
      { speaker: 'Arjun',       text: 'Sure! I\'m excited to walk you through it.', timestamp: past(5) },
    ],
    report: { overallScore: 89, recommendation: 'Yes', summary: 'Arjun impressed with real project depth and good architectural thinking.' },
  }),

  // ── Priya — real interview at DataMind ────────────────────────────────────
  mkSession({
    companyId: dataMind._id,
    candidateId: priya._id, candidateName: 'Priya Patel', candidateEmail: 'priya.patel@outlook.com',
    resumeText: priya.resume.resumeText, githubUrl: 'https://github.com/priya-patel-ai',
    type: 'AI/ML', difficulty: 'hard',
    jobDescription: 'AI/ML Research Intern — DataMind Analytics',
    langgraphSessionId: `lg_${uuidv4()}`,
    questions: ['Explain transformer architecture.', 'BERT vs GPT?', 'How do you handle class imbalance?'],
    answers:   ['Transformers use multi-head self-attention…', 'BERT is encoder-only bidirectional; GPT is decoder-only auto-regressive.', 'SMOTE, class weights, threshold tuning.'],
    feedback:  ['Expert.', 'Precise.', 'Great.'],
    currentIndex: 3, scheduledAt: past(3),
    report: { overallScore: 96, recommendation: 'Strong Yes', summary: 'Exceptional ML candidate.' },
  }),

  // ── Sneha — upcoming scheduled ────────────────────────────────────────────
  {
    companyId: pixelForge._id,
    candidateId: sneha._id, candidateName: 'Sneha Menon', candidateEmail: 'sneha.menon@gmail.com',
    resumeText: sneha.resume.resumeText, githubUrl: 'https://github.com/sneha-designs',
    type: 'UI/UX Design', difficulty: 'easy',
    jobDescription: 'UI/UX Design Intern — PixelForge Studios',
    aiEnabled: true, adaptiveQuestioning: true,
    secureToken: uuidv4(), tokenExpiresAt: future(5), tokenUsed: false,
    questions: [], answers: [], feedback: [], currentIndex: 0,
    status: 'scheduled', scheduledAt: future(2), redFlags: [], transcript: [], report: null,
  },
]);

console.log(`   ✅  ${sessions.length} interview sessions created`);
const [s_mock1, s_mock2, s_mock3, s_mock4, s_mock5, s_real_arjun, s_real_priya] = sessions;

// ═══════════════════════════════════════════════════════════════════════════════
//  6. INTERVIEW REPORTS  (5 mock + 1 real for Arjun)
// ═══════════════════════════════════════════════════════════════════════════════
console.log('\n📊  Seeding Interview Reports…');

await InterviewReport.insertMany([
  // ── Mock 1: DSA easy (35 days ago) ───────────────────────────────────────
  {
    interviewId: s_mock1._id.toString(), candidateId: arjun._id,
    mode: 'mock', difficulty: 'easy',
    rounds: [
      { question: 'What is a stack?',   answer: 'LIFO data structure used in function calls.', score: 6, verdict: 'Average', topic: 'Data Structures', technicalDepth: 'surface',   confidenceLevel: 'medium', followUps: [] },
      { question: 'Explain bubble sort.', answer: 'Compares adjacent elements — O(n²).',       score: 6, verdict: 'Average', topic: 'Sorting',         technicalDepth: 'surface',   confidenceLevel: 'low',    followUps: [] },
    ],
    totalRounds: 2, averageScore: 6, overallScore: 62,
    hiringRecommendation: 'Maybe', performanceLevel: 'Beginner',
    behavioralAssessment: { confidence: 'low', clarity: 'adequate', enthusiasm: 'medium' },
    durationMins: 20, transcript: [], redFlags: ['Struggled to give examples'],
    finalReport: { summary: 'Needs to strengthen DSA foundations.', strengths: ['Knows basic definitions'], areasForImprovement: ['Sorting algorithms', 'Complexity analysis', 'Practice coding problems daily'] },
  },
  // ── Mock 2: Full Stack medium (22 days ago) ───────────────────────────────
  {
    interviewId: s_mock2._id.toString(), candidateId: arjun._id,
    mode: 'mock', difficulty: 'medium',
    rounds: [
      { question: 'React reconciliation?', answer: 'Virtual DOM diffing algorithm.', score: 8, verdict: 'Good',      topic: 'React',   technicalDepth: 'adequate', confidenceLevel: 'high',   followUps: [] },
      { question: 'Express middleware?',    answer: 'req/res/next function chain.',  score: 7, verdict: 'Good',      topic: 'Node.js', technicalDepth: 'adequate', confidenceLevel: 'medium', followUps: [] },
      { question: 'Node.js event loop?',   answer: 'Alternates call stack & queue.', score: 8, verdict: 'Good',     topic: 'Node.js', technicalDepth: 'adequate', confidenceLevel: 'high',   followUps: [] },
    ],
    totalRounds: 3, averageScore: 7.67, overallScore: 76,
    hiringRecommendation: 'Yes', performanceLevel: 'Intermediate',
    behavioralAssessment: { confidence: 'medium', clarity: 'good', enthusiasm: 'high' },
    durationMins: 30, transcript: [], redFlags: [],
    finalReport: { summary: 'Good React & Node.js grasp. Improving steadily.', strengths: ['React knowledge', 'Express middleware'], areasForImprovement: ['Deep dive into async patterns', 'GraphQL'] },
  },
  // ── Mock 3: System Design medium (14 days ago) ────────────────────────────
  {
    interviewId: s_mock3._id.toString(), candidateId: arjun._id,
    mode: 'mock', difficulty: 'medium',
    rounds: [
      { question: 'Design a URL shortener.',        answer: 'Hash function + DB + CDN.',                    score: 8, verdict: 'Good',      topic: 'System Design', technicalDepth: 'adequate', confidenceLevel: 'high',   followUps: [] },
      { question: 'Horizontal vs vertical scaling?', answer: 'Horizontal = more machines; vertical = bigger machine.', score: 9, verdict: 'Excellent', topic: 'Scaling', technicalDepth: 'deep', confidenceLevel: 'high', followUps: [] },
      { question: 'CAP theorem?',                   answer: 'Consistency, Availability, Partition tolerance — pick 2.', score: 8, verdict: 'Good', topic: 'Distributed Systems', technicalDepth: 'adequate', confidenceLevel: 'medium', followUps: [] },
    ],
    totalRounds: 3, averageScore: 8.33, overallScore: 81,
    hiringRecommendation: 'Yes', performanceLevel: 'Intermediate',
    behavioralAssessment: { confidence: 'high', clarity: 'good', enthusiasm: 'high' },
    durationMins: 35, transcript: [], redFlags: [],
    finalReport: { summary: 'Solid system design foundations. Good growth trajectory.', strengths: ['Scaling concepts', 'CAP theorem', 'Architecture thinking'], areasForImprovement: ['Rate limiting', 'Consistent hashing', 'Message queues'] },
  },
  // ── Mock 4: DSA medium (7 days ago) ───────────────────────────────────────
  {
    interviewId: s_mock4._id.toString(), candidateId: arjun._id,
    mode: 'mock', difficulty: 'medium',
    rounds: [
      { question: 'BFS vs DFS?',               answer: 'Queue vs stack-based traversal strategies.', score: 9, verdict: 'Excellent', topic: 'Graph',      technicalDepth: 'deep',     confidenceLevel: 'high',   followUps: [] },
      { question: 'Memoisation in DP?',         answer: 'Store overlapping subproblem results.',      score: 9, verdict: 'Excellent', topic: 'DP',         technicalDepth: 'deep',     confidenceLevel: 'high',   followUps: [] },
      { question: 'Longest increasing subsequence.', answer: 'dp[i] = max LIS ending at i. O(n²).', score: 8, verdict: 'Good',      topic: 'DP',         technicalDepth: 'adequate', confidenceLevel: 'medium', followUps: [] },
    ],
    totalRounds: 3, averageScore: 8.67, overallScore: 87,
    hiringRecommendation: 'Yes', performanceLevel: 'Intermediate',
    behavioralAssessment: { confidence: 'high', clarity: 'excellent', enthusiasm: 'very_high' },
    durationMins: 38, transcript: [], redFlags: [],
    finalReport: { summary: 'Strong DSA. Significant improvement since first session.', strengths: ['Graph traversal', 'Dynamic programming', 'Complexity analysis'], areasForImprovement: ['Advanced DP optimisations', 'Segment trees'] },
  },
  // ── Mock 5: Full Stack hard — latest (2 days ago) ─────────────────────────
  {
    interviewId: s_mock5._id.toString(), candidateId: arjun._id,
    mode: 'mock', difficulty: 'hard',
    rounds: [
      { question: 'JWT authentication?',          answer: 'Header.payload.signature — stateless auth.', score: 10, verdict: 'Expert',    topic: 'Auth',          technicalDepth: 'expert',   confidenceLevel: 'high',   followUps: [] },
      { question: 'Design real-time chat?',        answer: 'Socket.io + Redis pub/sub for scale.',       score: 9,  verdict: 'Excellent', topic: 'System Design', technicalDepth: 'deep',     confidenceLevel: 'high',   followUps: [] },
      { question: 'Database indexing?',            answer: 'B-tree indexes speed reads at write cost.', score: 9,  verdict: 'Excellent', topic: 'Database',      technicalDepth: 'deep',     confidenceLevel: 'high',   followUps: [] },
      { question: 'React hooks — why introduced?', answer: 'Functional components with state + lifecycle reuse.', score: 9, verdict: 'Excellent', topic: 'React', technicalDepth: 'deep', confidenceLevel: 'high', followUps: [] },
    ],
    totalRounds: 4, averageScore: 9.25, overallScore: 93,
    hiringRecommendation: 'Strong Yes', performanceLevel: 'Senior-Ready',
    behavioralAssessment: { confidence: 'very_high', clarity: 'excellent', enthusiasm: 'very_high' },
    durationMins: 50, transcript: [], redFlags: [],
    finalReport: { summary: 'Outstanding performance. Interview-ready for senior intern roles.', strengths: ['JWT & security', 'Real-time architecture', 'Database design', 'React in-depth'], areasForImprovement: ['Microservices patterns', 'Kubernetes basics'] },
  },
  // ── Real interview at TechNova (5 days ago) ───────────────────────────────
  {
    interviewId: s_real_arjun._id.toString(), candidateId: arjun._id, companyId: techNova._id,
    mode: 'real', difficulty: 'medium',
    rounds: [
      { question: 'Walk me through your E-Commerce project.', answer: 'React + Node.js + MongoDB + Stripe.', score: 9, verdict: 'Excellent', topic: 'Projects',   technicalDepth: 'deep',     confidenceLevel: 'high',   followUps: [] },
      { question: 'How do you handle authentication?',        answer: 'JWT in httpOnly cookies + refresh tokens.',  score: 9, verdict: 'Excellent', topic: 'Auth',      technicalDepth: 'deep',     confidenceLevel: 'high',   followUps: [] },
      { question: 'Which databases and why?',                 answer: 'MongoDB for flexibility, PostgreSQL for relational, Redis for caching.', score: 8, verdict: 'Good', topic: 'Database', technicalDepth: 'adequate', confidenceLevel: 'high', followUps: [] },
    ],
    totalRounds: 3, averageScore: 8.67, overallScore: 89,
    hiringRecommendation: 'Yes', performanceLevel: 'Intermediate',
    behavioralAssessment: { confidence: 'high', clarity: 'excellent', enthusiasm: 'high' },
    durationMins: 40,
    transcript: s_real_arjun.transcript || [],
    redFlags: [],
    finalReport: { summary: 'Arjun impressed with real project depth and strong architectural thinking.', strengths: ['Project ownership', 'Security awareness', 'Database choice justification'], areasForImprovement: ['Could explore more advanced caching strategies'] },
  },
  // ── Priya — real report ──────────────────────────────────────────────────
  {
    interviewId: s_real_priya._id.toString(), candidateId: priya._id, companyId: dataMind._id,
    mode: 'real', difficulty: 'hard',
    rounds: [
      { question: 'Transformer architecture?',  answer: 'Multi-head self-attention.', score: 10, verdict: 'Expert',    topic: 'Deep Learning', technicalDepth: 'expert', confidenceLevel: 'high', followUps: [] },
      { question: 'BERT vs GPT?',               answer: 'Encoder-only vs decoder-only.', score: 10, verdict: 'Expert', topic: 'NLP',           technicalDepth: 'expert', confidenceLevel: 'high', followUps: [] },
      { question: 'Class imbalance handling?',  answer: 'SMOTE, class weights, threshold.', score: 9, verdict: 'Excellent', topic: 'ML',        technicalDepth: 'deep',   confidenceLevel: 'high', followUps: [] },
    ],
    totalRounds: 3, averageScore: 9.67, overallScore: 96,
    hiringRecommendation: 'Strong Yes', performanceLevel: 'Senior-Ready',
    behavioralAssessment: { confidence: 'very_high', clarity: 'excellent', enthusiasm: 'very_high' },
    durationMins: 45, transcript: [], redFlags: [],
    finalReport: { summary: 'Exceptional ML candidate. Top of applicant pool.', strengths: ['Transformers', 'NLP', 'Practical ML'], areasForImprovement: ['MLOps', 'Distributed training'] },
  },
]);
console.log('   ✅  7 interview reports created');

// ═══════════════════════════════════════════════════════════════════════════════
//  7. CANDIDATE MEMORY  (with rich growthTimeline for Arjun)
// ═══════════════════════════════════════════════════════════════════════════════
console.log('\n🧠  Seeding Candidate Memory…');

await CandidateMemory.insertMany([
  // ── Arjun — 5 mock + 1 real = 6 interviews total ──────────────────────────
  {
    candidateId: arjun._id,
    strengths: [
      'JWT & stateless authentication',
      'React hooks and reconciliation',
      'Node.js event loop & async patterns',
      'Graph traversal (BFS/DFS)',
      'Real-time system design with WebSockets',
      'Database choice & indexing',
    ],
    weaknesses: [
      'Microservices architecture patterns',
      'Kubernetes & container orchestration',
      'Advanced DP optimisations (segment trees)',
      'GraphQL subscriptions & mutations',
    ],
    communicationAvg: 8.6,
    technicalAvg:     8.7,
    confidenceAvg:    8.1,
    interviewCount: 6,
    // 5 mock sessions + 1 real — showing a clear upward trajectory
    growthTimeline: [
      { date: past(35), technicalScore: 6.0, communicationScore: 5.5, confidenceScore: 5.0, mode: 'mock', turns: 2 },  // Mock 1
      { date: past(22), technicalScore: 7.7, communicationScore: 7.2, confidenceScore: 7.0, mode: 'mock', turns: 3 },  // Mock 2
      { date: past(14), technicalScore: 8.3, communicationScore: 8.0, confidenceScore: 7.8, mode: 'mock', turns: 3 },  // Mock 3
      { date: past(7),  technicalScore: 8.7, communicationScore: 8.5, confidenceScore: 8.2, mode: 'mock', turns: 3 },  // Mock 4
      { date: past(5),  technicalScore: 8.7, communicationScore: 9.0, confidenceScore: 8.5, mode: 'real', turns: 3 },  // Real TechNova
      { date: past(2),  technicalScore: 9.3, communicationScore: 9.2, confidenceScore: 9.0, mode: 'mock', turns: 4 },  // Mock 5
    ],
    behaviorPatterns: [
      'Thinks out loud — good for interviewers to follow',
      'Asks clarifying questions before answering',
      'Strong with real-world examples',
      'Visibly more confident in later sessions',
    ],
    topicMastery: {
      react: 9, nodejs: 9, mongodb: 8, javascript: 9,
      dsa_sorting: 8, dsa_search: 9, dsa_graph: 9, dsa_dp: 8,
      system_design: 8, real_time_systems: 9, auth_jwt: 10,
      graphql: 5, kubernetes: 4, microservices: 5,
    },
    weakTopicsHistory: ['GraphQL', 'Kubernetes', 'Microservices', 'Advanced DP'],
    lastInterviewSummary: 'Outstanding mock interview (Mock 5 — hard difficulty). Scored 93/100. JWT, real-time chat design, DB indexing, and React hooks all answered at expert level. Shortlisted at TechNova after real interview (89/100).',
    coachingRecommendations: [
      '🔥 Practice 5 GraphQL mutation/subscription problems — biggest current gap',
      '🚀 Complete a 3-hour Kubernetes crash course (TechWorld Pro on YouTube)',
      '📐 Study the Saga pattern and CQRS for microservices architecture',
      '⚡ Solve 10 advanced DP problems on LeetCode (segment trees, monotonic stack)',
      '✅ You\'re interview-ready — apply to 3 more companies this week!',
    ],
    intelligenceProfile: {
      readiness: 'Interview-Ready — Senior Intern Level',
      nextMilestone: 'Microservices & Kubernetes Proficiency',
      estimatedReadinessForFullTime: '6–8 months',
      recommendedRoles: ['Full Stack Developer Intern', 'Backend Developer Intern', 'Software Engineer Intern'],
    },
  },
  // ── Priya ─────────────────────────────────────────────────────────────────
  {
    candidateId: priya._id,
    strengths: ['Transformer architecture', 'NLP — BERT/GPT', 'Class imbalance handling', 'PyTorch', 'HuggingFace'],
    weaknesses: ['Distributed ML training', 'MLOps pipelines', 'SQL basics'],
    communicationAvg: 9.5, technicalAvg: 9.7, confidenceAvg: 9.2,
    interviewCount: 1,
    growthTimeline: [
      { date: past(3), technicalScore: 9.7, communicationScore: 9.5, confidenceScore: 9.2, mode: 'real', turns: 3 },
    ],
    behaviorPatterns: ['Highly articulate', 'Spontaneously gives examples', 'Strong research background'],
    topicMastery: { transformers: 10, nlp: 10, pytorch: 9, sklearn: 9, mlops: 5, sql: 4, distributed_training: 5 },
    weakTopicsHistory: ['MLOps', 'Distributed Training'],
    lastInterviewSummary: 'Outstanding real interview at DataMind. Selected for the AI/ML Research Intern role. Score: 96/100.',
    coachingRecommendations: [
      'Learn MLflow and Airflow for production MLOps',
      'Study distributed training with PyTorch DDP',
      'Strengthen SQL and relational database design basics',
    ],
    intelligenceProfile: { readiness: 'Senior-Level ML Ready', nextMilestone: 'MLOps and Production Deployment' },
  },
  // ── Rahul ─────────────────────────────────────────────────────────────────
  {
    candidateId: rahul._id,
    strengths: ['Docker container basics', 'VM vs Container conceptual clarity', 'Terraform IaC'],
    weaknesses: ['Kubernetes advanced (taints, tolerations)', 'AWS advanced services', 'Go programming'],
    communicationAvg: 7.0, technicalAvg: 7.3, confidenceAvg: 6.5,
    interviewCount: 1,
    growthTimeline: [
      { date: past(1), technicalScore: 7.3, communicationScore: 7.0, confidenceScore: 6.5, mode: 'real', turns: 3 },
    ],
    behaviorPatterns: ['Hesitates on unfamiliar topics', 'Good with fundamentals', 'Needs confidence work'],
    topicMastery: { docker: 7, kubernetes_basics: 7, kubernetes_advanced: 3, terraform: 6, aws_basics: 5, linux: 8 },
    weakTopicsHistory: ['Kubernetes Advanced', 'AWS Advanced'],
    lastInterviewSummary: 'Decent DevOps fundamentals but showed gaps in Kubernetes advanced features. Score: 74/100 — Maybe recommendation.',
    coachingRecommendations: [
      'Complete the CKA (Certified Kubernetes Administrator) course on Udemy',
      'Build a project deploying microservices on EKS (AWS)',
      'Practice answering with concrete project examples, not just theory',
    ],
    intelligenceProfile: { readiness: 'Junior DevOps Ready with Gaps', nextMilestone: 'Kubernetes Certification (CKA)' },
  },
]);

console.log('   ✅  3 candidate memory records created');

// ═══════════════════════════════════════════════════════════════════════════════
//  8. SUMMARY
// ═══════════════════════════════════════════════════════════════════════════════
console.log('\n' + '═'.repeat(64));
console.log('🎉  SEED COMPLETED SUCCESSFULLY!');
console.log('═'.repeat(64));
console.log(`   Companies          : ${companies.length}`);
console.log(`   Internships        : ${internships.length}`);
console.log(`   Candidates         : ${candidates.length}`);
console.log(`   Applications       : 8`);
console.log(`   Interview Sessions : ${sessions.length} (5 mock + 2 real + 1 scheduled)`);
console.log(`   Interview Reports  : 7 (5 mock + 2 real)`);
console.log(`   Candidate Memory   : 3`);
console.log('═'.repeat(64));
console.log('\n📧  Test Login Credentials:');
console.log('─'.repeat(64));
console.log('   CANDIDATES:');
console.log('   arjun.sharma@gmail.com   / arjun123   ← RICH coaching data (6 interviews)');
console.log('   priya.patel@outlook.com  / priya123');
console.log('   rahul.verma@yahoo.com    / rahul123');
console.log('   sneha.menon@gmail.com    / sneha123');
console.log('   karthik.sub@gmail.com    / karthik123');
console.log('   ananya.gupta@student.com / ananya123  ← incomplete profile');
console.log('\n   COMPANIES:');
console.log('   hr@technova.io           / technova123');
console.log('   careers@datamind.ai      / datamind123');
console.log('   intern@cloudstack.com    / cloudstack123');
console.log('   team@cyberguard.in       / cyberguard123  ← unverified');
console.log('   hr@pixelforge.io         / pixelforge123');
console.log('═'.repeat(64) + '\n');

await mongoose.disconnect();
console.log('✅  MongoDB disconnected. Done!\n');
