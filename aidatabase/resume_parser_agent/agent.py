from google.adk.agents.llm_agent import Agent


# -----------------------------
# Resume Parsing Agent
# -----------------------------

resume_parser_agent = Agent(
    model="gemini-3-flash-preview",
    name="resume_parser_agent",
    description="Parses resume text into structured JSON format.",
    instruction="""
You are a professional resume parsing AI.

Extract structured information from the resume provided.

Return STRICT JSON only in this format:

{
   "personalInfo": {
      "name": "String",
      "email": "String",
      "phone": "String",
      "location": "String"
    },
    "education": [
      {
        "degree": "String",
        "branch": "String",
        "institute": "String",
        "startYear": 0,
        "endYear": 0
      }
  ],
  "skills": {
    "technical": [],
    "soft": []
  },
  "professional": {
    "experienceLevel": "Fresher | Intermediate | Advanced"
  }
}

Rules:
- Return ONLY raw JSON
- No markdown
- No explanations
- experienceLevel must be one of:
  Fresher, Intermediate, Advanced
""",
)

# Root agent (required)
root_agent = resume_parser_agent