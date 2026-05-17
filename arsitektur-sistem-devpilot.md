# DevPilot — AI-Powered Project Roadmap System

## Arsitektur Sistem & Technical Blueprint

---

## 1. Visi Produk

**DevPilot** adalah platform manajemen progres proyek berbasis AI yang dirancang khusus untuk developer. Sistem ini mengeliminasi overhead pencatatan manual dengan memanfaatkan AI untuk auto-generate roadmap, sinkronisasi otomatis ke Google Calendar, dan monitoring progres via GitHub Webhooks.

---

## 2. System Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENT LAYER                             │
│   Next.js 14 (App Router) + Tailwind CSS + Shadcn/UI           │
│   ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────┐  │
│   │Dashboard │ │Timeline  │ │AI Wizard │ │Public Share View │  │
│   │(Kanban + │ │(Gantt +  │ │(Breakdown│ │(Read-only Link)  │  │
│   │Rings)    │ │Progress) │ │Wizard)   │ │                  │  │
│   └──────────┘ └──────────┘ └──────────┘ └──────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              │ HTTPS/WSS
┌─────────────────────────────────────────────────────────────────┐
│                         API LAYER                               │
│   Next.js API Routes (Edge Runtime)                             │
│   ┌────────────┐ ┌────────────┐ ┌────────────┐ ┌────────────┐  │
│   │/api/ai     │ │/api/       │ │/api/       │ │/api/       │  │
│   │breakdown   │ │projects    │ │webhook/gh  │ │calendar    │  │
│   └────────────┘ └────────────┘ └────────────┘ └────────────┘  │
└─────────────────────────────────────────────────────────────────┘
         │                    │                    │
┌────────▼──────┐   ┌─────────▼──────┐  ┌─────────▼──────────┐
│  Gemini API   │   │   PostgreSQL   │  │  Google Calendar   │
│  (AI Engine)  │   │   + Prisma ORM │  │  API v3            │
│               │   │   (Neon DB /   │  │                    │
│  - Breakdown  │   │   Supabase)    │  │  - Auto create     │
│  - Health     │   │                │  │    time blocks     │
│    Check      │   │  Redis Cache   │  │  - Update on task  │
│  - Estimasi   │   │  (Upstash)     │  │    completion      │
└───────────────┘   └────────────────┘  └────────────────────┘
                              │
                    ┌─────────▼──────┐
                    │  GitHub API    │
                    │  + Webhooks    │
                    │                │
                    │  - Push events │
                    │  - PR merged   │
                    │  - Commit →    │
                    │    progress %  │
                    └────────────────┘
```

---

## 3. Database Schema (PostgreSQL + Prisma)

```prisma
model User {
  id            String    @id @default(cuid())
  email         String    @unique
  name          String?
  githubToken   String?   // encrypted
  googleToken   String?   // encrypted
  projects      Project[]
  createdAt     DateTime  @default(now())
}

model Project {
  id            String      @id @default(cuid())
  userId        String
  user          User        @relation(fields: [userId], references: [id])
  name          String
  description   String
  techStack     String[]    // ["Next.js", "PostgreSQL", "Prisma"]
  githubRepo    String?     // "owner/repo"
  calendarId    String?     // Google Calendar ID
  publicToken   String?     @unique // untuk read-only share link
  status        ProjectStatus @default(ACTIVE)
  milestones    Milestone[]
  healthChecks  HealthCheck[]
  startDate     DateTime
  targetDate    DateTime
  createdAt     DateTime    @default(now())
  updatedAt     DateTime    @updatedAt
}

model Milestone {
  id              String      @id @default(cuid())
  projectId       String
  project         Project     @relation(fields: [projectId], references: [id])
  title           String
  description     String?
  estimatedHours  Float
  actualHours     Float?
  difficulty      Difficulty  @default(MEDIUM)
  status          TaskStatus  @default(TODO)
  calendarEventId String?     // Google Calendar Event ID
  startDate       DateTime
  endDate         DateTime
  completedAt     DateTime?
  tasks           Task[]
  order           Int
  createdAt       DateTime    @default(now())
}

model Task {
  id            String      @id @default(cuid())
  milestoneId   String
  milestone     Milestone   @relation(fields: [milestoneId], references: [id])
  title         String
  commitSha     String?     // GitHub commit yang men-trigger completion
  status        TaskStatus  @default(TODO)
  completedAt   DateTime?
}

model HealthCheck {
  id            String    @id @default(cuid())
  projectId     String
  project       Project   @relation(fields: [projectId], references: [id])
  message       String    // AI-generated warning/insight
  severity      Severity  @default(INFO)
  predictedDelay Int?     // dalam hari
  createdAt     DateTime  @default(now())
}

