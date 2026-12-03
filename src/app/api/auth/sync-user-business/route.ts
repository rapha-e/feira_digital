import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getAdminSupabaseClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { Business } from "@/types";

export async function POST() {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ success: false, error: "Supabase não configurado" }, { status: 400 });
    }

    // Obtém identidade EXCLUSIVAMENTE da sessão autenticada no servidor (previne Account Takeover / IDOR)
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ success: false, error: "Não autenticado" }, { status: 401 });
    }

    const userId = user.id;
    const email = user.email?.trim().toLowerCase() || "";
    const admin = getAdminSupabaseClient();

    // 1. Busca primeiro pelo user_id autenticado
    let biz: Business | null = null;
    const { data: byUserId, error: errUserId } = await admin
      .from("businesses")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();

    if (!errUserId && byUserId) {
      biz = byUserId as Business;
    }

    // 2. Se não encontrou pelo user_id e o e-mail da conta está confirmado,
    // vincula apenas lojas sem dono (user_id IS NULL) criadas manualmente pelo admin
    if (!biz && email && user.email_confirmed_at) {
      const { data: byEmail, error: errEmail } = await admin
        .from("businesses")
        .select("*")
        .ilike("email", email)
        .is("user_id", null)
        .maybeSingle();

      if (!errEmail && byEmail) {
        const { error: linkErr } = await admin
          .from("businesses")
          .update({ user_id: userId })
          .eq("id", byEmail.id)
          .is("user_id", null);

        if (!linkErr) {
          biz = { ...(byEmail as Business), user_id: userId };
        }
      }
    }

    if (!biz) {
      return NextResponse.json({ success: false, business: null, products: [] });
    }

    // 3. Carrega os produtos da loja encontrada
    const { data: products } = await admin
      .from("products")
      .select("*")
      .eq("business_id", biz.id)
      .order("created_at", { ascending: false });

    return NextResponse.json({
      success: true,
      business: biz,
      products: products || [],
    });
  } catch (err: unknown) {
    console.error("[Sync User Business Error]", err);
    const message = err instanceof Error ? err.message : "Erro interno ao sincronizar negócio";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
