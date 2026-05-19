import { useState } from "react";
import { useNavigate } from "react-router-dom";

const QuickInterviewPractice = () => {
  const navigate = useNavigate();
  const [isExpanded, setIsExpanded] = useState(false);

  const practiceTopics = [
    { type: "Technical", role: "Full Stack Developer", icon: "💻" },
    { type: "Technical", role: "Data Scientist", icon: "📊" },
    { type: "Behavioral", role: "Product Manager", icon: "🎯" },
    { type: "HR", role: "General", icon: "👥" },
    { type: "Technical", role: "Frontend Developer", icon: "🌐" },
    { type: "Technical", role: "Backend Developer", icon: "⚙️" }
  ];

  const startQuickPractice = (type, role) => {
    // Store the selected type and role in localStorage for the interview page
    localStorage.setItem('quickPractice', JSON.stringify({ type, role }));
    navigate('/interview');
  };

  return (
    <div className="bg-white rounded-xl shadow p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">Quick Interview Practice</h3>
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="text-blue-600 hover:text-blue-800 text-sm"
        >
          {isExpanded ? 'Show Less' : 'Show More'}
        </button>
      </div>

      <div className={`grid gap-3 ${isExpanded ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1 md:grid-cols-3'}`}>
        {practiceTopics.slice(0, isExpanded ? practiceTopics.length : 3).map((topic, index) => (
          <button
            key={index}
            onClick={() => startQuickPractice(topic.type, topic.role)}
            className="flex items-center p-3 border border-gray-200 rounded-lg hover:border-blue-300 hover:bg-blue-50 transition text-left"
          >
            <span className="text-2xl mr-3">{topic.icon}</span>
            <div>
              <p className="font-medium text-sm">{topic.type} Interview</p>
              <p className="text-xs text-gray-600">{topic.role}</p>
            </div>
          </button>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        <button
          onClick={() => navigate('/interview/meeting')}
          className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition"
        >
          Join Interview Meet
        </button>
        <button
          onClick={() => navigate('/interview')}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
        >
          Start Practice
        </button>
      </div>

      {!isExpanded && (
        <div className="mt-4 text-center">
          <button
            onClick={() => setIsExpanded(true)}
            className="text-blue-600 hover:text-blue-800 text-sm font-medium"
          >
            Show more practice topics →
          </button>
        </div>
      )}
    </div>
  );
};

export default QuickInterviewPractice;