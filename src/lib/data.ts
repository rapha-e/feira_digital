import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { createPublicClient } from "@/lib/supabase/public";
import { getAdminSupabaseClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { Business, BusinessWithProducts, Category, Product, Sponsor } from "@/types";
import {
  INITIAL_BUSINESSES,
  INITIAL_CATEGORIES,
  INITIAL_SPONSORS,
  incrementMockClick,
  incrementMockView,
  incrementMockSponsorClick,
  incrementMockSponsorView,
  updateMockBusiness,
  deleteMockBusiness,
  addMockCategory,
  deleteMockCategory,
  updateMockCategory,
  updateMockProduct,
  deleteMockProduct,
} from "./mock-data";

function normalizeText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export async function getCategories(): Promise<Category[]> {
  try {
    if (!isSupabaseConfigured()) {
      return [...INITIAL_CATEGORIES];
    }

    const supabase = await createClient();
    const { data, error } = await supabase.from("categories").select("*").order("name");

    if (error || !data || data.length === 0) {
      return [...INITIAL_CATEGORIES];
    }

    return data as Category[];
  } catch {
    return [...INITIAL_CATEGORIES];
  }
}

export async function getBusinesses(filters?: {
  categorySlug?: string;
  neighborhood?: string;
  query?: string;
  onlyOpen?: boolean;
  strictNeighborhood?: boolean;
}): Promise<BusinessWithProducts[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }

  const supabase = createPublicClient();
  const categorySelect = filters?.categorySlug
    ? "category:categories!inner(*)"
    : "category:categories(*)";

  let queryBuilder = supabase
    .from("businesses")
    .select(
      `id, user_id, name, slug, bio, whatsapp, instagram, category_id, neighborhood, city, state, cep, latitude, longitude, avatar_url, is_open, free_delivery, store_pickup, accepts_pix, accepts_card, is_featured, featured_until, plan_tier, is_verified, product_limit, views_count, whatsapp_clicks_count, created_at, ${categorySelect}, products(id, business_id, title, description, price, image_url, is_available, created_at)`
    )
    .order("created_at", { ascending: false });

  if (filters?.onlyOpen) {
    queryBuilder = queryBuilder.eq("is_open", true);
  }

  if (filters?.categorySlug) {
    queryBuilder = queryBuilder.eq("category.slug", filters.categorySlug);
  }

  if (filters?.strictNeighborhood && filters?.neighborhood) {
    queryBuilder = queryBuilder.ilike("neighborhood", `%${filters.neighborhood}%`);
  }

  const { data, error } = await queryBuilder;

  if (error) {
    console.error("[getBusinesses Error]", error.message);
    throw new Error("Não foi possível carregar as vitrines no momento.");
  }

  let results = (data || []) as unknown as BusinessWithProducts[];

  // Busca abrangente: nome da loja, bio, bairro ou título/descrição de produto
  if (filters?.query && filters.query.trim()) {
    const qNorm = normalizeText(filters.query);
    results = results.filter(b => {
      if (normalizeText(b.name || "").includes(qNorm)) return true;
      if (normalizeText(b.bio || "").includes(qNorm)) return true;
      if (normalizeText(b.neighborhood || "").includes(qNorm)) return true;
      if (
        b.products?.some(
          p =>
            normalizeText(p.title || "").includes(qNorm) ||
            normalizeText(p.description || "").includes(qNorm)
        )
      ) {
        return true;
      }
      return false;
    });
  }

  return results;
}

export async function getSitemapBusinesses(): Promise<Array<{ slug: string; created_at: string }>> {
  if (!isSupabaseConfigured()) {
    return [];
  }
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("businesses")
    .select("slug, created_at")
    .order("created_at", { ascending: false });

  if (error || !data) return [];
  return data as Array<{ slug: string; created_at: string }>;
}

export const getBusinessBySlug = cache(
  async (slug: string): Promise<BusinessWithProducts | null> => {
    if (!isSupabaseConfigured()) {
      return null;
    }

    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("businesses")
      .select("*, category:categories(*), products(*)")
      .eq("slug", slug)
      .maybeSingle();

    if (error) {
      console.error("[getBusinessBySlug Error]", error.message);
      throw new Error("Erro ao carregar dados da vitrine.");
    }

    if (!data) {
      return null;
    }

    return data as BusinessWithProducts;
  }
);

