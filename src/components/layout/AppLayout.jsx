import React from "react";
import { Link, useLocation } from "react-router-dom";
import { 
  LayoutGrid, FileText, Video, Activity, Users, HelpCircle, LogOut, Bot 
} from "lucide-react";

export default function AppLayout({ children }) {
  const location = useLocation();

  const isCompany = location.pathname.startsWith("/company");

  const navLinks = isCompany ? [
    { name: "Dashboard", path: "/company/dashboard", icon: LayoutGrid },
    { name: "Post Internship", path: "/company/create-job", icon: FileText },
    { name: "Posted Internships", path: "/company/jobs", icon: Activity },
    { name: "Company Profile", path: "/company/profile", icon: Users },
  ] : [
    { name: "Overview", path: "/candidate/dashboard", icon: LayoutGrid },
    { name: "All Jobs", path: "/candidate/all-jobs", icon: FileText },
    { name: "Mock Interviews", path: "/interview", icon: Video },
    { name: "AI Copilot", path: "/ai-interview", icon: Bot },
    { name: "Skill Analysis", path: "/candidate/profile", icon: Activity },
    { name: "Coaching", path: "/candidate/coaching", icon: Users },
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Top Navbar */}
      <header className="glass-nav sticky top-0 z-50 h-16 flex items-center justify-between px-6">
        <div className="flex items-center gap-8">
          <Link to="/" className="text-xl font-bold text-indigo-700">CareerAI</Link>
          <nav className="hidden md:flex items-center gap-6">
            <Link to="/candidate/dashboard" className="text-sm font-semibold text-indigo-700 border-b-2 border-indigo-700 py-5">Dashboard</Link>
            <Link to="/interview" className="text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors">Interviews</Link>
          </nav>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="w-8 h-8 rounded-full bg-indigo-100 overflow-hidden border border-indigo-200 cursor-pointer">
            <img src="https://i.pravatar.cc/150?u=a042581f4e29026704d" alt="Profile" className="w-full h-full object-cover" />
          </div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar */}
        <aside className="w-64 bg-white border-r border-slate-200 hidden lg:flex flex-col py-6">
          <div className="px-4 mb-2">
            {!isCompany && (
              <Link to="/interview" className="w-full flex items-center justify-center gap-2 bg-indigo-700 hover:bg-indigo-800 text-white font-bold py-2.5 px-4 rounded-xl shadow-sm transition-colors">
                <span className="text-lg mr-1">+</span> Start New Mock
              </Link>
            )}
            {isCompany && (
              <Link to="/company/create-job" className="w-full btn-primary justify-center bg-indigo-700 hover:bg-indigo-800 text-white shadow-sm">
                <span className="text-lg mr-1">+</span> Post Job
              </Link>
            )}
          </div>
          
          <nav className="flex-1 mt-6 flex flex-col gap-1 px-3">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = location.pathname.includes(link.path);
              return (
                <Link 
                  key={link.name}
                  to={link.path} 
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive 
                      ? "bg-indigo-600 text-white shadow-md shadow-indigo-200" 
                      : "text-slate-600 hover:bg-slate-50 hover:text-indigo-600"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {link.name}
                </Link>
              );
            })}
          </nav>
          
          <div className="px-3 flex flex-col gap-1 mt-auto">
            <Link to="#" className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors">
              <HelpCircle className="w-4 h-4" />
              Help Center
            </Link>
            <Link to="/login" className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-red-600 transition-colors">
              <LogOut className="w-4 h-4" />
              Log Out
            </Link>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 bg-slate-50 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
