import fs from "fs";
import dotenv from "dotenv";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { PromptTemplate } from "@langchain/core/prompts";
import { extractRawText } from "./aiprocessor.js";

dotenv.config();

const GEMINI_API_KEY = process.env.GEMINI_API_KEY?.trim();
const aiEnabled = Boolean(GEMINI_API_KEY);

const model = aiEnabled && new ChatGoogleGenerativeAI({
  apiKey: GEMINI_API_KEY,
  model: "gemini-2.5-flash",
  temperature: 0,
});

const RESUME_PARSE_PROMPT = new PromptTemplate({
  template: `You are a professional resume parser. Extract structured information from this resume.

Resume Text:
{resumeText}

Return ONLY valid JSON with this exact structure (no markdown, no code fences):
{{
  "personalInfo": {{
    "name": "string",
    "email": "string",
    "phone": "string",
    "location": "string"
  }},
  "skills": {{
    "technical": ["skill1", "skill2"],
    "soft": ["skill1", "skill2"]
  }},
  "education": [
    {{
      "degree": "string",
      "branch": "string",
      "institute": "string",
      "startYear": 0,
      "endYear": 0
    }}
  ],
  "professional": {{
    "experienceLevel": "Fresher|Intermediate|Advanced",
    "experience": [
      {{
        "title": "string",
        "company": "string",
        "description": "string"
      }}
    ],
    "projects": [
      {{
        "name": "string",
        "description": "string",
        "technologies": ["tech1"]
      }}
    ]
  }}
}}

Be precise. If data is missing, use empty strings or empty arrays.`,
  inputVariables: ["resumeText"],
});

/**
 * Clean JSON from LLM response — strip markdown fences, find valid JSON.
 */
function cleanJsonResponse(raw) {
  let cleaned = raw.trim();
  // Strip markdown code fences
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");
  // Find first { to last }
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start !== -1 && end !== -1 && end > start) {
    cleaned = cleaned.substring(start, end + 1);
  }
  return cleaned;
}

/**
 * Process a resume file: extract text → parse with Gemini → return structured data.
 */
export const processResume = async (filePath, mimeType) => {
  try {
    const buffer = fs.readFileSync(filePath);

    // 1. Extract raw text from PDF/DOCX
    const rawText = await extractRawText(buffer, mimeType);

    if (!rawText || rawText.trim().length === 0) {
      throw new Error("Failed to extract text from resume");
    }

    // 2. Parse with Gemini if available, otherwise return raw
    let parsedData = {
      personalInfo: { name: "", email: "", phone: "", location: "" },
      skills: { technical: [], soft: [] },
      education: [],
      professional: { experienceLevel: "Fresher", experience: [], projects: [] },
    };

    if (aiEnabled) {
      try {
        const chain = RESUME_PARSE_PROMPT.pipe(model);
        const response = await chain.invoke({ resumeText: rawText.substring(0, 8000) });
        const cleaned = cleanJsonResponse(response.content);
        parsedData = JSON.parse(cleaned);
      } catch (parseError) {
        console.error("[Resume] AI parsing failed, returning raw text:", parseError.message);
      }
    } else {
      console.warn("[Resume] AI not available. Returning raw text only.");
    }

    return {
      rawText,
      parsedData,
      aiData: {
        embedding: [],
        profileScore: 0,
      },
    };
  } catch (error) {
    console.error("[Resume] Processing error:", error.message);
    throw new Error("Resume parsing failed: " + error.message);
  }
};
