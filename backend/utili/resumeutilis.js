import fs from "fs";
import axios from "axios";
import { extractRawText } from "./aiprocessor.js";

const RESUME_PARSER_APP_NAME =
  process.env.RESUME_PARSER_APP_NAME || "resume_parser_agent";
const RESUME_PARSER_USER_ID = process.env.RESUME_PARSER_USER_ID || "u_1";

export const processResume = async (filePath, mimeType) => {
  try {
    const buffer = fs.readFileSync(filePath);

    // 1️⃣ Extract text from resume
    const rawText = await extractRawText(buffer, mimeType);

    if (!rawText || rawText.trim().length === 0) {
      throw new Error("Failed to extract text from resume");
    }

    // 🔥 IMPORTANT: baseUrl should NOT include /run
    const baseUrl =
      (process.env.RESUME_PARSER_BASE_URL || "http://localhost:8000").replace(
        /\/$/,
        ""
      );
    const appName = RESUME_PARSER_APP_NAME;
    const userId = RESUME_PARSER_USER_ID; // You can replace with real user ID
    const sessionId = "s_" + Date.now(); // unique session

    // 2️⃣ Create session automatically
    await axios.post(
      `${baseUrl}/apps/${appName}/users/${userId}/sessions/${sessionId}`
    );

    // 3️⃣ Send resume text to agent
    const response = await axios.post(`${baseUrl}/run`, {
      appName,
      userId,
      sessionId,
      newMessage: {
        role: "user",
        parts: [
          {
            text: `
You are a professional resume parser.

Extract:
- Name
- Email
- Phone
- Skills
- Education
- Experience
- Projects

Return strictly valid JSON.

Resume:
${rawText}
`
          }
        ]
      }
    });

    // 4️⃣ ADK returns array of events
    const events = response.data;

    const finalEvent = events[events.length - 1];
    const finalText =
      finalEvent?.content?.parts?.[0]?.text || "";

    let parsedData;

    // 5️⃣ Try parsing JSON safely
    try {
      parsedData = JSON.parse(finalText);
    } catch {
      parsedData = { rawOutput: finalText };
    }

    return {
      rawText,
      parsedData,
      aiData: {
        embedding: [],
        profileScore: 0
      }
    };

  } catch (error) {
    console.error(
      "Resume processing error:",
      error.response?.data || error.message
    );
    throw new Error("Resume parsing failed");
  }
};
