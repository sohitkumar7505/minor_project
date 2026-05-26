# Redesign Frontend to Match CareerAI Screenshots

This document outlines the plan to redesign the application's frontend based on the four provided UI mockups. The goal is to recreate the specific layouts, styling, and components shown in the images using the existing React and Tailwind CSS stack.

## User Review Required

> [!WARNING]
> **Theme Changes:** The provided mockups showcase a clean, light-mode design with white backgrounds, subtle shadows, and deep blue/purple accents. Currently, `index.css` defaults to a heavy dark theme. I propose updating the default theme variables to match the light aesthetic of the mockups, or at least hardcoding these specific pages to match the mockups exactly. Let me know your preference.
> 
> **Routing Changes:** The current root route (`/`) goes to the `Login` page. I propose moving `Login` to `/login` and making the new Landing Page (Image 1) the default `/` route. 

## Open Questions

> [!IMPORTANT]
> 1. **Code Editor:** The AI Mock Interview screen (Image 3) shows a functional code editor. Do you want me to integrate a real code editor library (like `monaco-editor` or `react-simple-code-editor`), or just build a visual replica (mockup) using a standard textarea for now?
> 2. **Navigation/Sidebar:** The Dashboard and Recruiter views share a unified sidebar. Should we create a new global `Layout` component that wraps all authenticated pages to avoid duplicating the sidebar/header code across every page?

## Proposed Changes

---

### Global Styles & Layout

#### [MODIFY] [index.css](file:///Users/sohitkumar/Desktop/minor/minorcodebase/src/index.css)
- Add new color variables (specific blues and purples from the design).
- Adjust the font families and default backgrounds to match the light theme of the screenshots.

#### [NEW] [components/layout/AppLayout.jsx](file:///Users/sohitkumar/Desktop/minor/minorcodebase/src/components/layout/AppLayout.jsx)
- Create a reusable layout component that includes the Top Navbar (Logo, search bar, icons) and the Left Sidebar.
- This layout will wrap the Dashboard and Recruiter pages.

---

### Landing Page (Image 1)

#### [NEW] [pages/LandingPage.jsx](file:///Users/sohitkumar/Desktop/minor/minorcodebase/src/pages/LandingPage.jsx)
- Implement the Hero section with the "Bridge the Gap..." headline.
- Create the "For Students" and "For Recruiters" feature cards.
- Add the stats section (500k+ Mock Interviews, etc.).
- Build the Footer layout.

#### [MODIFY] [App.jsx](file:///Users/sohitkumar/Desktop/minor/minorcodebase/src/App.jsx)
- Update routes: map `/` to `LandingPage` and move the existing `Login` page to `/login`.

---

### Student Dashboard (Image 2)

#### [MODIFY] [pages/candidate/candidatedashbaord.jsx](file:///Users/sohitkumar/Desktop/minor/minorcodebase/src/pages/candidate/candidatedashbaord.jsx)
- Use the new `AppLayout`.
- Implement the "Skill Profile" section using Recharts to render the radar chart.
- Implement the "Recommended for You" module simulation card.
- Build the "Upcoming Interviews" and "Active Internship Applications" tables with the specific pill badges (e.g., "Interviewing", "Review Pending").

---

### AI Mock Interview (Image 3)

#### [MODIFY] [pages/aiinterviewpage.jsx](file:///Users/sohitkumar/Desktop/minor/minorcodebase/src/pages/aiinterviewpage.jsx)
- Restructure the page into a split view: Left side for the AI avatar video, Right side for the Code Editor/AI Notes.
- **Left Panel:** Add the "Confidence" and "Accuracy" floating metric cards. Overlay the "Current Question" modal at the bottom of the video. Add the bottom control bar (Mic, Video, Submit Answer).
- **Right Panel:** Implement the tabbed interface. Add the Java code editor replica. Add the "AI Assistant Tips" cards below the editor.

---

### Recruiter View - Candidate Analysis (Image 4)

#### [NEW] [pages/interviewer/CandidateAnalysis.jsx](file:///Users/sohitkumar/Desktop/minor/minorcodebase/src/pages/interviewer/CandidateAnalysis.jsx)
*(Note: I will either modify an existing page or create this new one if an exact match doesn't exist)*
- Use the `AppLayout` with the active state on "Recruiter View".
- **Main Area:** List of candidates (Sarah Chen, Marcus Rodriguez) with circular progress indicators for "AI Match Score".
- **Right Sidebar (AI Insight Engine):** Detailed view for the selected candidate. Show GitHub Activity Deep-Dive, Code Consistency score bar, and Project-Specific Questions cards.

## Verification Plan

### Manual Verification
- Render all four pages locally.
- Compare side-by-side with the provided UI mockups to ensure pixel-perfect alignment, typography, and color matching.
- Verify that the layout is responsive and scales correctly on different screen sizes.
- Ensure the routing between these newly styled pages works seamlessly without breaking existing functionality.