export async function getSponsorById(id: string): Promise<Sponsor | null> {
  if (!isSupabaseConfigured()) {
    const list = getStoredSponsors();
    return list.find(s => s.id === id) || null;
  }
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("sponsors")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error || !data) return null;
  return data as Sponsor;
}

export async function recordStoreView(businessId: string): Promise<void> {
  try {
    if (!isSupabaseConfigured()) {
      incrementMockView(businessId);
      return;
    }
    const supabase = await createClient();
    await supabase.rpc("increment_views", { business_id: businessId });
  } catch {
    incrementMockView(businessId);
  }
}

export async function recordWhatsAppClick(businessId: string): Promise<void> {
  try {
    if (!isSupabaseConfigured()) {
      incrementMockClick(businessId);
      return;
    }
    const supabase = await createClient();
    await supabase.rpc("increment_clicks", { business_id: businessId });
  } catch {
    incrementMockClick(businessId);
  }
}

// ==========================================
// FUNÇÕES ADMINISTRATIVAS (PAINEL DO ADMIN)
// ==========================================

export async function getAllBusinessesAdmin(): Promise<BusinessWithProducts[]> {
  try {
    if (!isSupabaseConfigured()) {
      return [...INITIAL_BUSINESSES];
    }
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("businesses")
      .select("*, category:categories(*), products(*)")
      .order("created_at", { ascending: false });

    if (error || !data) {
      return [];
    }

    // Tenta enriquecer com emails de auth.users via service role do admin (paginado para >50 usuários)
    try {
      const adminClient = getAdminSupabaseClient();
      const emailMap = new Map<string, string>();
      let page = 1;
      const perPage = 200;

      while (true) {
        const { data: usersData, error: usersError } = await adminClient.auth.admin.listUsers({
          page,
          perPage,
        });
        if (usersError || !usersData?.users || usersData.users.length === 0) {
          break;
        }
        usersData.users.forEach(u => {
          if (u.id && u.email) {
            emailMap.set(u.id, u.email);
          }
        });
        if (usersData.users.length < perPage) break;
        page += 1;
      }

      if (emailMap.size > 0) {
        return (data as BusinessWithProducts[]).map(biz => ({
          ...biz,
          email: biz.email || emailMap.get(biz.user_id) || null,
        }));
      }
    } catch {
      // Caso não tenha permissão de admin.listUsers, prossegue com os dados nativos
    }

    return data as BusinessWithProducts[];
  } catch {
    return [];
  }
}

export type UpdateBusinessResult = {
  success: boolean;
  error?: string;
  warning?: string;
};

