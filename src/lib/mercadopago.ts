/**
 * Integração Oficial Mercado Pago - Pagamentos Pix em Tempo Real
 */

import crypto from "crypto";
import { getAdminSupabaseClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { PLAN_LIMITS } from "@/lib/subscription";

const MP_API_URL = "https://api.mercadopago.com/v1/payments";

export interface ServerPlanConfig {
  id: string;
  title: string;
  price: number;
  days: number;
  planTier: "free" | "pro" | "diamond" | null;
  productLimit: number | null;
  isVerified: boolean | null;
}

const SERVER_PLAN_CATALOG: Record<string, ServerPlanConfig> = {
  boost_3_days: {
    id: "boost_3_days",
    title: PLAN_LIMITS.turbo_3_days.title,
    price: PLAN_LIMITS.turbo_3_days.price,
    days: PLAN_LIMITS.turbo_3_days.days,
    planTier: null,
    productLimit: null,
    isVerified: null,
  },
  turbo_3_days: {
    id: "boost_3_days",
    title: PLAN_LIMITS.turbo_3_days.title,
    price: PLAN_LIMITS.turbo_3_days.price,
    days: PLAN_LIMITS.turbo_3_days.days,
    planTier: null,
    productLimit: null,
    isVerified: null,
  },
  boost_7_days: {
    id: "boost_7_days",
    title: PLAN_LIMITS.semana_7_days.title,
    price: PLAN_LIMITS.semana_7_days.price,
    days: PLAN_LIMITS.semana_7_days.days,
    planTier: null,
    productLimit: null,
    isVerified: null,
  },
  semana_7_days: {
    id: "boost_7_days",
    title: PLAN_LIMITS.semana_7_days.title,
    price: PLAN_LIMITS.semana_7_days.price,
    days: PLAN_LIMITS.semana_7_days.days,
    planTier: null,
    productLimit: null,
    isVerified: null,
  },
  pro_monthly: {
    id: "pro_monthly",
    title: PLAN_LIMITS.pro.title,
    price: PLAN_LIMITS.pro.price,
    days: PLAN_LIMITS.pro.days,
    planTier: "pro",
    productLimit: PLAN_LIMITS.pro.productLimit,
    isVerified: true,
  },
  pro: {
    id: "pro_monthly",
    title: PLAN_LIMITS.pro.title,
    price: PLAN_LIMITS.pro.price,
    days: PLAN_LIMITS.pro.days,
    planTier: "pro",
    productLimit: PLAN_LIMITS.pro.productLimit,
    isVerified: true,
  },
  diamond_monthly: {
    id: "diamond_monthly",
    title: PLAN_LIMITS.diamond.title,
    price: PLAN_LIMITS.diamond.price,
    days: PLAN_LIMITS.diamond.days,
    planTier: "diamond",
    productLimit: PLAN_LIMITS.diamond.productLimit,
    isVerified: true,
  },
  diamond: {
    id: "diamond_monthly",
    title: PLAN_LIMITS.diamond.title,
    price: PLAN_LIMITS.diamond.price,
    days: PLAN_LIMITS.diamond.days,
    planTier: "diamond",
    productLimit: PLAN_LIMITS.diamond.productLimit,
    isVerified: true,
  },
};

export function resolveServerPlan(planId: string): ServerPlanConfig | null {
  return SERVER_PLAN_CATALOG[planId] || null;
}

/**
 * Valida assinatura HMAC-SHA256 do Webhook do Mercado Pago (`x-signature` + `x-request-id`).
 * Se `MERCADO_PAGO_WEBHOOK_SECRET` estiver configurado, exige assinatura válida.
 */
export function verifyMercadoPagoWebhookSignature({
  xSignature,
  xRequestId,
  dataId,
}: {
  xSignature: string | null;
  xRequestId: string | null;
  dataId: string | null;
}): { valid: boolean; reason?: string } {
  const secret = process.env.MERCADO_PAGO_WEBHOOK_SECRET;
  if (!secret) {
    // Sem segredo configurado no ambiente, permite prosseguir mas a rota ainda valida o pagamento direto na API do MP
    return { valid: true };
  }

  if (!xSignature || !xRequestId || !dataId) {
    return { valid: false, reason: "Cabeçalhos de assinatura ausentes." };
  }

  const parts = Object.fromEntries(
    xSignature.split(",").map(part => {
      const [k, v] = part.split("=");
      return [k?.trim(), v?.trim()];
    })
  );

  const ts = parts.ts;
  const v1 = parts.v1;
  if (!ts || !v1) {
    return { valid: false, reason: "Formato de x-signature inválido." };
  }

  const manifest = `id:${dataId.toLowerCase()};request-id:${xRequestId};ts:${ts};`;
  const expected = crypto.createHmac("sha256", secret).update(manifest).digest("hex");

  const expectedBuf = Buffer.from(expected, "hex");
  const receivedBuf = Buffer.from(v1, "hex");

  if (expectedBuf.length !== receivedBuf.length) {
    return { valid: false, reason: "Assinatura divergente." };
  }

  const isMatch = crypto.timingSafeEqual(expectedBuf, receivedBuf);
  return isMatch ? { valid: true } : { valid: false, reason: "Assinatura HMAC inválida." };
}

export interface CreatePixParams {
  amount: number;
  description: string;
  payerEmail: string;
  payerName: string;
  businessId: string;
  planId: string;
  planDays: number;
}

export interface PixPaymentResponse {
  success: boolean;
  paymentId?: string;
  status?: string;
  statusDetail?: string;
  qrCode?: string;
  qrCodeBase64?: string;
  ticketUrl?: string;
  error?: string;
}

export async function createMercadoPagoPix({
  amount,
  description,
  payerEmail,
  payerName,
  businessId,
  planId,
  planDays,
}: CreatePixParams): Promise<PixPaymentResponse> {
  const token = process.env.MERCADO_PAGO_ACCESS_TOKEN;

  if (!token) {
    return {
      success: false,
      error: "MERCADO_PAGO_ACCESS_TOKEN não configurado no servidor.",
    };
  }

  try {
    const cleanEmail = payerEmail && payerEmail.includes("@") ? payerEmail : "contato@feiradigital.com.br";
    const cleanName = payerName.trim() || "Empreendedor Feira Digital";
    const nameParts = cleanName.split(" ");
    const firstName = nameParts[0] || "Empreendedor";
    const lastName = nameParts.slice(1).join(" ") || "MEI";
    const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://feira-digital-xi.vercel.app").replace(/\/$/, "");

    const body = {
      transaction_amount: Number(amount.toFixed(2)),
      description: description.slice(0, 50),
      payment_method_id: "pix",
      payer: {
        email: cleanEmail,
        first_name: firstName,
        last_name: lastName,
      },
      metadata: {
        business_id: businessId,
        plan_id: planId,
        plan_days: planDays,
      },
      notification_url: `${siteUrl}/api/payments/webhook`,
    };

    const res = await fetch(MP_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "X-Idempotency-Key": `pix-${businessId}-${planId}-${Date.now()}`,
      },
      body: JSON.stringify(body),
    });

    const data = await res.json();

    if (!res.ok || !data.id) {
      console.error("[MercadoPago Pix Error]", data);
      return {
        success: false,
        error: data.message || "Erro ao gerar cobrança Pix no Mercado Pago.",
      };
    }

    const transactionData = data.point_of_interaction?.transaction_data;

    return {
      success: true,
      paymentId: String(data.id),
      status: data.status,
      statusDetail: data.status_detail,
      qrCode: transactionData?.qr_code || "",
      qrCodeBase64: transactionData?.qr_code_base64 || "",
      ticketUrl: transactionData?.ticket_url || "",
    };
  } catch (err: unknown) {
    console.error("[MercadoPago Exception]", err);
    const message = err instanceof Error ? err.message : "Falha na comunicação com o Mercado Pago.";
    return {
      success: false,
      error: message,
    };
  }
}

