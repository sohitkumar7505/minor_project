import dotenv from "dotenv";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { PromptTemplate } from "@langchain/core/prompts";

dotenv.config();

const GEMINI_API_KEY = process.env.GEMINI_API_KEY?.trim();
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const GEMINI_TEMPERATURE = Number(process.env.GEMINI_TEMPERATURE ?? 0.7);

const aiEnabled = Boolean(GEMINI_API_KEY);

const model =
  aiEnabled &&
  new ChatGoogleGenerativeAI({
    apiKey: GEMINI_API_KEY,
    model: GEMINI_MODEL,
    temperature: Number.isFinite(GEMINI_TEMPERATURE)
      ? GEMINI_TEMPERATURE
      : 0.7,
  });

if (!aiEnabled) {
  console.warn(
    "[Gemini] API key missing. Interview flows will use safe fallbacks."
  );
}

const FALLBACK_QUESTIONS = {
  Technical: [
    "Can you walk me through a challenging technical project where you were responsible for delivery?",
    "How do you decide when to refactor an existing system versus building a new component?",
    "What steps do you take to validate that your {role} delivery will scale with real user traffic?",
    "Describe how you debug a production incident while keeping stakeholders updated.",
    "How do you balance writing clean code with meeting tight deadlines?"
  ],
  HR: [
    "Tell me about a time you had to resolve a conflict within your team.",
    "What motivates you to take ownership of difficult problems as a {role}?",
    "How do you ensure you stay aligned with company goals when priorities shift?",
    "Describe a moment when feedback helped you grow professionally.",
    "How do you maintain work-life balance, especially during high-pressure periods?"
  ],
  Behavioral: [
    "Share a situation where you had to learn something new quickly; how did you approach it?",
    "Describe a time you failed at something and what you learned from it.",
    "How do you handle ambiguous expectations on a project?",
    "Tell me about the proudest achievement in your last role.",
    "Explain how you keep your team motivated during long-term initiatives."
  ],
  "System Design": [
    "How would you approach designing a real-time collaboration platform as a {role}?",
    "Walk me through how you would scale a service to millions of users.",
    "What trade-offs do you consider when choosing databases for a high-throughput system?",
    "Describe the monitoring and observability you implement for a mission-critical system.",
    "How do you balance extensibility and simplicity when designing new APIs?"
  ],
  Leadership: [
    "How do you influence cross-functional teams without direct authority?",
    "Describe a time you drove a major change initiative from idea to execution.",
    "How do you mentor junior teammates and measure their growth?",
    "What frameworks do you use to prioritize a portfolio of competing projects?",
    "How do you create psychological safety for your team while still holding them accountable?"
  ],
};

const cleanQuestionList = (raw) =>
  raw
    .split("\n")
    .map((q) => q.replace(/^[\d\.\-\•\*\)\]]+\s*/, "").trim())
    .filter((q) => q && q.length > 10);

export const generateQuestions = async (type, role) => {
  if (!aiEnabled) {
    const fallback = FALLBACK_QUESTIONS[type] || FALLBACK_QUESTIONS.Technical;
    return fallback.map((q) => q.replace(/\{role\}/g, role || "candidate"));
  }

  const prompt = new PromptTemplate({
    template: `You are an experienced interviewer conducting a {type} interview for a {role} position.

Generate EXACTLY 5 open-ended, human-sounding questions that follow-up on each other, progress from broad to specific, and are relevant to the role and type.

Interview Type: {type}
Role: {role}

Return one question per line, no numbering, no quotes.`,
    inputVariables: ["type", "role"],
  });

  const chain = prompt.pipe(model);
  const response = await chain.invoke({ type, role });
  const list = cleanQuestionList(response.content);

  if (list.length) return list;

  return FALLBACK_QUESTIONS[type]?.map((q) =>
    q.replace(/\{role\}/g, role || "candidate")
  );
};

export const generateFinalReport = async (intro, qa) => {
  if (!aiEnabled) {
    return [
      `Overall Performance: 7/10 — Good structure, add more specifics.`,
      "",
      "KEY STRENGTHS:",
      "- Clearly explains past projects.",
      "- Maintains calm under pressure.",
      "",
      "AREAS FOR IMPROVEMENT:",
      "- Share more metrics when describing impact.",
      "- Explain trade-offs more explicitly.",
      "",
      "COMMUNICATION SKILLS: Structured answers, friendly tone.",
      "TECHNICAL KNOWLEDGE: Solid fundamentals, needs broader exposure to edge cases.",
      "RECOMMENDATIONS: Study scalable architecture patterns and rehearse STAR stories.",
      "HIRING RECOMMENDATION: Maybe — follow up with a whiteboard.",
    ].join("\n");
  }

  const prompt = new PromptTemplate({
    template: `You are a professional interviewer writing a report as described below.

CANDIDATE BACKGROUND:
{intro}

INTERVIEW Q&A:
{qa}

Create a report with sections:
1. OVERALL PERFORMANCE SCORE [X/10] with justification
2. KEY STRENGTHS (2-3 specific points referencing answers)
3. AREAS FOR IMPROVEMENT (2-3 actionable tips)
4. COMMUNICATION SKILLS
5. TECHNICAL/DOMAIN KNOWLEDGE
6. RECOMMENDATIONS (2-3 actionable resources/topics)
7. HIRING RECOMMENDATION (yes/no/maybe plus reasoning)

Keep the tone warm, specific, and human. Limit to 300-400 words.`,
    inputVariables: ["intro", "qa"],
  });

  const chain = prompt.pipe(model);
  const response = await chain.invoke({ intro, qa });
  return response.content;
};

export const evaluateAnswer = async (question, answer) => {
  if (!aiEnabled) {
    return `Good attempt. Focus on highlighting measurable outcomes next time.`;
  }

  const prompt = new PromptTemplate({
    template: `You are an interviewer providing short feedback.

Question: {question}
Answer: {answer}

Give a 2-3 sentence response describing what was strong and one improvement.`,
    inputVariables: ["question", "answer"],
  });

  const chain = prompt.pipe(model);
  const response = await chain.invoke({ question, answer });
  return response.content;
};
