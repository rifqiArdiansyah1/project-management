import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const payload = await req.json();

    // Process commits in the payload (push event)
    if (payload.commits && Array.isArray(payload.commits)) {
      for (const commit of payload.commits) {
        const message = commit.message as string;

        // Regex to find issue patterns: "Fixes #123", "Resolves #123", "Close #123"
        const regex = /(?:fix(?:es|ed)?|resolve(?:s|d)?|close(?:s|d)?|done)\s+#(\d+)/i;
        const match = message.match(regex);

        if (match && match[1]) {
          const shortId = parseInt(match[1], 10);

          await prisma.task.updateMany({
            where: { shortId },
            data: { status: "DONE" },
          });

          console.log(`[Webhook] Marked task #${shortId} as DONE from commit: ${commit.id}`);
        }
      }
    }

    return NextResponse.json({ success: true, message: "Webhook processed" });
  } catch (error: any) {
    console.error("Webhook Error:", error);
    return NextResponse.json({ error: "Failed to process webhook" }, { status: 500 });
  }
}
