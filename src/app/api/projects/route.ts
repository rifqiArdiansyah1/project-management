import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    let userId = session?.user?.id;

    // Fallback for local development if Google Auth is not set up
    if (!userId && process.env.NODE_ENV === "development") {
      const dummyUser = await prisma.user.upsert({
        where: { email: "dev@example.com" },
        update: {},
        create: { email: "dev@example.com", name: "Developer" },
      });
      userId = dummyUser.id;
    }

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { title, description, milestones } = await req.json();

    if (!title || !milestones) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const project = await prisma.project.create({
      data: {
        title,
        description,
        userId,
      },
    });

    for (const m of milestones) {
      const milestone = await prisma.milestone.create({
        data: {
          title: m.title,
          projectId: project.id,
        },
      });

      if (m.tasks && Array.isArray(m.tasks)) {
        for (const t of m.tasks) {
          await prisma.task.create({
            data: {
              title: t.title,
              description: t.description || "",
              estimated: Number(t.estimated) || 60,
              difficulty: t.difficulty || "MEDIUM",
              projectId: project.id,
              milestoneId: milestone.id,
            },
          });
        }
      }
    }

    return NextResponse.json({ success: true, project });
  } catch (error: any) {
    console.error("Project Creation Error:", error);
    return NextResponse.json({ error: "Failed to save project" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    let userId = session?.user?.id;

    if (!userId && process.env.NODE_ENV === "development") {
      const dummyUser = await prisma.user.findUnique({ where: { email: "dev@example.com" } });
      userId = dummyUser?.id;
    }

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const projects = await prisma.project.findMany({
      where: { userId },
      include: {
        _count: {
          select: { tasks: true, milestones: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ success: true, projects });
  } catch (error: any) {
    console.error("Project Fetch Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch projects", details: error.message },
      { status: 500 }
    );
  }
}
