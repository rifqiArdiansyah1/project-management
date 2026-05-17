import { handlers } from "@/auth";

export const { GET, POST } = handlers;

// Pastikan route ini berjalan di Node.js runtime (bukan Edge)
// karena auth.ts menggunakan PrismaAdapter yang butuh Node.js
export const runtime = "nodejs";
