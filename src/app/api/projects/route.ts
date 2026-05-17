import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { ProjectStatus } from "@/generated/prisma";

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;
    const { name, title, description, techStack, githubRepo, startDate, targetDate, milestones } =
      await req.json();

    const projectName = name || title; // accept both 'name' and 'title'
    if (!projectName) {
      return NextResponse.json({ error: "Project name (title) is required" }, { status: 400 });
    }

    // Default: start today, target 3 months from now
    const resolvedStart = startDate ? new Date(startDate) : new Date();
    const resolvedTarget = targetDate
      ? new Date(targetDate)
      : new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);

    const project = await prisma.project.create({
      data: {
        name: projectName,
        description: description || "",
        techStack: techStack || [],
        githubRepo: githubRepo || null,
        status: ProjectStatus.ACTIVE,
        startDate: resolvedStart,
        targetDate: resolvedTarget,
        userId,
      },
    });

    // Create milestones + tasks if provided (from AI roadmap)
    if (milestones && Array.isArray(milestones)) {
      for (let i = 0; i < milestones.length; i++) {
        const m = milestones[i];
        const milestone = await prisma.milestone.create({
          data: {
            title: m.title,
            description: m.description || null,
            estimatedHours: m.estimatedHours || 8,
            difficulty: m.difficulty || "MEDIUM",
            startDate: resolvedStart,
            endDate: resolvedTarget,
            order: i + 1,
            projectId: project.id,
          },
        });

        if (m.tasks && Array.isArray(m.tasks)) {
          await prisma.task.createMany({
            data: m.tasks.map((t: { title: string }) => ({
              title: t.title,
              milestoneId: milestone.id,
            })),
          });
        }
      }
    }

    return NextResponse.json({ success: true, project });
  } catch (error: unknown) {
    console.error("Project Creation Error:", error);
    const msg = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: "Failed to save project", details: msg }, { status: 500 });
  }
}

export async function GET() {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const projects = await prisma.project.findMany({
      where: { userId: session.user.id },
      include: {
        milestones: {
          include: {
            tasks: { select: { status: true } },
            _count: { select: { tasks: true } },
          },
        },
        _count: {
          select: { milestones: true, healthChecks: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ success: true, projects });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    console.error("Project Fetch Error:", msg);
    return NextResponse.json({ error: "Failed to fetch projects", details: msg }, { status: 500 });
  }
}
