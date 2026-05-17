/**
 * lib/gemini.ts
 * Centralized Gemini AI client, type definitions, prompt templates, and helpers.
 * Used by /api/ai/breakdown and /api/generate-roadmap.
 */

import { GoogleGenerativeAI, SchemaType } from "@google/generative-ai";

// ─── Client singleton ─────────────────────────────────────────────────────────
function createGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY environment variable is not set.");
  return new GoogleGenerativeAI(apiKey);
}

const globalForGemini = globalThis as unknown as { gemini?: GoogleGenerativeAI };
export const genAI = globalForGemini.gemini ?? createGeminiClient();
if (process.env.NODE_ENV !== "production") globalForGemini.gemini = genAI;

export const GEMINI_MODEL = "gemini-2.5-flash";

// ─── Type Definitions ─────────────────────────────────────────────────────────
export type TaskDifficulty = "EASY" | "MEDIUM" | "HARD";

export interface GeminiTask {
  title: string;
  description: string;
  estimated: number; // minutes
  difficulty: TaskDifficulty;
}

export interface GeminiMilestone {
  title: string;
  description: string;
  estimatedHours: number;
  tasks: GeminiTask[];
}

export interface GeminiRoadmapOutput {
  milestones: GeminiMilestone[];
}

// ─── JSON Schema for structured output ───────────────────────────────────────
export const ROADMAP_RESPONSE_SCHEMA = {
  type: SchemaType.OBJECT,
  properties: {
    milestones: {
      type: SchemaType.ARRAY,
      items: {
        type: SchemaType.OBJECT,
        properties: {
          title: { type: SchemaType.STRING },
          description: { type: SchemaType.STRING },
          estimatedHours: { type: SchemaType.NUMBER },
          tasks: {
            type: SchemaType.ARRAY,
            items: {
              type: SchemaType.OBJECT,
              properties: {
                title: { type: SchemaType.STRING },
                description: { type: SchemaType.STRING },
                estimated: { type: SchemaType.NUMBER },
                difficulty: { type: SchemaType.STRING },
              },
              required: ["title", "description", "estimated", "difficulty"],
            },
          },
        },
        required: ["title", "description", "estimatedHours", "tasks"],
      },
    },
  },
  required: ["milestones"],
};

// ─── System Prompt ────────────────────────────────────────────────────────────
export function buildRoadmapPrompt(params: {
  name: string;
  description: string;
  techStack?: string[];
  targetDate?: string;
}): string {
  const { name, description, techStack, targetDate } = params;
  const techLine = techStack && techStack.length > 0 ? `Tech Stack: ${techStack.join(", ")}` : "";
  const deadlineLine = targetDate ? `Target Date: ${targetDate}` : "";

  return `You are an expert AI Project Manager with 10+ years of experience leading software teams.

Your task: Break down the following software project into realistic milestones and actionable daily tasks.

Project Information:
- Name: ${name}
- Description: ${description}
${techLine}
${deadlineLine}

Instructions:
1. Create 3–5 major Milestones that represent logical phases of development.
2. For each Milestone, write a concise description of what will be accomplished.
3. Estimate total hours for each Milestone (realistic, accounting for complexity).
4. For each Milestone, list 3–8 specific Tasks required to complete it.
5. For each Task:
   - Title: action-oriented, specific (e.g. "Implement JWT authentication middleware")
   - Description: 1-2 sentences about what this task involves
   - Estimated time in minutes (60–480 range, realistic for a developer)
   - Difficulty: "EASY" | "MEDIUM" | "HARD"
6. Prioritize tasks in logical order (setup before implementation, implementation before testing).
7. Return ONLY valid JSON matching the schema. No markdown, no explanation text.`;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Strip markdown code fences (```json ... ```) from Gemini text output.
 */
export function stripMarkdownCodeFences(text: string): string {
  let cleaned = text.trim();
  if (cleaned.startsWith("```json")) {
    cleaned = cleaned.slice(7);
  } else if (cleaned.startsWith("```")) {
    cleaned = cleaned.slice(3);
  }
  if (cleaned.endsWith("```")) {
    cleaned = cleaned.slice(0, -3);
  }
  return cleaned.trim();
}

/**
 * Parse Gemini text response to typed GeminiRoadmapOutput.
 * Throws on invalid JSON or schema mismatch.
 */
export function parseGeminiJSON(text: string): GeminiRoadmapOutput {
  const cleaned = stripMarkdownCodeFences(text);
  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error(`Gemini returned invalid JSON: ${cleaned.slice(0, 200)}`);
  }
  return validateMilestones(parsed);
}

/**
 * Validate parsed JSON against expected GeminiRoadmapOutput shape.
 * Returns typed result or throws descriptive error.
 */
export function validateMilestones(data: unknown): GeminiRoadmapOutput {
  if (!data || typeof data !== "object") {
    throw new Error("Response is not an object.");
  }
  const obj = data as Record<string, unknown>;

  if (!Array.isArray(obj.milestones)) {
    throw new Error("Response missing 'milestones' array.");
  }

  const validDifficulties = new Set(["EASY", "MEDIUM", "HARD"]);

  const milestones: GeminiMilestone[] = obj.milestones.map((m: unknown, mi: number) => {
    if (!m || typeof m !== "object") throw new Error(`Milestone[${mi}] is not an object.`);
    const milestone = m as Record<string, unknown>;

    if (typeof milestone.title !== "string" || !milestone.title) {
      throw new Error(`Milestone[${mi}] missing title.`);
    }

    if (!Array.isArray(milestone.tasks)) {
      throw new Error(`Milestone[${mi}] missing tasks array.`);
    }

    const tasks: GeminiTask[] = milestone.tasks.map((t: unknown, ti: number) => {
      if (!t || typeof t !== "object") throw new Error(`Task[${mi}][${ti}] is not an object.`);
      const task = t as Record<string, unknown>;

      if (typeof task.title !== "string" || !task.title) {
        throw new Error(`Task[${mi}][${ti}] missing title.`);
      }

      const estimated = typeof task.estimated === "number" ? task.estimated : 60;
      const difficulty = validDifficulties.has(String(task.difficulty))
        ? (task.difficulty as TaskDifficulty)
        : "MEDIUM";

      return {
        title: task.title,
        description: typeof task.description === "string" ? task.description : "",
        estimated,
        difficulty,
      };
    });

    // Calculate estimatedHours from tasks if not provided
    const totalMinutes = tasks.reduce((sum, t) => sum + t.estimated, 0);
    const estimatedHours =
      typeof milestone.estimatedHours === "number"
        ? milestone.estimatedHours
        : Math.round(totalMinutes / 60);

    return {
      title: milestone.title,
      description: typeof milestone.description === "string" ? milestone.description : "",
      estimatedHours,
      tasks,
    };
  });

  return { milestones };
}

/**
 * Calculate total estimated hours across all milestones.
 */
export function calcTotalHours(milestones: GeminiMilestone[]): number {
  return milestones.reduce((sum, m) => sum + m.estimatedHours, 0);
}

/**
 * Predict end date based on start date and total hours, assuming 4 productive hours/day.
 */
export function predictEndDate(startDate: Date, totalHours: number): Date {
  const workingHoursPerDay = 4;
  const daysNeeded = Math.ceil(totalHours / workingHoursPerDay);
  const endDate = new Date(startDate);
  endDate.setDate(endDate.getDate() + daysNeeded);
  return endDate;
}