export async function updateBusinessAdmin(
  id: string,
  updates: Partial<Business>
): Promise<UpdateBusinessResult> {
  try {
    if (!isSupabaseConfigured()) {
      updateMockBusiness(id, updates);
      return { success: true };
    }
    const supabase = getAdminSupabaseClient();

    // 1. Tenta atualizar com todos os dados
    const { data, error } = await supabase
      .from("businesses")
      .update(updates)
      .eq("id", id)
      .select();

    if (!error && data && data.length > 0) {
      return { success: true };
    }

    // 2. Se falhar por coluna inexistente no schema do Supabase (PGRST204)
    if (error && error.code === "PGRST204") {
      console.warn("Supabase schema cache sem colunas novas. Aplicando fallback de campos principais...", error.message);
      const fallbackUpdates: Record<string, unknown> = { ...updates };
      delete fallbackUpdates.is_featured;
      delete fallbackUpdates.featured_until;
      delete fallbackUpdates.plan_tier;
      delete fallbackUpdates.is_verified;
      delete fallbackUpdates.cep;
      delete fallbackUpdates.latitude;
      delete fallbackUpdates.longitude;
      delete fallbackUpdates.street_address;
      delete fallbackUpdates.address_number;
      delete fallbackUpdates.state;
      delete fallbackUpdates.cnpj;
      delete fallbackUpdates.email;

      const fallbackRes = await supabase
        .from("businesses")
        .update(fallbackUpdates)
        .eq("id", id)
        .select();

      if (!fallbackRes.error && fallbackRes.data && fallbackRes.data.length > 0) {
        return {
          success: true,
          warning:
            "Nome da Loja, Slug e configurações foram atualizados com sucesso! (Aviso: para ativar o Destaque e Selos de forma persistente, execute o script SQL de migração no painel do Supabase).",
        };
      }
      return {
        success: false,
        error: fallbackRes.error?.message || error.message,
      };
    }

    // 3. Se não houver erro explícito mas nenhuma linha foi atualizada (bloqueio por RLS)
    if (!error && (!data || data.length === 0)) {
      return {
        success: false,
        error:
          "A atualização não foi gravada no Supabase (0 linhas afetadas). Execute o script de migração no SQL Editor do Supabase para autorizar atualizações do painel administrativo.",
      };
    }

    return {
      success: false,
      error: error?.message || "Erro desconhecido ao salvar no Supabase.",
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Erro ao conectar ao Supabase";
    console.error("[updateBusinessAdmin Error]", msg);
    if (!isSupabaseConfigured()) {
      updateMockBusiness(id, updates);
      return { success: true, warning: msg };
    }
    return { success: false, error: msg };
  }
}

export async function deleteBusinessAdmin(id: string): Promise<boolean> {
  try {
    if (!isSupabaseConfigured()) {
      deleteMockBusiness(id);
      return true;
    }
    const supabase = getAdminSupabaseClient();
    const { error } = await supabase.from("businesses").delete().eq("id", id);
    if (error) {
      console.error("[deleteBusinessAdmin Error]", error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[deleteBusinessAdmin Exception]", err);
    return false;
  }
}

export async function createCategoryAdmin(category: { name: string; slug: string; icon?: string }): Promise<Category | null> {
  try {
    if (!isSupabaseConfigured()) {
      const newCat: Category = {
        id: `cat-${Date.now()}`,
        name: category.name,
        slug: category.slug,
        icon: category.icon || "Sparkles",
      };
      addMockCategory(newCat);
      return newCat;
    }
    const supabase = getAdminSupabaseClient();
    const { data, error } = await supabase
      .from("categories")
      .insert(category)
      .select()
      .single();

    if (error || !data) {
      console.error("[createCategoryAdmin Error]", error?.message);
      return null;
    }
    return data as Category;
  } catch (err) {
    console.error("[createCategoryAdmin Exception]", err);
    return null;
  }
}

export async function updateCategoryAdmin(id: string, updates: Partial<Category>): Promise<boolean> {
  try {
    if (!isSupabaseConfigured()) {
      updateMockCategory(id, updates);
      return true;
    }
    const supabase = getAdminSupabaseClient();
    const { error } = await supabase.from("categories").update(updates).eq("id", id);
    if (error) {
      console.error("[updateCategoryAdmin Error]", error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[updateCategoryAdmin Exception]", err);
    return false;
  }
}

export async function deleteCategoryAdmin(id: string): Promise<boolean> {
  try {
    if (!isSupabaseConfigured()) {
      deleteMockCategory(id);
      return true;
    }
    const supabase = getAdminSupabaseClient();
    const { error } = await supabase.from("categories").delete().eq("id", id);
    if (error) {
      console.error("[deleteCategoryAdmin Error]", error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[deleteCategoryAdmin Exception]", err);
    return false;
  }
}

export async function updateProductAdmin(id: string, updates: Partial<Product>): Promise<boolean> {
  try {
    if (!isSupabaseConfigured()) {
      updateMockProduct(id, updates);
      return true;
    }
    const supabase = getAdminSupabaseClient();
    const { error } = await supabase.from("products").update(updates).eq("id", id);
    if (error) {
      console.error("[updateProductAdmin Error]", error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[updateProductAdmin Exception]", err);
    return false;
  }
}

export async function deleteProductAdmin(id: string): Promise<boolean> {
  try {
    if (!isSupabaseConfigured()) {
      deleteMockProduct(id);
      return true;
    }
    const supabase = getAdminSupabaseClient();
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) {
      console.error("[deleteProductAdmin Error]", error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[deleteProductAdmin Exception]", err);
    return false;
  }
}

// ==========================================
// FUNÇÕES DE PUBLICIDADE & SPONSORS (B2B)
// ==========================================

import fs from "fs";
import path from "path";

function getStoredSponsors(): Sponsor[] {
  try {
    // 1. Tenta ler de /tmp se existir (Vercel e Serverless)
    const tmpPath = path.join("/tmp", "sponsors.json");
    if (fs.existsSync(tmpPath)) {
      const content = fs.readFileSync(tmpPath, "utf-8");
      const parsed = JSON.parse(content);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed as Sponsor[];
    }

    // 2. Tenta ler do diretório da aplicação
    const localPath = path.join(process.cwd(), "src", "data", "sponsors.json");
    if (fs.existsSync(localPath)) {
      const content = fs.readFileSync(localPath, "utf-8");
      const parsed = JSON.parse(content);
      if (Array.isArray(parsed)) return parsed as Sponsor[];
    }
  } catch (err) {
    console.error("[getStoredSponsors] Erro ao ler arquivo de sponsors:", err);
  }
  return [...INITIAL_SPONSORS];
}

function persistStoredSponsors(list: Sponsor[]): void {
  // Sincroniza o array estático em memória
  INITIAL_SPONSORS.length = 0;
  INITIAL_SPONSORS.push(...list);

  // Grava no arquivo local do projeto (para persistir entre builds e dev)
  try {
    const localPath = path.join(process.cwd(), "src", "data", "sponsors.json");
    const dir = path.dirname(localPath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(localPath, JSON.stringify(list, null, 2), "utf-8");
  } catch {
    // Ignora se o filesystem for read-only (ex: Vercel)
  }

  // Grava em /tmp (sempre gravável na Vercel e sistemas Linux)
  try {
    const tmpPath = path.join("/tmp", "sponsors.json");
    fs.writeFileSync(tmpPath, JSON.stringify(list, null, 2), "utf-8");
  } catch {
    // Silencioso
  }
}

export async function getActiveSponsors(placement: "home" | "painel" | "all" = "home"): Promise<Sponsor[]> {
  try {
    if (!isSupabaseConfigured()) {
      const list = getStoredSponsors();
      return list.filter(s => s.is_active && (s.placement === placement || s.placement === "all"));
    }

    const supabase = getAdminSupabaseClient();
    let query = supabase
      .from("sponsors")
      .select("*")
      .eq("is_active", true);

    if (placement !== "all") {
      query = query.or(`placement.eq.${placement},placement.eq.all`);
    }

    const { data, error } = await query.order("created_at", { ascending: false });

    // Se o Supabase respondeu sem erro (tabela existe e foi consultada com sucesso)
    if (!error && data) {
      return data as Sponsor[];
    }

    // Se a tabela ainda não existir no Supabase, usa o fallback persistente
    const list = getStoredSponsors();
    return list.filter(s => s.is_active && (s.placement === placement || s.placement === "all"));
  } catch {
    const list = getStoredSponsors();
    return list.filter(s => s.is_active && (s.placement === placement || s.placement === "all"));
  }
}

export async function getAllSponsorsAdmin(): Promise<Sponsor[]> {
  try {
    if (!isSupabaseConfigured()) {
      return getStoredSponsors();
    }
    const supabase = getAdminSupabaseClient();
    const { data, error } = await supabase.from("sponsors").select("*").order("created_at", { ascending: false });
    if (!error && data) {
      return data as Sponsor[];
    }
    return getStoredSponsors();
  } catch {
    return getStoredSponsors();
  }
}

export async function recordSponsorView(sponsorId: string): Promise<void> {
  const list = getStoredSponsors();
  const spon = list.find(s => s.id === sponsorId);
  if (spon) {
    spon.views_count = (spon.views_count || 0) + 1;
    persistStoredSponsors(list);
  }

  try {
    if (!isSupabaseConfigured()) return;
    const supabase = getAdminSupabaseClient();
    const { data } = await supabase.from("sponsors").select("views_count").eq("id", sponsorId).maybeSingle();
    if (data) {
      await supabase.from("sponsors").update({ views_count: (data.views_count || 0) + 1 }).eq("id", sponsorId);
    }
  } catch {
    // Silencioso
  }
}

export async function recordSponsorClick(sponsorId: string): Promise<void> {
  const list = getStoredSponsors();
  const spon = list.find(s => s.id === sponsorId);
  if (spon) {
    spon.clicks_count = (spon.clicks_count || 0) + 1;
    persistStoredSponsors(list);
  }

  try {
    if (!isSupabaseConfigured()) return;
    const supabase = getAdminSupabaseClient();
    const { data } = await supabase.from("sponsors").select("clicks_count").eq("id", sponsorId).maybeSingle();
    if (data) {
      await supabase.from("sponsors").update({ clicks_count: (data.clicks_count || 0) + 1 }).eq("id", sponsorId);
    }
  } catch {
    // Silencioso
  }
}

export async function toggleSponsorActive(sponsorId: string, isActive: boolean): Promise<boolean> {
  if (!isSupabaseConfigured()) {
    const list = getStoredSponsors();
    const spon = list.find(s => s.id === sponsorId);
    if (spon) {
      spon.is_active = isActive;
      persistStoredSponsors(list);
      return true;
    }
    return false;
  }

  try {
    const supabase = getAdminSupabaseClient();
    const { error } = await supabase.from("sponsors").update({ is_active: isActive }).eq("id", sponsorId);
    if (error) {
      console.error("[toggleSponsorActive Error]", error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[toggleSponsorActive Exception]", err);
    return false;
  }
}

export async function createSponsorAdmin(sponsorData: Partial<Sponsor>): Promise<boolean> {
  const generatedId = sponsorData.id || `spon-${Date.now()}`;

  if (!isSupabaseConfigured()) {
    const newLocalSponsor: Sponsor = {
      id: generatedId,
      name: sponsorData.name || "Novo Parceiro",
      title: sponsorData.title || "Oferta Especial",
      subtitle: sponsorData.subtitle || "",
      image_url: sponsorData.image_url || null,
      target_url: sponsorData.target_url || "https://wa.me/5561999999999",
      placement: sponsorData.placement || "home",
      cta_text: sponsorData.cta_text || "Saiba Mais",
      badge_text: sponsorData.badge_text || "Parceiro Oficial",
      is_active: sponsorData.is_active ?? true,
      views_count: 0,
      clicks_count: 0,
      created_at: new Date().toISOString(),
    };
    const list = getStoredSponsors();
    list.unshift(newLocalSponsor);
    persistStoredSponsors(list);
    return true;
  }

  try {
    const supabase = getAdminSupabaseClient();
    const { error } = await supabase.from("sponsors").insert([{ ...sponsorData, id: generatedId }]);
    if (error) {
      console.error("[createSponsorAdmin Error]", error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[createSponsorAdmin Exception]", err);
    return false;
  }
}

export async function updateSponsorAdmin(sponsorId: string, updates: Partial<Sponsor>): Promise<boolean> {
  if (!isSupabaseConfigured()) {
    const list = getStoredSponsors();
    const sponIndex = list.findIndex(s => s.id === sponsorId);
    if (sponIndex !== -1) {
      list[sponIndex] = { ...list[sponIndex], ...updates };
      persistStoredSponsors(list);
      return true;
    }
    return false;
  }

  try {
    const supabase = getAdminSupabaseClient();
    const { error } = await supabase.from("sponsors").update(updates).eq("id", sponsorId);
    if (error) {
      console.error("[updateSponsorAdmin Error]", error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[updateSponsorAdmin Exception]", err);
    return false;
  }
}

export async function deleteSponsorAdmin(sponsorId: string): Promise<boolean> {
  if (!isSupabaseConfigured()) {
    const list = getStoredSponsors();
    const filtered = list.filter(s => s.id !== sponsorId);
    persistStoredSponsors(filtered);
    return true;
  }

  try {
    const supabase = getAdminSupabaseClient();
    const { error } = await supabase.from("sponsors").delete().eq("id", sponsorId);
    if (error) {
      console.error("[deleteSponsorAdmin Error]", error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[deleteSponsorAdmin Exception]", err);
    return false;
  }
}



