import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { google } from "googleapis";
import { addMinutes } from "date-fns";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const projectId = params.id;

    // 1. Fetch Project & Tasks
    const project = await prisma.project.findUnique({
      where: { id: projectId, userId: session.user.id },
      include: {
        tasks: {
          where: { status: "TODO" },
        },
      },
    });

    if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });
    if (project.tasks.length === 0)
      return NextResponse.json({ success: true, syncedCount: 0, message: "No tasks to sync" });

    // 2. Fetch User's Google Account for access token
    const account = await prisma.account.findFirst({
      where: { userId: session.user.id, provider: "google" },
    });

    if (!account || (!account.access_token && !account.refresh_token)) {
      return NextResponse.json(
        { error: "Google Calendar not connected. Please re-login." },
        { status: 400 }
      );
    }

    // 3. Setup Google Calendar API
    const oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET
    );

    oauth2Client.setCredentials({
      access_token: account.access_token,
      refresh_token: account.refresh_token,
    });

    const calendar = google.calendar({ version: "v3", auth: oauth2Client });

    // 4. Create Events (Time-blocking algorithm)
    // For simplicity: schedule starting from tomorrow 09:00 AM sequentially
    let currentTime = new Date();
    currentTime.setDate(currentTime.getDate() + 1); // Start tomorrow
    currentTime.setHours(9, 0, 0, 0);

    let syncedCount = 0;

    for (const task of project.tasks) {
      // If it's past 5 PM, move to next day 9 AM
      if (currentTime.getHours() >= 17) {
        currentTime.setDate(currentTime.getDate() + 1);
        currentTime.setHours(9, 0, 0, 0);
      }

      // Skip weekends (optional, but good for vibe)
      while (currentTime.getDay() === 0 || currentTime.getDay() === 6) {
        currentTime.setDate(currentTime.getDate() + 1);
        currentTime.setHours(9, 0, 0, 0);
      }

      const startTime = new Date(currentTime);
      const endTime = addMinutes(startTime, task.estimated);

      await calendar.events.insert({
        calendarId: "primary",
        requestBody: {
          summary: `[${project.title}] ${task.title}`,
          description: task.description || "",
          start: { dateTime: startTime.toISOString() },
          end: { dateTime: endTime.toISOString() },
          colorId: task.difficulty === "HARD" ? "11" : task.difficulty === "MEDIUM" ? "5" : "9",
        },
      });

      // Mark task as IN_PROGRESS or synced
      await prisma.task.update({
        where: { id: task.id },
        data: { status: "IN_PROGRESS" },
      });

      // Move time forward for next task, add 15 mins break
      currentTime = addMinutes(endTime, 15);
      syncedCount++;
    }

    return NextResponse.json({ success: true, syncedCount });
  } catch (error: any) {
    console.error("Calendar Sync Error:", error);
    return NextResponse.json(
      {
        error:
          "Failed to sync with calendar. You may need to grant calendar permissions during login.",
      },
      { status: 500 }
    );
  }
}
