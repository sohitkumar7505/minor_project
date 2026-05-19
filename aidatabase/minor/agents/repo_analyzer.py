
from openai import OpenAI
from dotenv import load_dotenv

load_dotenv()
client = OpenAI()


def analyze_repo(chunks, readme_text=""):
    combined_code = "\n\n".join(chunks[:8])

    prompt = f"""
You are a senior software engineer.

Analyze this GitHub repository:

README:
{readme_text}

Code:
{combined_code}

Give structured output:

1. Project Purpose
2. Tech Stack (very important)
3. Architecture Style
4. Key Features
5. Important Files / Modules
6. Complexity Level (Low/Medium/High)
7. Possible Interview Questions (3)

Be precise and technical.
"""

    response = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[{"role": "user", "content": prompt}]
    )

    return response.choices[0].message.content