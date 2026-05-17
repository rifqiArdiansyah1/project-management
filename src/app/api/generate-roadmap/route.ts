import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/session";
import { getRateLimiter } from "@/lib/rate-limit";
import {
  genAI,
  GEMINI_MODEL,
  buildRoadmapPrompt,
  parseGeminiJSON,
  calcTotalHours,
  predictEndDate,
  ROADMAP_RESPONSE_SCHEMA,
} from "@/lib/gemini";

const generateRoadmapSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters"),
  description: z.string().min(10, "Description must be at least 10 characters"),
  techStack: z.array(z.string()).optional(),
  targetDate: z.string().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json({ error: "GEMINI_API_KEY is not configured" }, { status: 500 });
    }

    // Rate Limiting
    const rateLimiter = getRateLimiter();
    if (rateLimiter) {
      const { success, limit, remaining, reset } = await rateLimiter.limit(session.user.id);

      if (!success) {
        return NextResponse.json(
          { error: "Too many requests. Please try again later." },
          {
            status: 429,
            headers: {
              "X-RateLimit-Limit": limit.toString(),
              "X-RateLimit-Remaining": remaining.toString(),
              "X-RateLimit-Reset": reset.toString(),
            },
          }
        );
      }
    }

    const body = await request.json();
    const validatedData = generateRoadmapSchema.parse(body);

    const { title, description, techStack, targetDate } = validatedData;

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
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation error", details: error.errors },
        { status: 400 }
      );
    }
    const msg = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { error: "Failed to generate roadmap", details: msg },
      { status: 500 }
    );
  }
}
