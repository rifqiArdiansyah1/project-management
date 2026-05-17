import { NextRequest, NextResponse } from "next/server";
import {
  genAI,
  GEMINI_MODEL,
  buildRoadmapPrompt,
  parseGeminiJSON,
  calcTotalHours,
  predictEndDate,
  ROADMAP_RESPONSE_SCHEMA,
} from "@/lib/gemini";

export async function POST(request: NextRequest) {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json({ error: "GEMINI_API_KEY is not configured" }, { status: 500 });
    }

    const { title, description, techStack, targetDate } = await request.json();

    if (!title || !description) {
      return NextResponse.json({ error: "Title and description are required" }, { status: 400 });
    }

    const model = genAI.getGenerativeModel({
      model: GEMINI_MODEL,
      generationConfig: {
        responseMimeType: "application/json",
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        responseSchema: ROADMAP_RESPONSE_SCHEMA as any,
      },
    });

    const prompt = buildRoadmapPrompt({ name: title, description, techStack, targetDate });

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    const data = parseGeminiJSON(text);

    // Attach metadata: total hours + predicted end date
    const totalHours = calcTotalHours(data.milestones);
    const predictedEnd = predictEndDate(new Date(), totalHours);

    return NextResponse.json({
      success: true,
      data,
      meta: {
        totalHours,
        predictedEndDate: predictedEnd.toISOString().split("T")[0],
        milestoneCount: data.milestones.length,
        taskCount: data.milestones.reduce((s, m) => s + m.tasks.length, 0),
      },
    });
  } catch (error) {
    console.error("AI Generation Error:", error);
    const msg = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { error: "Failed to generate roadmap", details: msg },
      { status: 500 }
    );
  }
}