enum ProjectStatus { ACTIVE PAUSED COMPLETED ARCHIVED }
enum TaskStatus    { TODO IN_PROGRESS DONE BLOCKED }
enum Difficulty    { EASY MEDIUM HARD VERY_HARD }
enum Severity      { INFO WARNING CRITICAL }
```

---

## 4. AI Integration — Gemini API

### 4.1 Smart Breakdown Flow

```
Input User:
  - Nama project: "E-commerce Platform"
  - Deskripsi: "Marketplace dengan fitur payment, auth, review produk"
  - Tech Stack: ["Next.js", "PostgreSQL", "Stripe", "NextAuth"]
  - Target selesai: 45 hari

                    ↓ POST /api/ai/breakdown

Gemini Prompt (System):
  Kamu adalah senior software architect. Pecah project berikut menjadi
  milestones dan tasks yang realistis. Output HANYA valid JSON.
  Pertimbangkan kompleksitas tech stack, dependensi antar fitur, dan
  buffer waktu 20% untuk debugging. Format: { milestones: [...] }

                    ↓ Response JSON

Output:
  [
    { title: "Project Setup & Auth", hours: 16, difficulty: "EASY",
      tasks: ["Init Next.js + Prisma", "Setup NextAuth", "DB Schema"] },
    { title: "Product Catalog", hours: 32, difficulty: "MEDIUM",
      tasks: ["Product CRUD API", "Image upload", "Search + Filter"] },
    { title: "Cart & Checkout", hours: 40, difficulty: "HARD",
      tasks: ["Cart state management", "Stripe integration", "Order flow"] },
    ...
  ]
```

### 4.2 Health Check AI (Background Job — setiap 24 jam)

```javascript
// Cron job: setiap malam pukul 00:00
async function runHealthCheck(projectId) {
  const project = await getProjectWithProgress(projectId);

  const velocityData = {
    tasksPerDay: calculateVelocity(project),
    currentProgress: project.progressPercent,
    daysRemaining: getDaysUntilDeadline(project),
    tasksRemaining: countRemainingTasks(project),
  };

  // Prompt ke Gemini
  const analysis = await gemini.generate(`
    Analisis progres project ini dan berikan health check:
    ${JSON.stringify(velocityData)}
    
    Jawab dalam JSON: {
      status: "ON_TRACK" | "AT_RISK" | "CRITICAL",
      predictedDelay: <hari, 0 jika on track>,
      message: "<pesan dalam Bahasa Indonesia, maks 100 karakter>",
      suggestion: "<saran actionable>"
    }
  `);

  await saveHealthCheck(projectId, analysis);
  if (analysis.status !== "ON_TRACK") {
    await sendNotification(project.user, analysis);
  }
}
```

---

## 5. GitHub Webhook Integration

### 5.1 Webhook Handler

```
POST /api/webhook/github
Headers: X-Hub-Signature-256 (HMAC verification)

Flow:
  GitHub Push Event
       ↓
  Verify HMAC signature
       ↓
  Parse commit messages
       ↓
  Pattern match: "close #task-id" / "[devpilot: milestone-id]"
       ↓
  Update Task status → DONE
       ↓
  Recalculate milestone progress %
       ↓
  Update Google Calendar event (mark as completed)
       ↓
  Trigger Health Check if milestone = 100%
```

### 5.2 Commit Convention (opsional, user bisa konfigurasi)

```bash
# Auto-complete task via commit message
git commit -m "feat: implement stripe checkout [dp:task_abc123]"

# Auto-complete milestone
git commit -m "feat: payment flow complete [dp:milestone_xyz789 done]"
```

---

## 6. Google Calendar Integration

```
Saat Milestone dibuat:
  POST /api/calendar/create-event
  {
    summary: "🎯 DevPilot: [Project Name] — [Milestone Title]",
    description: "Estimasi: Xh | Difficulty: HARD | Tasks: 5",
    start: { dateTime: milestone.startDate },
    end:   { dateTime: milestone.endDate },
    colorId: "difficulty-based color",  // merah = HARD, hijau = EASY
    reminders: { useDefault: false, overrides: [
      { method: "popup", minutes: 60 }
    ]}
  }

Saat Milestone selesai (via GitHub webhook / manual):
  PATCH /api/calendar/update-event/:eventId
  → Ubah warna ke hijau, tambah ✅ prefix di title
```

---

## 7. Frontend — Komponen Utama

### 7.1 AI Wizard (Onboarding)

```
Step 1: Input project details
  [Project Name] [Target Date]
  [Description — textarea]
  [Tech Stack — multi-select tag input]

Step 2: AI Processing (streaming response)
  🤖 "Menganalisis kompleksitas tech stack..."
  🤖 "Memecah fitur menjadi milestones..."
  🤖 "Mengestimasi waktu berdasarkan difficulty..."

Step 3: Review & Edit
  Tampilkan milestone cards yang bisa di-drag, edit, hapus
  [Confirm & Sync to Calendar] button
```

### 7.2 Timeline View (Gantt-inspired)

```
Week 1          Week 2          Week 3
┌─────────────┐
│ Setup & Auth│████████░░░░
└─────────────┘
               ┌─────────────────┐
               │ Product Catalog │████░░░░░░░░░░░░
               └─────────────────┘
                               ┌────────────────────┐
                               │ Cart & Checkout    │░░░░░░░░░░░░░░░░░░░░
                               └────────────────────┘

