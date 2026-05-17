import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

type RouteContext = { params: Promise<{ milestoneId: string }> };

// PATCH /api/milestones/[milestoneId] — Update status & actualHours
export async function PATCH(req: NextRequest, { params }: RouteContext) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { milestoneId } = await params;
    const { status, actualHours } = await req.json();

    // Verifikasi milestone milik user
    const milestone = await prisma.milestone.findUnique({
      where: { id: milestoneId },
      include: { project: { select: { userId: true } } },
    });

    if (!milestone || milestone.project.userId !== session.user.id) {
      return NextResponse.json({ error: "Milestone not found" }, { status: 404 });
    }

    const updated = await prisma.milestone.update({
      where: { id: milestoneId },
      data: {
        ...(status && { status }),
        ...(actualHours !== undefined && { actualHours }),
        ...(status === "DONE" && { completedAt: new Date() }),
      },
      include: { tasks: { select: { status: true } } },
    });

    return NextResponse.json({ success: true, milestone: updated });
  } catch (error) {
    console.error("PATCH /api/milestones/[milestoneId]:", error);
    return NextResponse.json({ error: "Failed to update milestone" }, { status: 500 });
  }
}
