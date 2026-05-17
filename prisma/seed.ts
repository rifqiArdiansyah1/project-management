import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma";
import { PrismaPg } from "@prisma/adapter-pg";
import { ProjectStatus, TaskStatus, Difficulty, Severity } from "../src/generated/prisma";
import pg from "pg";

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("🌱 Seeding database...");

  // Hapus data lama
  await prisma.healthCheck.deleteMany();
  await prisma.task.deleteMany();
  await prisma.milestone.deleteMany();
  await prisma.project.deleteMany();
  await prisma.session.deleteMany();
  await prisma.account.deleteMany();
  await prisma.user.deleteMany();

  // Seed user dummy
  const user = await prisma.user.create({
    data: {
      name: "Rifqi Ardiansyah",
      email: "dev@devpilot.app",
      image: "https://avatars.githubusercontent.com/u/1?v=4",
    },
  });
  console.log(`✅ User created: ${user.email}`);

  // Seed project dummy
  const project = await prisma.project.create({
    data: {
      userId: user.id,
      name: "DevPilot",
      description: "AI-powered project management tool for solo developers",
      techStack: ["Next.js", "PostgreSQL", "Prisma", "Gemini AI"],
      githubRepo: "rifqiArdiansyah1/project-management",
      status: ProjectStatus.ACTIVE,
      startDate: new Date("2025-05-01"),
      targetDate: new Date("2025-08-01"),
    },
  });
  console.log(`✅ Project created: ${project.name}`);

  // Seed milestones
  const milestone1 = await prisma.milestone.create({
    data: {
      projectId: project.id,
      title: "Foundation & Setup",
      description: "Setup project infrastructure, auth, database schema",
      estimatedHours: 20,
      difficulty: Difficulty.EASY,
      status: TaskStatus.IN_PROGRESS,
      startDate: new Date("2025-05-01"),
      endDate: new Date("2025-05-14"),
      order: 1,
    },
  });

  const milestone2 = await prisma.milestone.create({
    data: {
      projectId: project.id,
      title: "Core CRUD & Dashboard",
      description: "Project management CRUD, AI roadmap generation, dashboard UI",
      estimatedHours: 22,
      difficulty: Difficulty.MEDIUM,
      status: TaskStatus.TODO,
      startDate: new Date("2025-05-15"),
      endDate: new Date("2025-05-28"),
      order: 2,
    },
  });
  console.log(`✅ Milestones created: ${milestone1.title}, ${milestone2.title}`);

  // Seed tasks
  await prisma.task.createMany({
    data: [
      {
        milestoneId: milestone1.id,
        title: "Setup Next.js + Tailwind + Shadcn",
        status: TaskStatus.DONE,
      },
      {
        milestoneId: milestone1.id,
        title: "Configure ESLint + Prettier + Husky",
        status: TaskStatus.DONE,
      },
      {
        milestoneId: milestone1.id,
        title: "Setup Prisma schema + Docker DB",
        status: TaskStatus.DONE,
      },
      {
        milestoneId: milestone1.id,
        title: "NextAuth v5 Google + GitHub OAuth",
        status: TaskStatus.IN_PROGRESS,
      },
      {
        milestoneId: milestone1.id,
        title: "Login page UI + middleware protection",
        status: TaskStatus.IN_PROGRESS,
      },
      {
        milestoneId: milestone1.id,
        title: "Seed script + utility functions",
        status: TaskStatus.TODO,
      },
      {
        milestoneId: milestone2.id,
        title: "Project CRUD API routes",
        status: TaskStatus.TODO,
      },
      {
        milestoneId: milestone2.id,
        title: "Dashboard overview page",
        status: TaskStatus.TODO,
      },
      {
        milestoneId: milestone2.id,
        title: "Gemini AI roadmap generation",
        status: TaskStatus.TODO,
      },
    ],
  });
  console.log("✅ Tasks seeded");

  // Seed health check dummy
  await prisma.healthCheck.create({
    data: {
      projectId: project.id,
      message: "Milestone 'Foundation & Setup' berjalan sesuai jadwal. Lanjutkan momentum ini!",
      severity: Severity.INFO,
    },
  });
  console.log("✅ HealthCheck seeded");

  console.log("\n🎉 Seeding selesai!");
}

main()
  .catch((e) => {
    console.error("❌ Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