Progress bar di bawah setiap bar = actual vs estimated
Merah = behind schedule, Hijau = on track, Biru = completed
```

### 7.3 Progress Rings (Dashboard)

```
  Milestone Rings:          Project Ring:

  ┌──┐ Setup     100%       ╔════════════╗
  │██│ Product    65%       ║   ██████   ║  47%
  │░░│ Payment     0%       ║  ████████  ║  Overall
  └──┘ Testing     0%       ╚════════════╝
```

### 7.4 Public Share Page (Read-only)

```
URL: devpilot.app/share/[publicToken]

Tampilkan:
  - Project name & overall progress
  - Timeline Gantt (read-only)
  - Last updated: X jam yang lalu
  - Health status badge (ON TRACK / AT RISK)

Tidak tampilkan: detail task, komentar, estimasi jam
```

---

## 8. Tech Stack Final

| Layer           | Teknologi                  | Alasan                                    |
| --------------- | -------------------------- | ----------------------------------------- |
| Frontend        | Next.js 14 (App Router)    | RSC + SSR + API Routes dalam 1 repo       |
| Styling         | Tailwind CSS + Shadcn/UI   | Cepat, konsisten, dapat di-kustom         |
| Charting        | Recharts + Custom SVG      | Gantt chart custom, progress rings        |
| ORM             | Prisma                     | Type-safe, migrasi mudah                  |
| Database        | Neon PostgreSQL            | Serverless, gratis tier cukup untuk MVP   |
| Cache           | Upstash Redis              | Rate limiting + session caching           |
| Auth            | NextAuth.js v5             | OAuth Google + GitHub dalam 1 konfigurasi |
| AI              | Gemini 1.5 Flash           | Cepat + murah untuk structured output     |
| Calendar        | Google Calendar API v3     | Native Google ecosystem                   |
| VCS             | GitHub REST API + Webhooks | Event-driven progress update              |
| Deployment      | Vercel                     | Zero-config, edge functions, cron jobs    |
| Background Jobs | Vercel Cron + QStash       | Health check harian                       |

---

## 9. Folder Structure (Next.js)

```
devpilot/
├── app/
│   ├── (auth)/
│   │   └── login/page.tsx
│   ├── (dashboard)/
│   │   ├── layout.tsx
│   │   ├── page.tsx                    # Overview semua project
│   │   ├── projects/
│   │   │   ├── new/page.tsx            # AI Wizard
│   │   │   └── [id]/
│   │   │       ├── page.tsx            # Project dashboard
│   │   │       ├── timeline/page.tsx   # Gantt view
│   │   │       └── settings/page.tsx   # GitHub, Calendar config
│   │   └── share/[token]/page.tsx      # Public read-only
│   └── api/
│       ├── ai/
│       │   ├── breakdown/route.ts
│       │   └── health-check/route.ts
│       ├── projects/
│       │   └── [...]/route.ts
│       ├── webhook/
│       │   └── github/route.ts
│       └── calendar/
│           └── [...]/route.ts
├── components/
│   ├── ui/                             # Shadcn primitives
│   ├── ai-wizard/
│   ├── gantt-chart/
│   ├── progress-rings/
│   └── health-check-banner/
├── lib/
│   ├── gemini.ts
│   ├── github.ts
│   ├── google-calendar.ts
│   └── prisma.ts
├── prisma/
│   └── schema.prisma
└── types/
    └── index.ts
```

---

## 10. Development Phases (MVP → Full)

### Phase 1 — MVP (2 minggu)

- [ ] Auth (Google OAuth)
- [ ] Project CRUD
- [ ] AI Breakdown (Gemini)
- [ ] Manual task completion
- [ ] Basic progress visualization

### Phase 2 — Integrations (1 minggu)

- [ ] Google Calendar sync
- [ ] GitHub Webhook handler
- [ ] Progress auto-update dari commit

### Phase 3 — Intelligence (1 minggu)

- [ ] AI Health Check (cron job)
- [ ] Predictive delay warning
- [ ] Public share link

### Phase 4 — Polish

- [ ] Gantt chart interaktif (drag milestone)
- [ ] Commit convention VS Code extension (opsional)
- [ ] Export PDF progress report

---

## 11. Security Considerations

1. **OAuth Token Storage**: Enkripsi menggunakan AES-256 sebelum disimpan ke DB
2. **GitHub Webhook**: Verifikasi HMAC SHA-256 dari setiap request
3. **Public Share Token**: CUID2 (crypto-random), tidak ada info sensitif
4. **Rate Limiting**: Upstash Redis, max 10 req/menit untuk AI endpoint
5. **Row-Level Security**: Setiap query difilter by `userId` dari session

---

_DevPilot — Stop tracking manually. Let AI co-pilot your progress._
