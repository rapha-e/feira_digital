import { NextRequest, NextResponse } from "next/server";
import {
  checkMercadoPagoPayment,
  activatePlanInSupabase,
  verifyMercadoPagoWebhookSignature,
} from "@/lib/mercadopago";

export async function POST(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const queryId = searchParams.get("data.id") || searchParams.get("id");
    const queryTopic = searchParams.get("type") || searchParams.get("topic");

    let paymentId = queryId;

    try {
      const body = await request.json();
      if (body?.data?.id) {
        paymentId = String(body.data.id);
      } else if (body?.id && (body?.type === "payment" || queryTopic === "payment")) {
        paymentId = String(body.id);
      }
    } catch {
      // Body vazio ou form-urlencoded
    }

    // Valida assinatura HMAC-SHA256 quando MERCADO_PAGO_WEBHOOK_SECRET estiver configurado
    const signatureCheck = verifyMercadoPagoWebhookSignature({
      xSignature: request.headers.get("x-signature"),
      xRequestId: request.headers.get("x-request-id"),
      dataId: paymentId,
    });

    if (!signatureCheck.valid) {
      console.warn("[MercadoPago Webhook] Assinatura inválida:", signatureCheck.reason);
      return NextResponse.json(
        { received: false, error: "Assinatura inválida" },
        { status: 401 }
      );
    }

    if (paymentId) {
      console.log(`[MercadoPago Webhook] Processando notificação para o pagamento ${paymentId}`);
      const check = await checkMercadoPagoPayment(paymentId);

      if (check.success && check.isApproved && check.metadata?.business_id) {
        await activatePlanInSupabase({
          businessId: check.metadata.business_id,
          planId: check.metadata.plan_id || "pro_monthly",
          amount: check.amount,
          paymentId,
        });
        console.log(`[MercadoPago Webhook] Plano verificado/ativado para loja ${check.metadata.business_id}`);
      }
    }

    return NextResponse.json({ received: true });
  } catch (err: unknown) {
    console.error("[MercadoPago Webhook Error]", err);
    const message = err instanceof Error ? err.message : "Erro ao processar webhook";
    return NextResponse.json({ received: true, error: message }, { status: 200 });
  }
}

// Suporte para requisições GET de verificação do Mercado Pago
export async function GET() {
  return NextResponse.json({ status: "Mercado Pago Webhook Feira Digital Ativo" });
}
