import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  createMercadoPagoPix,
  checkMercadoPagoPayment,
  activatePlanInSupabase,
  resolveServerPlan,
} from "@/lib/mercadopago";

export async function POST(request: NextRequest) {
  try {
    // 1. Exige sessão autenticada no servidor
    const supabase = await createClient();
    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json(
        { success: false, error: "Autenticação obrigatória para gerar cobrança Pix." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { businessId, planId, payerName } = body;

    if (!businessId || !planId) {
      return NextResponse.json(
        { success: false, error: "businessId e planId são obrigatórios." },
        { status: 400 }
      );
    }

    // 2. Resolve preço e duração EXCLUSIVAMENTE pelo catálogo do servidor
    const serverPlan = resolveServerPlan(String(planId));
    if (!serverPlan) {
      return NextResponse.json(
        { success: false, error: "Plano selecionado é inválido." },
        { status: 400 }
      );
    }

    // 3. Verifica ownership da loja
    const { data: biz, error: bizErr } = await supabase
      .from("businesses")
      .select("id, user_id, name, email")
      .eq("id", businessId)
      .maybeSingle();

    if (bizErr || !biz || biz.user_id !== user.id) {
      return NextResponse.json(
        { success: false, error: "Você não tem permissão para impulsionar esta loja." },
        { status: 403 }
      );
    }

    const pixData = await createMercadoPagoPix({
      amount: serverPlan.price,
      description: serverPlan.title,
      payerEmail: user.email || biz.email || "contato@feiradigital.com.br",
      payerName: String(payerName || biz.name || "Empreendedor"),
      businessId: biz.id,
      planId: serverPlan.id,
      planDays: serverPlan.days,
    });

    return NextResponse.json(pixData, { status: pixData.success ? 200 : 502 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erro ao processar cobrança Pix.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    // 1. Exige sessão autenticada no servidor
    const supabase = await createClient();
    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json(
        { success: false, error: "Autenticação obrigatória." },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const paymentId = searchParams.get("paymentId");

    if (!paymentId) {
      return NextResponse.json(
        { success: false, error: "paymentId é obrigatório." },
        { status: 400 }
      );
    }

    const check = await checkMercadoPagoPayment(paymentId);
    if (!check.success) {
      return NextResponse.json(check, { status: 404 });
    }

    // 2. Valida que o pagamento pertence a uma loja do usuário logado
    const businessId = check.metadata?.business_id;
    if (businessId) {
      const { data: biz } = await supabase
        .from("businesses")
        .select("id, user_id")
        .eq("id", businessId)
        .maybeSingle();

      if (!biz || biz.user_id !== user.id) {
        return NextResponse.json(
          { success: false, error: "Acesso negado a este pagamento." },
          { status: 403 }
        );
      }

      // 3. Se estiver aprovado, garante ativação idempotente no servidor
      if (check.isApproved) {
        await activatePlanInSupabase({
          businessId,
          planId: check.metadata?.plan_id || "pro_monthly",
          amount: check.amount,
          paymentId,
        });
      }
    }

    return NextResponse.json({
      success: true,
      status: check.status,
      statusDetail: check.statusDetail,
      isApproved: check.isApproved,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erro ao verificar status do pagamento.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
