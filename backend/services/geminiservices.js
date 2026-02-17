import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { PromptTemplate } from "@langchain/core/prompts";
import dotenv from 'dotenv';
dotenv.config();    

const model = new ChatGoogleGenerativeAI({
  apiKey: process.env.GEMINI_API_KEY,
  model: "gemini-2.5-flash",
  temperature: 0.7, // Slightly higher for more natural variation
});

// 🔹 Generate Interview Questions
export const generateQuestions = async (type, role) => {
  const prompt = new PromptTemplate({
    template: `You are an experienced interviewer conducting a {type} interview for a {role} position.

Your goal is to ask thoughtful, realistic questions that would actually be asked in a professional interview setting.

Generate EXACTLY 5 interview questions that:
- Sound natural and conversational (as if spoken by a real person)
- Are relevant to the role and interview type
- Progress from easier to more challenging
- Are open-ended to encourage detailed responses
- Avoid overly formal or robotic language

Interview Type: {type}
Role: {role}

Format: One question per line, no numbering, no bullets, plain text only.

Examples of natural phrasing:
- "Can you walk me through a challenging project you've worked on?"
- "Tell me about a time when you had to learn a new technology quickly."
- "How do you approach debugging a complex issue?"

Now generate 5 questions:`,
    inputVariables: ["type", "role"],
  });

  const chain = prompt.pipe(model);
  const response = await chain.invoke({ type, role });

  return response.content
    .split("\n")
    .map(q => q.replace(/^[\d\.\-\•\*\)\]]+\s*/g, "").trim())
    .filter(q => q && q.length > 10);
};

// 🔹 Evaluate Individual Answer
export const evaluateAnswer = async (question, answer) => {
  const prompt = new PromptTemplate({
    template: `You are an interviewer providing quick, constructive feedback.

Question: {question}
Answer: {answer}

Provide a brief evaluation (2-3 sentences) covering:
- What was good about the answer
- One area for improvement

Be encouraging but honest. Keep it conversational.`,
    inputVariables: ["question", "answer"],
  });

  const chain = prompt.pipe(model);
  const response = await chain.invoke({ question, answer });

  return response.content;
};

// 🔹 Generate Final Interview Report
export const generateFinalReport = async (intro, qa) => {
  const prompt = new PromptTemplate({
    template: `You are a professional interviewer providing feedback after completing an interview.

CANDIDATE BACKGROUND:
{intro}

INTERVIEW Q&A:
{qa}

Write a comprehensive but concise interview evaluation report with these sections:

1. OVERALL PERFORMANCE SCORE: [X/10]
   - Brief justification for the score

2. KEY STRENGTHS:
   - 2-3 specific strengths demonstrated in the interview
   - Reference actual answers given

3. AREAS FOR IMPROVEMENT:
   - 2-3 constructive areas where the candidate could improve
   - Be specific and actionable

4. COMMUNICATION SKILLS:
   - Clarity of expression
   - Structure of responses
   - Use of examples

5. TECHNICAL/DOMAIN KNOWLEDGE:
   - Depth of understanding
   - Practical experience
   - Problem-solving approach

6. RECOMMENDATIONS:
   - 2-3 actionable tips for future interviews
   - Resources or topics to study

7. HIRING RECOMMENDATION:
   - Clear yes/no/maybe with brief reasoning

TONE GUIDELINES:
- Professional but warm and encouraging
- Honest and constructive
- Specific rather than generic
- Human-like, not robotic
- Use "you" when addressing the candidate

Keep the report between 300-400 words.`,
    inputVariables: ["intro", "qa"],
  });

  const chain = prompt.pipe(model);
  const response = await chain.invoke({ intro, qa });

  return response.content;
};

// 🔹 Generate Follow-up Question (for deeper exploration)
export const generateFollowUp = async (question, answer) => {
  const prompt = new PromptTemplate({
    template: `Based on this Q&A, generate ONE natural follow-up question to dig deeper:

Original Question: {question}
Answer: {answer}

The follow-up should:
- Be conversational and natural
- Explore a specific detail they mentioned
- Encourage them to elaborate

Just return the follow-up question, nothing else.`,
    inputVariables: ["question", "answer"],
  });

  const chain = prompt.pipe(model);
  const response = await chain.invoke({ question, answer });

  return response.content.trim();
};