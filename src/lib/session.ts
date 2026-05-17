import { auth } from "@/auth";
import { redirect } from "next/navigation";

/**
 * Ambil sesi dari server side (RSC / Server Actions / API Routes)
 * Mengembalikan session atau null jika tidak login
 */
export async function getSession() {
  const session = await auth();
  return session;
}

/**
 * Pastikan user sudah login sebelum akses resource.
 * Otomatis redirect ke /login jika belum terautentikasi.
 * Gunakan di Server Components dan Server Actions.
 */
export async function requireAuth() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  return session;
}

/**
 * Ambil userId dari sesi aktif.
 * Lempar error jika sesi tidak ada.
 */
export async function getCurrentUserId(): Promise<string> {
  const session = await requireAuth();

  if (!session.user?.id) {
    throw new Error("User ID tidak ditemukan dalam sesi");
  }

  return session.user.id;
}
