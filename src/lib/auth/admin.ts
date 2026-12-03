import crypto from "crypto";
import { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

/**
 * Verifica se um usuário autenticado do Supabase possui papel de administrador.
 * Critérios aceitos (exclusivamente server-side):
 * 1. `user.app_metadata?.role === "admin"` (definido via Service Role / SQL no Supabase Auth)
 * 2. E-mail listado na variável de ambiente server-side `ADMIN_EMAILS` (separada por vírgula)
 */
export function isAdminUser(user: User | null | undefined): boolean {
  if (!user) return false;

  if (user.app_metadata?.role === "admin") {
    return true;
  }

  const allowedEmailsRaw = process.env.ADMIN_EMAILS || "";
  if (allowedEmailsRaw && user.email) {
    const allowedEmails = allowedEmailsRaw
      .split(",")
      .map(e => e.trim().toLowerCase())
      .filter(Boolean);
    if (allowedEmails.includes(user.email.trim().toLowerCase())) {
      return true;
    }
  }

  return false;
}

/**
 * Retorna o usuário administrador autenticado na requisição atual ou `null`.
 */
export async function getAuthenticatedAdmin(): Promise<User | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user || !isAdminUser(user)) {
      return null;
    }

    return user;
  } catch {
    return null;
  }
}

/**
 * Exige sessão administrativa válida no servidor (Server Actions e API Routes).
 */
export async function requireAdmin(): Promise<User> {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    throw new Error("Acesso não autorizado: requer privilégios de administrador.");
  }
  return admin;
}

/**
 * Valida se a requisição vem de um Cron Job autorizado (`Authorization: Bearer <CRON_SECRET>`)
 * ou de um administrador autenticado no Supabase Auth.
 */
export async function isAuthorizedCronOrAdmin(request: Request): Promise<boolean> {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");

  if (cronSecret && authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    const expectedBuf = Buffer.from(cronSecret);
    const receivedBuf = Buffer.from(token);
    if (expectedBuf.length === receivedBuf.length && crypto.timingSafeEqual(expectedBuf, receivedBuf)) {
      return true;
    }
  }

  const admin = await getAuthenticatedAdmin();
  return Boolean(admin);
}
