import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getAdminSupabaseClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";

const GENERIC_SUCCESS_MESSAGE =
  "Se encontrarmos uma conta ou vitrine vinculada aos dados informados, enviaremos o link de recuperação para o e-mail cadastrado. Verifique sua caixa de entrada e a pasta de spam.";

/**
 * Remove caracteres reservados do PostgREST para evitar filter injection em `.or(...)`
 */
function sanitizePostgrestValue(input: string): string {
  return input.replace(/[,().%*"'\\]/g, "").trim();
}

export async function POST(request: NextRequest) {
  try {
    const { identifier } = await request.json();

    if (!identifier || typeof identifier !== "string" || !identifier.trim()) {
      return NextResponse.json(
        { success: false, message: "Informe seu e-mail, WhatsApp ou nome da sua loja." },
        { status: 400 }
      );
    }

    const cleanInput = identifier.trim();
    const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://feira-digital-xi.vercel.app").replace(/\/$/, "");
    const redirectTo = `${siteUrl}/redefinir-senha`;

    if (!isSupabaseConfigured()) {
      return NextResponse.json({
        success: true,
        type: "email_sent",
        message: GENERIC_SUCCESS_MESSAGE,
      });
    }

    const supabase = await createClient();

    // 1. Se for um e-mail direto
    if (cleanInput.includes("@")) {
      await supabase.auth.resetPasswordForEmail(cleanInput.toLowerCase(), {
        redirectTo,
      });

      // Resposta sempre neutra para prevenir enumeração de contas
      return NextResponse.json({
        success: true,
        type: "email_sent",
        message: GENERIC_SUCCESS_MESSAGE,
      });
    }

    // 2. Se for WhatsApp, Slug ou Nome da Loja (com sanitização contra PostgREST filter injection)
    const digitsOnly = cleanInput.replace(/\D/g, "");
    const safeText = sanitizePostgrestValue(cleanInput);
    const safeSlug = safeText.toLowerCase();

    let foundBusiness: {
      id: string;
      email?: string | null;
      user_id?: string | null;
    } | null = null;

    if (digitsOnly.length >= 8) {
      const { data: byPhone } = await supabase
        .from("businesses")
        .select("id, email, user_id")
        .or(`whatsapp.eq.${digitsOnly},whatsapp.eq.55${digitsOnly}`)
        .limit(1)
        .maybeSingle();

      if (byPhone) foundBusiness = byPhone;
    }

    if (!foundBusiness && safeText.length >= 2) {
      const { data: bySlug } = await supabase
        .from("businesses")
        .select("id, email, user_id")
        .eq("slug", safeSlug)
        .limit(1)
        .maybeSingle();

      if (bySlug) {
        foundBusiness = bySlug;
      } else {
        const { data: byName } = await supabase
          .from("businesses")
          .select("id, email, user_id")
          .ilike("name", `%${safeText}%`)
          .limit(1)
          .maybeSingle();

        if (byName) foundBusiness = byName;
      }
    }

    if (foundBusiness) {
      let storeEmail = foundBusiness.email || null;

      if (!storeEmail && foundBusiness.user_id) {
        try {
          const adminSupabase = getAdminSupabaseClient();
          const { data: userData } = await adminSupabase.auth.admin.getUserById(
            foundBusiness.user_id
          );
          if (userData?.user?.email) {
            storeEmail = userData.user.email;
            await adminSupabase
              .from("businesses")
              .update({ email: storeEmail })
              .eq("id", foundBusiness.id);
          }
        } catch {
          // Segue sem expor detalhes internos
        }
      }

      if (storeEmail) {
        await supabase.auth.resetPasswordForEmail(storeEmail, { redirectTo });
      }
    }

    // Sempre retorna 200 com mensagem neutra (não expõe e-mail mascarado, WhatsApp ou existência da conta)
    return NextResponse.json({
      success: true,
      type: "email_sent",
      message: GENERIC_SUCCESS_MESSAGE,
    });
  } catch (error: unknown) {
    console.error("[Auth Recover Error]", error);
    return NextResponse.json(
      { success: false, message: "Erro ao processar solicitação de recuperação." },
      { status: 500 }
    );
  }
}
