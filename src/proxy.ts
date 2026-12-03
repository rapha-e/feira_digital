import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function proxy(request: NextRequest) {
  return await updateSession(request);
}

/**
 * Executa verificação de sessão Supabase apenas nas rotas que realmente
 * dependem de autenticação/robots, eliminando latência extra nas páginas
 * públicas (`/` e `/[slug]`) e nas rotas de webhook.
 */
export const config = {
  matcher: [
    "/painel/:path*",
    "/admin/:path*",
    "/login/:path*",
    "/redefinir-senha/:path*",
  ],
};
