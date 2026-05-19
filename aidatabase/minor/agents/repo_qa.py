from openai import OpenAI
import os
from dotenv import load_dotenv

load_dotenv()
client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

def answer_repo_question(context, question):
    prompt = f"""
You are a senior developer.

Answer the question based ONLY on the given code context.

Context:
{context}

Question:
{question}

Instructions:
- Be precise
- Do NOT give full project summary
- Explain step-by-step if needed
- Focus only on the question
"""

    response = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[{"role": "user", "content": prompt}]
    )

    return response.choices[0].message.content