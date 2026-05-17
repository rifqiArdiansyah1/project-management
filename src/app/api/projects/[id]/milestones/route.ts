import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

type RouteContext = { params: Promise<{ id: string }> };

// POST /api/projects/[id]/milestones — Tambah milestone manual
export async function POST(req: NextRequest, { params }: RouteContext) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: projectId } = await params;

    // Pastikan project milik user
    const project = await prisma.project.findUnique({
      where: { id: projectId, userId: session.user.id },
      include: { _count: { select: { milestones: true } } },
    });
    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    const { title, description, estimatedHours, startDate, endDate } = await req.json();

    if (!title) {
      return NextResponse.json({ error: "Milestone title is required" }, { status: 400 });
    }

    const milestone = await prisma.milestone.create({
      data: {
        projectId,
        title,
        description: description || null,
        estimatedHours: estimatedHours || 8,
        startDate: startDate ? new Date(startDate) : new Date(project.startDate),
        endDate: endDate ? new Date(endDate) : new Date(project.targetDate),
        order: project._count.milestones + 1,
      },
      include: { tasks: true },
    });

    return NextResponse.json({ success: true, milestone }, { status: 201 });
  } catch (error) {
    console.error("POST /api/projects/[id]/milestones:", error);
    return NextResponse.json({ error: "Failed to create milestone" }, { status: 500 });
  }
}
