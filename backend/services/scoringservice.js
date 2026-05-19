/**
 * scoringservice.js
 *
 * Uses Gemini to compute a per-application AI match score (0-100)
 * by comparing the candidate's resume text against the job description.
 *
 * Score breakdown (internal to the prompt):
 *   - Skills match       : 40 pts
 *   - Experience level   : 20 pts
 *   - Domain alignment   : 25 pts
 *   - Resume quality     : 15 pts
 */

import dotenv from "dotenv";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { PromptTemplate } from "@langchain/core/prompts";

dotenv.config();

const GEMINI_API_KEY = process.env.GEMINI_API_KEY?.trim();
const aiEnabled = Boolean(GEMINI_API_KEY);

const model =
  aiEnabled &&
  new ChatGoogleGenerativeAI({
    apiKey: GEMINI_API_KEY,
    model: "gemini-2.5-flash",
    temperature: 0,         // deterministic scoring
    maxOutputTokens: 512,
  });

const SCORE_PROMPT = new PromptTemplate({
  template: `You are an expert technical recruiter. Score the candidate's fit for the job on a scale of 0-100.

JOB DETAILS:
Title: {title}
Description: {description}
Required Skills: {requiredSkills}
Internship Type: {internshipType}
Experience Level Required: (infer from description)

CANDIDATE PROFILE:
Resume Text: {resumeText}
Technical Skills: {technicalSkills}
Soft Skills: {softSkills}
Experience Level: {experienceLevel}

Scoring criteria:
- Skills match (40 points): how many required skills appear in the candidate's resume/skills
- Experience level (20 points): does the candidate's level match the expected level
- Domain alignment (25 points): is the candidate's background relevant to this job domain
- Resume quality (15 points): clarity, completeness, and relevance of resume content

Respond with ONLY a valid JSON object (no markdown, no code fences):
{{
  "score": <integer 0-100>,
  "remarks": "<2-3 sentence explanation of the score highlighting key strengths and gaps>"
}}`,
  inputVariables: [
    "title", "description", "requiredSkills", "internshipType",
    "resumeText", "technicalSkills", "softSkills", "experienceLevel",
  ],
});

/**
 * Compute an AI match score for a candidate-job pair.
 *
 * @param {Object} candidate - Mongoose candidate document
 * @param {Object} job       - Mongoose internship document
 * @returns {Promise<{score: number, remarks: string}>}
 */
export async function computeApplicationScore(candidate, job) {
  // Build candidate summary
  const resumeText = candidate.resume?.resumeText || "";
  const technicalSkills = (candidate.skills?.technical || []).join(", ") || "N/A";
  const softSkills = (candidate.skills?.soft || []).join(", ") || "N/A";
  const experienceLevel = candidate.experienceLevel || "Fresher";

  // Build job summary
  const title = job.title || "Unknown Role";
  const description = job.description || "";
  const requiredSkills = [
    ...(job.requiredSkills?.mustHave || []),
    ...(job.requiredSkills?.goodToHave || []),
  ].join(", ") || "Not specified";
  const internshipType = job.internshipType || "Any";

  // Fallback if AI not available or no resume text
  if (!aiEnabled) {
    console.warn("[Scoring] Gemini not available — using keyword fallback score.");
    return keywordFallbackScore(candidate, job);
  }

  if (!resumeText && technicalSkills === "N/A") {
    console.warn("[Scoring] Candidate has no resume text or skills — returning 0.");
    return { score: 0, remarks: "No resume or skills data available for this candidate." };
  }

  try {
    const chain = SCORE_PROMPT.pipe(model);
    const response = await chain.invoke({
      title,
      description: description.substring(0, 2000), // limit tokens
      requiredSkills,
      internshipType,
      resumeText: resumeText.substring(0, 3000),
      technicalSkills,
      softSkills,
      experienceLevel,
    });

    const raw = response.content.trim()
      .replace(/^```(?:json)?/i, "")
      .replace(/```$/i, "")
      .trim();

    const parsed = JSON.parse(raw);
    const score = Math.max(0, Math.min(100, Math.round(Number(parsed.score))));
    const remarks = parsed.remarks || "";

    console.log(`[Scoring] ${candidate._id} → ${job.title}: ${score}/100`);
    return { score, remarks };
  } catch (err) {
    console.error("[Scoring] Gemini scoring failed:", err.message);
    // Fall through to keyword-based fallback
    return keywordFallbackScore(candidate, job);
  }
}

/**
 * Simple keyword-overlap fallback scorer (no AI required).
 * Used when Gemini is unavailable or fails.
 */
function keywordFallbackScore(candidate, job) {
  const techSkills = (candidate.skills?.technical || []).map(s => s.toLowerCase());
  const mustHave = (job.requiredSkills?.mustHave || []).map(s => s.toLowerCase());
  const goodToHave = (job.requiredSkills?.goodToHave || []).map(s => s.toLowerCase());

  // Also extract keywords from job title + description
  const jobText = `${job.title || ""} ${job.description || ""}`.toLowerCase();
  const resumeText = (candidate.resume?.resumeText || "").toLowerCase();

  let score = 0;

  // Skills match: 50 pts
  if (mustHave.length > 0) {
    const hits = mustHave.filter(s => techSkills.includes(s) || resumeText.includes(s)).length;
    score += Math.round((hits / mustHave.length) * 35);
  } else {
    score += 20; // no required skills specified — neutral
  }

  if (goodToHave.length > 0) {
    const hits = goodToHave.filter(s => techSkills.includes(s) || resumeText.includes(s)).length;
    score += Math.round((hits / goodToHave.length) * 15);
  }

  // Experience level: 20 pts
  const expMap = { Fresher: 1, Intermediate: 2, Advanced: 3 };
  const candLevel = expMap[candidate.experienceLevel] || 1;
  // Most internships expect Fresher/Intermediate
  if (candLevel >= 1) score += 15;
  if (candLevel >= 2) score += 5;

  // Domain/resume text overlap: 30 pts
  const jobKeywords = jobText.split(/\W+/).filter(w => w.length > 3);
  const resumeWords = new Set(resumeText.split(/\W+/).filter(w => w.length > 3));
  const domainHits = jobKeywords.filter(k => resumeWords.has(k)).length;
  const domainScore = Math.min(30, Math.round((domainHits / Math.max(jobKeywords.length, 1)) * 300));
  score += domainScore;

  score = Math.max(0, Math.min(100, score));
  const remarks = `Keyword-based score: ${score}/100. ${
    score >= 70 ? "Strong candidate for this role." :
    score >= 40 ? "Partial match — some required skills may be missing." :
    "Low match — candidate skills do not strongly align with this job."
  }`;

  return { score, remarks };
}
