import React from "react";
import { Link } from "react-router-dom";
import { GraduationCap, Users, CheckCircle, ArrowRight, Activity, Zap } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Top Navbar */}
      <header className="glass-nav sticky top-0 z-50 h-16 flex items-center justify-between px-8 max-w-7xl mx-auto w-full border-none">
        <div className="flex items-center gap-10">
          <Link to="/" className="text-2xl font-bold text-indigo-700 tracking-tight">CareerAI</Link>
          <nav className="hidden md:flex items-center gap-6">
            <Link to="/candidate/dashboard" className="text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors">Dashboard</Link>
            <Link to="/ai-interview" className="text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors">Interviews</Link>
          </nav>
        </div>
        
          <Link to="/login" className="bg-indigo-700 hover:bg-indigo-800 text-white px-5 py-1.5 rounded-full text-sm font-medium transition-colors shadow-sm">
            Sign In
          </Link>
      </header>

      <main className="max-w-7xl mx-auto px-8 pt-12 pb-24">
        {/* Hero Section */}
        <section className="flex flex-col lg:flex-row items-center gap-12 py-12 relative">
          <div className="absolute top-0 left-0 w-full h-full overflow-hidden -z-10 opacity-20 pointer-events-none">
             {/* Simple grid background pattern */}
             <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]"></div>
          </div>
          <div className="flex-1 space-y-6 z-10">
            <div className="inline-flex items-center gap-2 bg-indigo-50 border border-indigo-100 text-indigo-700 px-3 py-1 rounded-full text-xs font-semibold">
              <span className="w-2 h-2 rounded-full bg-indigo-600"></span>
              AI-Driven Career Excellence
            </div>
            <h1 className="text-5xl md:text-6xl font-extrabold text-slate-900 leading-[1.15] tracking-tight">
              The Ultimate <br />
              <span className="text-blue-500">AI Internship</span> <br />
              <span className="text-indigo-600">Platform</span>.
            </h1>
            <p className="text-lg text-slate-600 max-w-xl leading-relaxed">
              Find the perfect internship, prepare with our AI Mock Interviewer, and let your verified skills do the talking. The smartest way to launch your career.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-4">
              <Link to="/ai-interview" className="btn-primary bg-indigo-700 hover:bg-indigo-800 px-6 py-3 text-base shadow-lg shadow-indigo-200">
                Start Mock Interview <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/company/create-job" className="bg-slate-100 text-slate-700 hover:bg-slate-200 px-6 py-3 rounded-full font-medium text-base transition-colors border border-slate-200">
                Post an Internship
              </Link>
            </div>
          </div>
          
          <div className="flex-1 relative z-10 w-full">
            <div className="relative rounded-2xl overflow-hidden shadow-2xl border border-slate-200 bg-white p-2">
              <img src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&q=80&w=800" alt="Platform Dashboard" className="rounded-xl w-full h-auto object-cover" />
              
              {/* Floating AI badge */}
              <div className="absolute bottom-6 left-6 bg-white/95 backdrop-blur-sm p-4 rounded-xl shadow-xl border border-slate-100 flex items-center gap-4">
                <div className="w-10 h-10 bg-cyan-100 rounded-full flex items-center justify-center text-cyan-600">
                   <Activity className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-800">AI Analysis</p>
                  <p className="text-xs text-slate-500">Technical Score: 85/100</p>
                  <div className="w-full bg-slate-100 h-1.5 mt-2 rounded-full overflow-hidden">
                    <div className="bg-cyan-500 h-full w-[85%]"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Split */}
        <section className="py-20 text-center">
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Empowering Both Sides of the Talent Equation</h2>
          <p className="text-slate-500 mb-12">Whether you're a student seeking your first break or a recruiter hunting for the next star, our AI-driven ecosystem streamlines the entire journey.</p>
          
          <div className="grid md:grid-cols-2 gap-8 text-left">
            <div className="bg-slate-50 border border-slate-100 p-8 rounded-3xl transition-transform hover:-translate-y-1">
              <div className="w-12 h-12 bg-indigo-100 rounded-xl flex items-center justify-center text-indigo-600 mb-6">
                <GraduationCap className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-4">For Students</h3>
              <ul className="space-y-4 mb-8">
                <li className="flex items-start gap-3 text-slate-600">
                  <CheckCircle className="w-5 h-5 text-indigo-500 shrink-0" />
                  Real-time AI feedback on your mock interview responses.
                </li>
                <li className="flex items-start gap-3 text-slate-600">
                  <CheckCircle className="w-5 h-5 text-indigo-500 shrink-0" />
                  Skill analysis gap reports to guide your learning.
                </li>
                <li className="flex items-start gap-3 text-slate-600">
                  <CheckCircle className="w-5 h-5 text-indigo-500 shrink-0" />
                  Intelligent matching with internships that fit your profile.
                </li>
              </ul>
              <Link to="/candidate/dashboard" className="text-indigo-600 font-semibold text-sm flex items-center gap-1 hover:gap-2 transition-all">
                Build your professional edge <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="bg-slate-50 border border-slate-100 p-8 rounded-3xl transition-transform hover:-translate-y-1">
              <div className="w-12 h-12 bg-cyan-100 rounded-xl flex items-center justify-center text-cyan-600 mb-6">
                <Users className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-4">For Recruiters</h3>
              <ul className="space-y-4 mb-8">
                <li className="flex items-start gap-3 text-slate-600">
                  <CheckCircle className="w-5 h-5 text-cyan-500 shrink-0" />
                  Automated candidate screening with AI-evaluated scores.
                </li>
                <li className="flex items-start gap-3 text-slate-600">
                  <CheckCircle className="w-5 h-5 text-cyan-500 shrink-0" />
                  Direct access to a pool of interview-ready talent.
                </li>
                <li className="flex items-start gap-3 text-slate-600">
                  <CheckCircle className="w-5 h-5 text-cyan-500 shrink-0" />
                  Data-driven diversity and skill matching tools.
                </li>
              </ul>
              <Link to="/company/dashboard" className="text-cyan-600 font-semibold text-sm flex items-center gap-1 hover:gap-2 transition-all">
                Find your next top talent <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* Highlights Grid */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6 py-10">
          <div className="md:col-span-2 bg-indigo-600 rounded-3xl p-8 md:p-10 text-white relative overflow-hidden">
            <div className="relative z-10">
              <div className="w-10 h-10 bg-indigo-500/50 rounded-full flex items-center justify-center mb-6">
                 <Activity className="w-5 h-5 text-indigo-100" />
              </div>
              <h3 className="text-2xl font-bold mb-3">Comprehensive Skill Analysis</h3>
              <p className="text-indigo-200 max-w-sm">Our AI evaluates your mock interviews and provides detailed feedback on your technical abilities, communication skills, and confidence.</p>
              
              <div className="mt-8 flex gap-4">
                 <div className="bg-indigo-500/50 p-4 rounded-xl border border-indigo-400/30">
                    <div className="text-2xl font-bold">85/100</div>
                    <div className="text-xs text-indigo-200 uppercase tracking-wide">Technical Score</div>
                 </div>
                 <div className="bg-indigo-500/50 p-4 rounded-xl border border-indigo-400/30">
                    <div className="text-2xl font-bold">92/100</div>
                    <div className="text-xs text-indigo-200 uppercase tracking-wide">Communication</div>
                 </div>
              </div>
            </div>
            {/* Background decorations */}
            <div className="absolute -right-20 -top-20 w-64 h-64 bg-indigo-500 rounded-full blur-3xl opacity-50"></div>
          </div>
          
          <div className="bg-cyan-300 rounded-3xl p-8 md:p-10 flex flex-col items-center justify-center text-center">
            <div className="w-12 h-12 bg-cyan-400/30 rounded-full flex items-center justify-center text-cyan-900 mb-6">
               <CheckCircle className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-cyan-950 mb-3">Verified Skillset</h3>
            <p className="text-cyan-800 text-sm">Every applicant is vetted through AI assessments to ensure quality.</p>
          </div>

          <div className="bg-slate-100 rounded-3xl p-8 md:p-10 relative overflow-hidden">
             <div className="relative z-10">
                <div className="w-10 h-10 text-slate-500 mb-4">
                  <Zap className="w-6 h-6" />
                </div>
                <h3 className="text-2xl font-bold text-slate-900 mb-3">Smart Dashboard</h3>
                <p className="text-slate-600 text-sm max-w-[200px]">Post internships and let our AI score and rank applicants for you instantly.</p>
             </div>
          </div>
          
          <div className="md:col-span-2 bg-slate-200 rounded-3xl p-8 md:p-10 flex items-center gap-8">
            <div className="flex-1">
              <h3 className="text-2xl font-bold text-slate-900 mb-3">AI Interview Copilot</h3>
              <p className="text-slate-600 mb-6 max-w-md">Take your preparation to the next level. Provide a GitHub repository or LeetCode problem, and our AI will conduct a deep-dive technical interview based on your specific code.</p>
              <Link to="/ai-interview" className="text-indigo-600 font-semibold text-sm flex items-center gap-1 hover:underline">
                Try the Copilot <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            <div className="w-1/3 bg-slate-900 rounded-2xl overflow-hidden aspect-[4/5] relative shadow-lg">
               <img src="https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&q=80&w=400" className="opacity-70 w-full h-full object-cover" alt="Coding Copilot" />
            </div>
          </div>
        </section>

      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 py-12 px-8 max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
        <div>
           <Link to="/" className="text-xl font-bold text-indigo-700 block mb-2">CareerAI</Link>
           <p className="text-xs text-slate-500 max-w-[250px]">Empowering the next generation of professionals through intelligent AI intervention.</p>
        </div>
        
        <div className="flex flex-wrap items-center justify-center gap-6 text-sm font-medium text-slate-600">
           <Link to="#" className="hover:text-indigo-600">Privacy Policy</Link>
           <Link to="#" className="hover:text-indigo-600">Terms of Service</Link>
           <Link to="#" className="hover:text-indigo-600">Contact Support</Link>
           <Link to="#" className="hover:text-indigo-600">For Recruiters</Link>
        </div>
        
        <div className="text-xs text-slate-400">
          © 2024 CareerAI Platform. Empowering Future Professionals.
        </div>
      </footer>
    </div>
  );
}
