import { NextRequest, NextResponse } from "next/server";
import { processExpiredSubscriptions, getBusinessSubscriptionInfo, SubscriptionInfo } from "@/lib/subscription";
import { getAdminSupabaseClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { isAuthorizedCronOrAdmin } from "@/lib/auth/admin";

interface EnhancedBusiness {
  id: string;
  name: string;
  slug: string;
  email: string | null;
  whatsapp: string;
  neighborhood: string;
  city: string;
  plan_tier: string | null;
  is_featured: boolean | null;
  featured_until: string | null;
  is_verified: boolean | null;
  product_limit: number | null;
  subscription: SubscriptionInfo;
}

export async function GET(request: NextRequest) {
  try {
    const authorized = await isAuthorizedCronOrAdmin(request);
    if (!authorized) {
      return NextResponse.json({ success: false, error: "Não autorizado" }, { status: 401 });
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json({ success: true, message: "Modo mock", stats: {} });
    }

    // 1. Processa automaticamente downgrades para lojas que excederam os 5 dias de confiança
    const downgradeResult = await processExpiredSubscriptions();

    // 2. Consulta lojas ativas para auditoria do Admin
    const admin = getAdminSupabaseClient();
    const { data: businesses, error } = await admin
      .from("businesses")
      .select("id, name, slug, email, whatsapp, neighborhood, city, plan_tier, is_featured, featured_until, is_verified, product_limit")
      .order("created_at", { ascending: false });

    if (error || !businesses) {
      return NextResponse.json({ success: false, error: error?.message }, { status: 500 });
    }

    const expiringSoon: EnhancedBusiness[] = [];
    const inGracePeriod: EnhancedBusiness[] = [];
    const activePaid: EnhancedBusiness[] = [];
    const freeTier: EnhancedBusiness[] = [];

    businesses.forEach(biz => {
      const sub = getBusinessSubscriptionInfo(biz);
      const enhancedBiz: EnhancedBusiness = {
        ...biz,
        subscription: sub,
      };

      if (sub.status === "expiring_soon") {
        expiringSoon.push(enhancedBiz);
      } else if (sub.status === "grace_period") {
        inGracePeriod.push(enhancedBiz);
      } else if (sub.status === "active") {
        activePaid.push(enhancedBiz);
      } else {
        freeTier.push(enhancedBiz);
      }
    });

    return NextResponse.json({
      success: true,
      downgradedCount: downgradeResult.downgradedCount,
      summary: {
        total: businesses.length,
        activePaid: activePaid.length,
        expiringSoon: expiringSoon.length,
        inGracePeriod: inGracePeriod.length,
        freeTier: freeTier.length,
      },
      expiringSoon,
      inGracePeriod,
      activePaid,
    });
  } catch (err: unknown) {
    console.error("[Subscription Check Error]", err);
    const message = err instanceof Error ? err.message : "Erro ao verificar assinaturas";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
