import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { ProjectStatus } from "@/generated/prisma";

type RouteContext = { params: Promise<{ id: string }> };

// ─── GET /api/projects/[id] ──────────────────────────────────────────────────
export async function GET(_req: NextRequest, { params }: RouteContext) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    const project = await prisma.project.findUnique({
      where: { id, userId: session.user.id },
      include: {
        milestones: {
          orderBy: { order: "asc" },
          include: {
            tasks: { orderBy: { status: "asc" } },
          },
        },
        healthChecks: {
          orderBy: { createdAt: "desc" },
          take: 5,
        },
        _count: { select: { milestones: true, healthChecks: true } },
      },
    });

    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, project });
  } catch (error) {
    console.error("GET /api/projects/[id]:", error);
    return NextResponse.json({ error: "Failed to fetch project" }, { status: 500 });
  }
}

// ─── PATCH /api/projects/[id] ────────────────────────────────────────────────
export async function PATCH(req: NextRequest, { params }: RouteContext) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();
    const { name, description, techStack, githubRepo, status, targetDate } = body;

    // Pastikan project milik user ini
    const existing = await prisma.project.findUnique({
      where: { id, userId: session.user.id },
    });
    if (!existing) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    const updated = await prisma.project.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(description !== undefined && { description }),
        ...(techStack && { techStack }),
        ...(githubRepo !== undefined && { githubRepo }),
        ...(status && { status: status as ProjectStatus }),
        ...(targetDate && { targetDate: new Date(targetDate) }),
      },
    });

    return NextResponse.json({ success: true, project: updated });
  } catch (error) {
    console.error("PATCH /api/projects/[id]:", error);
    return NextResponse.json({ error: "Failed to update project" }, { status: 500 });
  }
}

// ─── DELETE /api/projects/[id] — Soft delete (→ ARCHIVED) ───────────────────
export async function DELETE(_req: NextRequest, { params }: RouteContext) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    const existing = await prisma.project.findUnique({
      where: { id, userId: session.user.id },
    });
    if (!existing) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    const archived = await prisma.project.update({
      where: { id },
      data: { status: ProjectStatus.ARCHIVED },
    });

    return NextResponse.json({ success: true, project: archived });
  } catch (error) {
    console.error("DELETE /api/projects/[id]:", error);
    return NextResponse.json({ error: "Failed to archive project" }, { status: 500 });
  }
}