export async function checkMercadoPagoPayment(paymentId: string) {
  const token = process.env.MERCADO_PAGO_ACCESS_TOKEN;
  if (!token) return { success: false, error: "Token não configurado." };

  try {
    const res = await fetch(`${MP_API_URL}/${encodeURIComponent(paymentId)}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      cache: "no-store",
    });

    if (!res.ok) {
      return { success: false, error: "Pagamento não localizado." };
    }

    const data = await res.json();
    const isApproved = data.status === "approved";

    return {
      success: true,
      status: data.status as string,
      statusDetail: data.status_detail as string,
      isApproved,
      amount: Number(data.transaction_amount || 0),
      metadata: (data.metadata || {}) as {
        business_id?: string;
        plan_id?: string;
        plan_days?: number;
      },
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erro ao consultar status.";
    return { success: false, error: message };
  }
}

/**
 * Ativação idempotente do Plano no Supabase após confirmação de pagamento
 */
export async function activatePlanInSupabase({
  businessId,
  planId,
  amount,
  paymentId,
}: {
  businessId: string;
  planId: string;
  planDays?: number;
  amount?: number;
  paymentId?: string;
}) {
  if (!businessId) return false;

  const plan = resolveServerPlan(planId);
  if (!plan) {
    console.error("[Activate Plan Error] Plano desconhecido:", planId);
    return false;
  }

  // Confere valor mínimo pago (previne ativação por cobrança divergente)
  if (amount !== undefined && amount + 0.01 < plan.price) {
    console.error(`[Activate Plan Error] Valor pago (${amount}) menor que o valor do plano ${plan.id} (${plan.price})`);
    return false;
  }

  if (!isSupabaseConfigured()) {
    return true;
  }

  try {
    const supabase = getAdminSupabaseClient();
    const paymentKey = paymentId ? `mercadopago_pix:${paymentId}` : null;

    // 1. Idempotência: evita re-estender featured_until e duplicar registro para o mesmo paymentId
    if (paymentKey) {
      const { data: existingPromo } = await supabase
        .from("promotions")
        .select("id")
        .eq("payment_method", paymentKey)
        .maybeSingle();

      if (existingPromo) {
        return true;
      }
    }

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + plan.days);

    // 2. Monta atualização respeitando o catálogo do servidor
    const updatePayload: Record<string, unknown> = {
      is_featured: true,
      featured_until: expiresAt.toISOString(),
    };
    if (plan.planTier !== null) updatePayload.plan_tier = plan.planTier;
    if (plan.productLimit !== null) updatePayload.product_limit = plan.productLimit;
    if (plan.isVerified !== null) updatePayload.is_verified = plan.isVerified;

    const { error: bizErr } = await supabase
      .from("businesses")
      .update(updatePayload)
      .eq("id", businessId);

    if (bizErr) {
      console.error("[Activate Plan Error]", bizErr);
      return false;
    }

    // 3. Registra histórico na tabela promotions
    const { error: promoErr } = await supabase.from("promotions").insert({
      business_id: businessId,
      type: plan.id,
      amount: amount ?? plan.price,
      status: "active",
      expires_at: expiresAt.toISOString(),
      payment_method: paymentKey || "mercadopago_pix",
    });

    if (promoErr) {
      console.error("[Activate Plan Promo Insert Error]", promoErr);
    }

    return true;
  } catch (err) {
    console.error("[Activate Plan Exception]", err);
    return false;
  }
}
