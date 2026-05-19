import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import CandidateNavbar from "../components/candidate/navbar";

export default function InterviewMeeting() {
  const [meetingLink, setMeetingLink] = useState("");
  const [copied, setCopied] = useState(false);
  const [role, setRole] = useState("candidate");
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const storedLink = localStorage.getItem("interviewMeetLink");
    const selectedRole = searchParams.get("role");

    if (selectedRole === "interviewer") {
      setRole("interviewer");
    }

    if (storedLink) {
      setMeetingLink(storedLink);
      return;
    }

    const roomId = `AI-Interview-${Math.random().toString(36).slice(2, 8)}-${Date.now()}`;
    // Use internal app routes for meeting rooms (candidate/interviewer)
    const internalPath = `/interview/${selectedRole === "interviewer" ? "interviewer" : "candidate"}/${roomId}`;
    localStorage.setItem("interviewMeetLink", internalPath);
    setMeetingLink(internalPath);
  }, [searchParams]);

  const handleCopyLink = async () => {
    if (!meetingLink) return;
    try {
      const full = meetingLink.startsWith("http") ? meetingLink : `${window.location.origin}${meetingLink}`;
      await navigator.clipboard.writeText(full);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch (error) {
      console.error("Copy failed:", error);
      alert("Unable to copy the meeting link. Please copy it manually.");
    }
  };

  const handleOpenMeet = (selectedRole = "candidate") => {
    if (!meetingLink) return;
    localStorage.setItem("interviewUserRole", selectedRole);
    setRole(selectedRole);
    const nameParam = selectedRole === "interviewer" ? "Interviewer" : "Candidate";
    const socketToken = localStorage.getItem("socketToken") || "";
    // Open internal room route in a new tab so both parties can join via app
    const url = `${window.location.origin}${meetingLink}?name=${encodeURIComponent(nameParam)}&socketToken=${encodeURIComponent(socketToken)}`;
    window.open(url, "_blank");
  };


  return (
    <>
      <CandidateNavbar />
      <div className="bg-gray-100 min-h-[calc(100vh-64px)] p-6">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-6">
            <div className="bg-white rounded-xl shadow p-6">
              <div className="flex items-start justify-between">
                <div>
                  <button
                    onClick={() => navigate(-1)}
                    className="mb-2 text-sm text-blue-600 hover:text-blue-800"
                  >
                    ← Back to Dashboard
                  </button>
                  <h2 className="text-2xl font-bold mb-1">Interview Meeting Room</h2>
                  <p className="text-gray-600">Invite your interviewer or join as the interviewer to start a live practice session.</p>
                </div>
              </div>

              <div className="mt-6 bg-gray-50 p-5 rounded-lg border border-gray-200">
                <p className="text-sm text-gray-500 mb-2">Meeting link</p>
                <div className="break-all text-blue-700 font-medium mb-4">
                  {meetingLink ? `${window.location.origin}${meetingLink}` : "Generating meeting link..."}
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={() => handleOpenMeet("candidate")}
                    disabled={!meetingLink}
                    className="bg-green-600 text-white px-5 py-3 rounded-lg hover:bg-green-700 transition disabled:opacity-50"
                  >
                    Open as Candidate
                  </button>
                  <button
                    onClick={() => handleOpenMeet("interviewer")}
                    disabled={!meetingLink}
                    className="bg-indigo-600 text-white px-5 py-3 rounded-lg hover:bg-indigo-700 transition disabled:opacity-50"
                  >
                    Open as Interviewer
                  </button>
                  <button
                    onClick={handleCopyLink}
                    disabled={!meetingLink}
                    className="bg-blue-600 text-white px-5 py-3 rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
                  >
                    {copied ? "Copied!" : "Copy Link"}
                  </button>
                  <button
                    onClick={() => {
                      const newRoomId = `AI-Interview-${Math.random().toString(36).slice(2, 8)}-${Date.now()}`;
                      const newLink = `/interview/candidate/${newRoomId}`;
                      localStorage.setItem("interviewMeetLink", newLink);
                      setMeetingLink(newLink);
                    }}
                    className="bg-gray-200 text-gray-800 px-5 py-3 rounded-lg hover:bg-gray-300 transition"
                  >
                    Generate New Room
                  </button>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow p-6">
              <h3 className="text-lg font-semibold mb-3">How to use this room</h3>
              <ul className="list-disc list-inside text-gray-700 space-y-2">
                <li>Use the generated link to join from the app as candidate or interviewer.</li>
                <li>Open the link in a new tab for the other participant to join.</li>
                <li>Allow camera and microphone access when prompted.</li>
                <li>Use the chat on the right to coordinate or paste candidate answers.</li>
              </ul>
            </div>
          </div>

          {/* no chat panel on meeting page — use role-specific room pages for live chat */}
        </div>
      </div>
    </>
  );
}
