import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { TaskStatus } from "@/generated/prisma";

type RouteContext = { params: Promise<{ taskId: string }> };

// PATCH /api/tasks/[taskId] — Toggle atau update task status
export async function PATCH(req: NextRequest, { params }: RouteContext) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { taskId } = await params;
    const { status } = await req.json();

    // Verifikasi task milik user via milestone → project → userId
    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: {
        milestone: {
          include: { project: { select: { userId: true } } },
        },
      },
    });

    if (!task || task.milestone.project.userId !== session.user.id) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    const validStatuses: TaskStatus[] = ["TODO", "IN_PROGRESS", "DONE", "BLOCKED"];
    if (!validStatuses.includes(status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }

    const updated = await prisma.task.update({
      where: { id: taskId },
      data: {
        status: status as TaskStatus,
        completedAt: status === "DONE" ? new Date() : null,
      },
    });

    return NextResponse.json({ success: true, task: updated });
  } catch (error) {
    console.error("PATCH /api/tasks/[taskId]:", error);
    return NextResponse.json({ error: "Failed to update task" }, { status: 500 });
  }
}
