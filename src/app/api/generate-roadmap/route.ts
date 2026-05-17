import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

const apiKey = process.env.GEMINI_API_KEY;
const genAI = new GoogleGenerativeAI(apiKey || "");

export async function POST(request: NextRequest) {
  try {
    if (!apiKey) {
      return NextResponse.json({ error: "GEMINI_API_KEY is not configured" }, { status: 500 });
    }

    const { title, description } = await request.json();

    if (!title || !description) {
      return NextResponse.json({ error: "Title and description are required" }, { status: 400 });
    }

    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const prompt = `
You are an expert AI Project Manager. Break down the following project into logical milestones and actionable daily tasks. 

Project Title: ${title}
Project Description & Tech Stack: ${description}

Instructions:
1. Divide the project into 2-5 major Milestones.
2. For each Milestone, list the specific Tasks required to complete it.
3. For each Task, estimate the time required in minutes (e.g., 60, 120, 240). Be realistic. A typical work day has about 480 minutes (8 hours) of capacity, but a developer might only spend 2-4 hours actively coding on a side project.
4. Assign a difficulty level to each Task ("EASY", "MEDIUM", "HARD").
5. Return the result strictly in valid JSON format matching the schema below. Do not include markdown code blocks (like \`\`\`json) or any other text in the response, just the JSON string.

JSON Schema:
{
  "milestones": [
    {
      "title": "string",
      "tasks": [
        {
          "title": "string",
          "description": "string",
          "estimated": number (in minutes),
          "difficulty": "EASY" | "MEDIUM" | "HARD"
        }
      ]
    }
  ]
}
`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    // Clean up potential markdown formatting from Gemini response
    let jsonString = text.trim();
    if (jsonString.startsWith("```json")) {
      jsonString = jsonString.slice(7, -3).trim();
    } else if (jsonString.startsWith("```")) {
      jsonString = jsonString.slice(3, -3).trim();
    }

    const data = JSON.parse(jsonString);

    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("AI Generation Error:", error);
    return NextResponse.json({ error: "Failed to generate roadmap" }, { status: 500 });
  }
}
