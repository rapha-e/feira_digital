"use client";

import React, { useState, useEffect, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  adminCheckSession,
  adminLoadData,
  adminUpdateBusiness,
  adminDeleteBusiness,
  adminCreateCategory,
  adminUpdateCategory,
  adminDeleteCategory,
  adminUpdateProduct,
  adminDeleteProduct,
} from "@/app/actions";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { Business, BusinessWithProducts, Category, Product } from "@/types";
import { formatDisplayPhone } from "@/lib/whatsapp";
import { AdminSponsorsTab } from "@/components/AdminSponsorsTab";
import { AdminSubscriptionsTab } from "@/components/AdminSubscriptionsTab";
import { AdminPlansTab } from "@/components/AdminPlansTab";
import { getBusinessSubscriptionInfo } from "@/lib/subscription";
import {
  ShieldCheck,
  Lock,
  LogOut,
  Store,
  Package,
  Eye,
  MessageCircle,
  TrendingUp,
  Search,
  Plus,
  Trash2,
  Edit2,
  X,
  ExternalLink,
  Phone,
  Sparkles,
  Share2,
  Copy,
  Check,
  AlertCircle,
  CheckCircle2,
  Sliders,
  FolderTree,
  Server,
  ArrowRight,
  RefreshCw,
  Mail,
} from "lucide-react";

export default function AdminPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authenticating, setAuthenticating] = useState(false);
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  const [activeTab, setActiveTab] = useState<
    "overview" | "plans" | "businesses" | "products" | "categories" | "invites" | "metrics" | "sponsors" | "system" | "subscriptions"
  >("overview");

  const [loading, setLoading] = useState(false);
  const [businesses, setBusinesses] = useState<BusinessWithProducts[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [notification, setNotification] = useState<{
    type: "success" | "error" | "warning";
    text: string;
  } | null>(null);

  // Filtros
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");

  // Formulário de Nova Categoria
  const [newCatName, setNewCatName] = useState("");
  const [newCatSlug, setNewCatSlug] = useState("");

  // Gerador de Convite
  const [inviteBizName, setInviteBizName] = useState("");
  const [generatedInviteLink, setGeneratedInviteLink] = useState("");
  const [copiedInvite, setCopiedInvite] = useState(false);

  // Estados para Edição de Empreendimento / Negócio
  const [editingBiz, setEditingBiz] = useState<BusinessWithProducts | null>(null);
  const [editBizName, setEditBizName] = useState("");
  const [editBizSlug, setEditBizSlug] = useState("");
  const [editBizWhatsapp, setEditBizWhatsapp] = useState("");
  const [editBizEmail, setEditBizEmail] = useState("");
  const [editBizCategoryId, setEditBizCategoryId] = useState("");
  const [editBizNeighborhood, setEditBizNeighborhood] = useState("");
  const [editBizCity, setEditBizCity] = useState("Brasília");
  const [editBizCep, setEditBizCep] = useState("");
  const [editBizLatitude, setEditBizLatitude] = useState<number | null>(null);
  const [editBizLongitude, setEditBizLongitude] = useState<number | null>(null);
  const [editBizBio, setEditBizBio] = useState("");
  const [editBizLimit, setEditBizLimit] = useState(5);
  const [editBizIsFeatured, setEditBizIsFeatured] = useState(false);
  const [editBizIsVerified, setEditBizIsVerified] = useState(false);
  const [editBizPlanTier, setEditBizPlanTier] = useState("free");
  const [editBizIsOpen, setEditBizIsOpen] = useState(true);
  const [editBizFreeDelivery, setEditBizFreeDelivery] = useState(false);
  const [editBizStorePickup, setEditBizStorePickup] = useState(true);
  const [editBizAcceptsPix, setEditBizAcceptsPix] = useState(true);
  const [editBizAcceptsCard, setEditBizAcceptsCard] = useState(false);
  const [savingBiz, setSavingBiz] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);

  // Estados para Edição de Categoria
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [editCatName, setEditCatName] = useState("");
  const [editCatSlug, setEditCatSlug] = useState("");
  const [savingCategory, setSavingCategory] = useState(false);

  // Estados para Edição de Produto
  const [editingProduct, setEditingProduct] = useState<(Product & { businessName?: string }) | null>(null);
  const [editProdTitle, setEditProdTitle] = useState("");
  const [editProdPrice, setEditProdPrice] = useState("");
  const [editProdDesc, setEditProdDesc] = useState("");
  const [savingProduct, setSavingProduct] = useState(false);

  const [isPending, startTransition] = useTransition();

  const loadAllData = async () => {
    setLoading(true);
    try {
      const data = await adminLoadData();
      setBusinesses(data.businesses);
      setCategories(data.categories);
    } catch {
      setNotification({ type: "error", text: "Erro ao carregar dados do sistema." });
    } finally {
      setLoading(false);
    }
  };

  // Verifica sessão administrativa real no servidor via Supabase Auth
  useEffect(() => {
    let active = true;
    async function verifySession() {
      try {
        const res = await adminCheckSession();
        if (!active) return;
        if (res.isAdmin) {
          setIsAuthenticated(true);
          await loadAllData();
        }
      } catch {
        // Sem sessão administrativa válida
      } finally {
        if (active) setCheckingAuth(false);
      }
    }
    verifySession();
    return () => {
      active = false;
    };
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");

    if (!isSupabaseConfigured()) {
      setLoginError("Supabase não configurado no ambiente.");
      return;
    }

    setAuthenticating(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: adminEmail.trim(),
        password: adminPassword,
      });

      if (error) {
        setLoginError("Credenciais inválidas. Verifique seu e-mail e senha de administrador.");
        return;
      }

      const session = await adminCheckSession();
      if (!session.isAdmin) {
        await supabase.auth.signOut();
        setLoginError(
          "Esta conta não possui permissão de administrador. Configure o papel 'admin' no Supabase Auth ou a variável ADMIN_EMAILS."
        );
        return;
      }

      setIsAuthenticated(true);
      await loadAllData();
    } catch {
      setLoginError("Falha ao autenticar. Tente novamente.");
    } finally {
      setAuthenticating(false);
    }
  };

  const handleLogout = async () => {
    if (isSupabaseConfigured()) {
      const supabase = createClient();
      await supabase.auth.signOut();
    }
    setIsAuthenticated(false);
  };

  // Alterar Status Operacional de um MEI pelo Admin
  const handleToggleBusinessStatus = async (biz: BusinessWithProducts) => {
    const newStatus = !biz.is_open;
    const res = await adminUpdateBusiness(biz.id, { is_open: newStatus });
    if (res.success) {
      setBusinesses(prev =>
        prev.map(b => (b.id === biz.id ? { ...b, is_open: newStatus } : b))
      );
      setNotification({
        type: res.warning ? "warning" : "success",
        text: res.warning || `Loja "${biz.name}" agora está ${newStatus ? "ABERTA" : "FECHADA"}.`,
      });
    } else {
      setNotification({
        type: "error",
        text: res.error || "Erro ao alterar status operacional.",
      });
    }
  };

  // Ajustar Teto de Produtos de um MEI (sincronizando Plano e Destaques)
  const handleChangeProductLimit = async (biz: BusinessWithProducts, newLimit: number) => {
    const isDiamond = newLimit >= 30;
    const isPro = newLimit >= 15;
    const planTier = isDiamond ? "diamond" : isPro ? "pro" : "free";
    const updates: Partial<Business> = {
      product_limit: newLimit,
      plan_tier: planTier,
      ...(isPro || isDiamond ? { is_featured: true, is_verified: true } : {}),
    };
    const res = await adminUpdateBusiness(biz.id, updates);
    if (res.success) {
      setBusinesses(prev =>
        prev.map(b => (b.id === biz.id ? { ...b, ...updates } : b))
      );
      setNotification({
        type: res.warning ? "warning" : "success",
        text: res.warning || `Teto de "${biz.name}" alterado para ${newLimit} itens (${isDiamond ? "Plano Diamante" : isPro ? "Plano Pro" : "Plano Grátis"}).`,
      });
    } else {
      setNotification({
        type: "error",
        text: res.error || "Erro ao alterar teto de produtos.",
      });
    }
  };

  // Excluir Empreendimento
  const handleDeleteBusiness = async (bizId: string, bizName: string) => {
    if (!confirm(`Tem certeza que deseja excluir o negócio "${bizName}" da plataforma?`)) {
      return;
    }

    const ok = await adminDeleteBusiness(bizId);
    if (ok) {
      setBusinesses(prev => prev.filter(b => b.id !== bizId));
      setNotification({
        type: "success",
        text: `Negócio "${bizName}" removido com sucesso.`,
      });
    }
  };

  // --- GESTÃO DE EDIÇÃO DE NEGÓCIO PELO ADMIN ---
  const openEditBusiness = (biz: BusinessWithProducts) => {
    setEditingBiz(biz);
    setEditBizName(biz.name);
    setEditBizSlug(biz.slug);
    setEditBizWhatsapp(biz.whatsapp);
    setEditBizEmail(biz.email || "");
    setEditBizCategoryId(biz.category_id || "");
    setEditBizNeighborhood(biz.neighborhood);
    setEditBizCity(biz.city);
    setEditBizCep(biz.cep || "");
    setEditBizLatitude(biz.latitude !== undefined ? biz.latitude : null);
    setEditBizLongitude(biz.longitude !== undefined ? biz.longitude : null);
    setEditBizBio(biz.bio || "");
    setEditBizLimit(biz.product_limit || 5);
    setEditBizIsOpen(biz.is_open !== false);
    setEditBizFreeDelivery(biz.free_delivery || false);
    setEditBizStorePickup(biz.store_pickup ?? true);
    setEditBizAcceptsPix(biz.accepts_pix ?? true);
    setEditBizAcceptsCard(biz.accepts_card || false);
    setEditBizIsFeatured(Boolean(biz.is_featured));
    setEditBizIsVerified(Boolean(biz.is_verified));
    setEditBizPlanTier(biz.plan_tier || "free");
  };

  // Mudança de Plano sincronizando Teto, Destaque no Topo e Selo Verificado
  const handlePlanTierChange = (tier: string) => {
    setEditBizPlanTier(tier);
    if (tier === "diamond") {
      setEditBizLimit(30);
      setEditBizIsFeatured(true);
      setEditBizIsVerified(true);
    } else if (tier === "pro") {
      setEditBizLimit(15);
      setEditBizIsFeatured(true);
      setEditBizIsVerified(true);
    } else {
      setEditBizLimit(5);
      setEditBizIsFeatured(false);
      setEditBizIsVerified(false);
    }
  };

  // Mudança de Teto de Produtos sincronizando Plano correspondente
  const handleProductLimitChange = (newLimit: number) => {
    setEditBizLimit(newLimit);
    if (newLimit >= 30) {
      setEditBizPlanTier("diamond");
      setEditBizIsFeatured(true);
      setEditBizIsVerified(true);
    } else if (newLimit >= 15) {
      setEditBizPlanTier("pro");
      setEditBizIsFeatured(true);
      setEditBizIsVerified(true);
    } else {
      setEditBizPlanTier("free");
    }
  };

  const handleSaveBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBiz) return;
    setSavingBiz(true);

    try {
      // A partir do plano Pro (pro ou diamond), todas as lojas recebem Destaque no topo e Selo verificado
      const isProOrDiamond = editBizPlanTier === "pro" || editBizPlanTier === "diamond";
      const finalIsFeatured = isProOrDiamond ? true : editBizIsFeatured;
      const finalIsVerified = isProOrDiamond ? true : editBizIsVerified;

      const updates = {
        name: editBizName.trim(),
        slug: editBizSlug.trim().toLowerCase(),
        whatsapp: editBizWhatsapp.replace(/\D/g, ""),
        email: editBizEmail.trim() || null,
        category_id: editBizCategoryId || null,
        neighborhood: editBizNeighborhood.trim(),
        city: editBizCity.trim(),
        cep: editBizCep.trim() || null,
        latitude: editBizLatitude !== null ? Number(editBizLatitude) : null,
        longitude: editBizLongitude !== null ? Number(editBizLongitude) : null,
        bio: editBizBio.trim() || null,
        product_limit: Number(editBizLimit),
        is_open: editBizIsOpen,
        free_delivery: editBizFreeDelivery,
        store_pickup: editBizStorePickup,
        accepts_pix: editBizAcceptsPix,
        accepts_card: editBizAcceptsCard,
        is_featured: finalIsFeatured,
        is_verified: finalIsVerified,
        plan_tier: editBizPlanTier,
      };

      const res = await adminUpdateBusiness(editingBiz.id, updates);
      if (res.success) {
        const matchingCategory = categories.find(c => c.id === editBizCategoryId);
        setBusinesses(prev =>
          prev.map(b =>
            b.id === editingBiz.id
              ? {
                  ...b,
                  ...updates,
                  category: matchingCategory || b.category,
                }
              : b
          )
        );
        setNotification({
          type: res.warning ? "warning" : "success",
          text: res.warning || `Dados do negócio "${editBizName}" atualizados com sucesso!`,
        });
        setEditingBiz(null);
      } else {
        setNotification({
          type: "error",
          text: res.error || "Erro ao atualizar os dados do negócio.",
        });
      }
    } catch {
      setNotification({
        type: "error",
        text: "Ocorreu um erro ao salvar as alterações do negócio.",
      });
    } finally {
      setSavingBiz(false);
    }
  };

  const handleSendResetEmail = async () => {
    if (!editBizEmail) {
      setNotification({ type: "warning", text: "Informe um e-mail válido para a loja antes de enviar." });
      return;
    }
    setSendingReset(true);
    try {
      const res = await fetch("/api/auth/recover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: editBizEmail.trim() }),
      });
      const data = await res.json();
      if (data.success) {
        setNotification({
          type: "success",
          text: `Link de redefinição de acesso disparado com sucesso para ${editBizEmail}!`,
        });
      } else {
        setNotification({
          type: "error",
          text: data.message || "Erro ao solicitar recuperação de senha.",
        });
      }
    } catch {
      setNotification({ type: "error", text: "Falha na comunicação ao enviar e-mail de redefinição." });
    } finally {
      setSendingReset(false);
    }
  };

  // --- GESTÃO DE EDIÇÃO DE CATEGORIA ---
  const openEditCategory = (cat: Category) => {
    setEditingCategory(cat);
    setEditCatName(cat.name);
    setEditCatSlug(cat.slug);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory) return;
    if (!editCatName.trim()) return;

    setSavingCategory(true);
    try {
      const slug =
        editCatSlug.trim() ||
        editCatName
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)+/g, "");

      const ok = await adminUpdateCategory(editingCategory.id, {
        name: editCatName.trim(),
        slug,
      });

      if (ok) {
        const updatedCat: Category = {
          ...editingCategory,
          name: editCatName.trim(),
          slug,
        };
        setCategories(prev =>
          prev.map(c => (c.id === editingCategory.id ? updatedCat : c))
        );
        setBusinesses(prev =>
          prev.map(b =>
            b.category_id === editingCategory.id
              ? { ...b, category: updatedCat }
              : b
          )
        );
        setNotification({
          type: "success",
          text: `Categoria "${updatedCat.name}" atualizada com sucesso!`,
        });
        setEditingCategory(null);
      } else {
        setNotification({
          type: "error",
          text: "Não foi possível atualizar a categoria.",
        });
      }
    } catch {
      setNotification({
        type: "error",
        text: "Erro inesperado ao salvar categoria.",
      });
    } finally {
      setSavingCategory(false);
    }
  };

  // --- GESTÃO DE PRODUTO PELO ADMIN (MODERAÇÃO & EDIÇÃO) ---
  const openEditProduct = (prod: Product & { businessName?: string }) => {
    setEditingProduct(prod);
    setEditProdTitle(prod.title);
    setEditProdPrice(prod.price.toString());
    setEditProdDesc(prod.description || "");
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;

    const priceNum = parseFloat(editProdPrice.replace(",", "."));
    if (isNaN(priceNum) || priceNum < 0) {
      setNotification({ type: "error", text: "Informe um preço válido para o produto." });
      return;
    }

    setSavingProduct(true);
    try {
      const ok = await adminUpdateProduct(editingProduct.id, {
        title: editProdTitle.trim(),
        price: priceNum,
        description: editProdDesc.trim() || null,
      });

      if (ok) {
        setBusinesses(prev =>
          prev.map(b => ({
            ...b,
            products: (b.products || []).map(p =>
              p.id === editingProduct.id
                ? {
                    ...p,
                    title: editProdTitle.trim(),
                    price: priceNum,
                    description: editProdDesc.trim() || null,
                  }
                : p
            ),
          }))
        );
        setNotification({
          type: "success",
          text: `Produto "${editProdTitle.trim()}" atualizado com sucesso!`,
        });
        setEditingProduct(null);
      } else {
        setNotification({
          type: "error",
          text: "Falha ao salvar modificações no produto.",
        });
      }
    } catch {
      setNotification({
        type: "error",
        text: "Erro ao atualizar produto.",
      });
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (prodId: string, prodTitle: string) => {
    if (!confirm(`Tem certeza que deseja remover o produto "${prodTitle}"?`)) return;

    const ok = await adminDeleteProduct(prodId);
    if (ok) {
      setBusinesses(prev =>
        prev.map(b => ({
          ...b,
          products: (b.products || []).filter(p => p.id !== prodId),
        }))
      );
      setNotification({
        type: "success",
        text: `Produto "${prodTitle}" removido do catálogo.`,
      });
    } else {
      setNotification({
        type: "error",
        text: "Erro ao remover produto.",
      });
    }
  };

  // Criar Categoria
  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;

    const slug =
      newCatSlug.trim() ||
      newCatName
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)+/g, "");

    const newCat = await adminCreateCategory(newCatName.trim(), slug);
    if (newCat) {
      setCategories(prev => [...prev, newCat]);
      setNewCatName("");
      setNewCatSlug("");
      setNotification({ type: "success", text: "Nova categoria adicionada!" });
    }
  };

  // Excluir Categoria
  const handleDeleteCategory = async (catId: string, catName: string) => {
    if (!confirm(`Remover categoria "${catName}"?`)) return;
    const ok = await adminDeleteCategory(catId);
    if (ok) {
      setCategories(prev => prev.filter(c => c.id !== catId));
      setNotification({ type: "success", text: "Categoria removida." });
    }
  };

  // Gerar Convite Mágico
  const handleGenerateInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteBizName.trim()) return;

    const slug = inviteBizName
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)+/g, "");

    const origin = typeof window !== "undefined" ? window.location.origin : "https://feiradigital.local";
    const link = `${origin}/convite/${slug}`;
    setGeneratedInviteLink(link);
  };

  const copyInviteToClipboard = () => {
    if (!generatedInviteLink) return;
    navigator.clipboard.writeText(generatedInviteLink);
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 2000);
  };

  // Métricas Consolidadas
  const totalBusinesses = businesses.length;
  const totalOpen = businesses.filter(b => b.is_open !== false).length;
  const totalProducts = businesses.reduce((acc, b) => acc + (b.products?.length || 0), 0);
  const totalViews = businesses.reduce((acc, b) => acc + (b.views_count || 0), 0);
  const totalClicks = businesses.reduce((acc, b) => acc + (b.whatsapp_clicks_count || 0), 0);
  const avgConversion = totalViews > 0 ? ((totalClicks / totalViews) * 100).toFixed(1) : "0";

  // Filtro de Negócios
  const filteredBusinesses = businesses.filter(b => {
    const matchesQuery =
      searchQuery === "" ||
      b.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.neighborhood.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCat =
      categoryFilter === "" || b.category_id === categoryFilter || b.category?.slug === categoryFilter;
    return matchesQuery && matchesCat;
  });

  // Todos os Produtos Planificados
  const allProducts = businesses.flatMap(b =>
    (b.products || []).map(p => ({ ...p, businessName: b.name, businessSlug: b.slug }))
  );

  // --- TELA DE LOGIN DE ADMINISTRADOR ---
  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-stone-900 flex flex-col justify-center items-center px-4 py-8 text-stone-100">
        <div className="flex items-center gap-3 text-stone-300 text-sm font-medium">
          <RefreshCw className="w-5 h-5 animate-spin text-emerald-500" />
          <span>Verificando sessão administrativa...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-stone-900 flex flex-col justify-center items-center px-4 py-8 text-stone-100">
        <div className="w-full max-w-md bg-stone-950 border border-stone-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-emerald-600 text-white flex items-center justify-center mx-auto shadow-lg shadow-emerald-600/20">
              <ShieldCheck className="w-8 h-8" />
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
              Painel de Administração
            </h1>
            <p className="text-xs text-stone-400">
              Acesso restrito para gestão global da Feira Digital
            </p>
          </div>

          {loginError && (
            <div className="p-3 rounded-xl bg-red-950/60 border border-red-800/60 text-red-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="admin-email" className="block text-xs font-semibold text-stone-300 mb-1.5">
                E-mail do Administrador
              </label>
              <input
                id="admin-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={adminEmail}
                onChange={e => setAdminEmail(e.target.value)}
                placeholder="admin@exemplo.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-800 bg-stone-900 text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-xs font-semibold text-stone-300 mb-1.5">
                Senha de Acesso
              </label>
              <input
                id="admin-password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                value={adminPassword}
                onChange={e => setAdminPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-800 bg-stone-900 text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all"
              />
            </div>

            <button
              type="submit"
              disabled={authenticating}
              className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-bold text-sm shadow-md shadow-emerald-600/20 transition-all active:scale-[0.98] cursor-pointer"
            >
              {authenticating ? "Autenticando..." : "Autenticar como Administrador"}
            </button>
          </form>

          <div className="text-center pt-2 border-t border-stone-800">
            <Link
              href="/"
              className="text-xs text-stone-500 hover:text-stone-300 transition-colors"
            >
              ← Voltar para a Vitrine Pública
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // --- ÁREA RESTRITA DO ADMINISTRADOR ---
  return (
    <div className="min-h-screen bg-stone-100 flex flex-col pb-16 text-stone-900">
      {/* Top Navbar do Admin */}
      <header className="sticky top-0 z-40 bg-stone-900 text-white border-b border-stone-800 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-600/30">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <span className="font-extrabold text-base tracking-tight block leading-tight">
                Feira<span className="text-emerald-400">Admin</span>
              </span>
              <span className="text-[10px] text-stone-400 font-mono">
                Painel Central de Controle
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={loadAllData}
              disabled={loading}
              className="inline-flex items-center gap-1.5 py-1.5 px-3 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-semibold transition-colors cursor-pointer"
              title="Recarregar dados"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Atualizar</span>
            </button>

            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 py-1.5 px-3 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-semibold transition-colors"
            >
              <span>Ver Vitrine</span>
              <ExternalLink className="w-3.5 h-3.5 text-stone-400" />
            </Link>

            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 py-1.5 px-3 rounded-xl bg-red-950/80 hover:bg-red-900 border border-red-800/80 text-red-200 hover:text-white text-xs font-bold transition-all cursor-pointer shadow-xs active:scale-95"
              title="Encerrar sessão de administrador"
            >
              <LogOut className="w-3.5 h-3.5 text-red-400" />
              <span>Sair</span>
            </button>
          </div>
        </div>

        {/* Menu de Abas de Navegação */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-1 overflow-x-auto no-scrollbar border-t border-stone-800/80 pt-1 pb-1">
          <button
            onClick={() => setActiveTab("overview")}
            className={`py-2 px-3.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "overview"
                ? "bg-emerald-600 text-white shadow-xs"
                : "text-stone-300 hover:bg-stone-800 hover:text-white"
            }`}
          >
            📊 Visão Geral
          </button>

          <button
            onClick={() => setActiveTab("plans")}
            className={`py-2 px-3.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "plans"
                ? "bg-emerald-600 text-white shadow-xs"
                : "text-stone-300 hover:bg-stone-800 hover:text-white"
            }`}
          >
            💎 Planos &amp; Selos
          </button>

          <button
            onClick={() => setActiveTab("businesses")}
            className={`py-2 px-3.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "businesses"
                ? "bg-emerald-600 text-white shadow-xs"
                : "text-stone-300 hover:bg-stone-800 hover:text-white"
            }`}
          >
            🏪 Empreendedores ({businesses.length})
          </button>

          <button
            onClick={() => setActiveTab("products")}
            className={`py-2 px-3.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "products"
                ? "bg-emerald-600 text-white shadow-xs"
                : "text-stone-300 hover:bg-stone-800 hover:text-white"
            }`}
          >
            📦 Catálogo ({allProducts.length})
          </button>

          <button
            onClick={() => setActiveTab("categories")}
            className={`py-2 px-3.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "categories"
                ? "bg-emerald-600 text-white shadow-xs"
                : "text-stone-300 hover:bg-stone-800 hover:text-white"
            }`}
          >
            🏷️ Categorias ({categories.length})
          </button>

          <button
            onClick={() => setActiveTab("invites")}
            className={`py-2 px-3.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "invites"
                ? "bg-emerald-600 text-white shadow-xs"
                : "text-stone-300 hover:bg-stone-800 hover:text-white"
            }`}
          >
            🪄 Convites Mágicos
          </button>

          <button
            onClick={() => setActiveTab("metrics")}
            className={`py-2 px-3.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "metrics"
                ? "bg-emerald-600 text-white shadow-xs"
                : "text-stone-300 hover:bg-stone-800 hover:text-white"
            }`}
          >
            📈 Métricas & Tráfego
          </button>

          <button
            onClick={() => setActiveTab("sponsors")}
            className={`py-2 px-3.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "sponsors"
                ? "bg-amber-500 text-stone-950 font-black shadow-xs"
                : "text-amber-300 hover:bg-stone-800 hover:text-white"
            }`}
          >
            📢 Anunciantes & B2B
          </button>

          <button
            onClick={() => setActiveTab("subscriptions")}
            className={`py-2 px-3.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === "subscriptions"
                ? "bg-amber-500 text-stone-950 font-black shadow-xs"
                : "text-amber-400 hover:bg-stone-800 hover:text-white"
            }`}
          >
            <span>🤝 Assinaturas & Confiança</span>
            {businesses.filter(b => {
              const info = getBusinessSubscriptionInfo(b);
              return info.status === "grace_period" || info.status === "expiring_soon";
            }).length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-red-600 text-white font-extrabold animate-pulse">
                {businesses.filter(b => {
                  const info = getBusinessSubscriptionInfo(b);
                  return info.status === "grace_period" || info.status === "expiring_soon";
                }).length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab("system")}
            className={`py-2 px-3.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "system"
                ? "bg-emerald-600 text-white shadow-xs"
                : "text-stone-300 hover:bg-stone-800 hover:text-white"
            }`}
          >
            ⚙️ Diagnóstico
          </button>
        </div>
      </header>

      {/* Conteúdo Principal */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Notificações */}
        {notification && (
          <div
            className={`p-3.5 rounded-2xl text-xs sm:text-sm flex items-start justify-between gap-3 shadow-xs ${
              notification.type === "success"
                ? "bg-emerald-50 text-emerald-900 border border-emerald-200"
                : notification.type === "warning"
                ? "bg-amber-50 text-amber-950 border border-amber-300"
                : "bg-red-50 text-red-900 border border-red-200"
            }`}
          >
            <div className="flex items-center gap-2">
              {notification.type === "success" ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              ) : notification.type === "warning" ? (
                <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
              ) : (
                <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
              )}
              <span className="font-medium">{notification.text}</span>
            </div>
            <button
              onClick={() => setNotification(null)}
              className="text-stone-400 hover:text-stone-700 cursor-pointer text-sm font-bold ml-2"
            >
              ✕
            </button>
          </div>
        )}

        {/* ================= ABA 1: VISÃO GERAL & KPIS ================= */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
              <div className="bg-white rounded-2xl p-4 border border-stone-200 shadow-xs">
                <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider block">
                  Total de Lojas
                </span>
                <span className="text-2xl font-black text-stone-900 mt-1 block">
                  {totalBusinesses}
                </span>
                <span className="text-[10px] text-emerald-600 font-semibold mt-1 block">
                  {totalOpen} abertas agora
                </span>
              </div>

              <div className="bg-white rounded-2xl p-4 border border-stone-200 shadow-xs">
                <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider block">
                  Total Produtos
                </span>
                <span className="text-2xl font-black text-stone-900 mt-1 block">
                  {totalProducts}
                </span>
                <span className="text-[10px] text-stone-500 mt-1 block">
                  Em todas as lojas
                </span>
              </div>

              <div className="bg-white rounded-2xl p-4 border border-stone-200 shadow-xs">
                <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider block">
                  Visualizações
                </span>
                <span className="text-2xl font-black text-stone-900 mt-1 block">
                  {totalViews}
                </span>
                <span className="text-[10px] text-blue-600 font-semibold mt-1 block">
                  Páginas de vitrine
                </span>
              </div>

              <div className="bg-white rounded-2xl p-4 border border-stone-200 shadow-xs">
                <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider block">
                  Cliques WhatsApp
                </span>
                <span className="text-2xl font-black text-emerald-600 mt-1 block">
                  {totalClicks}
                </span>
                <span className="text-[10px] text-stone-500 mt-1 block">
                  Leads gerados
                </span>
              </div>

              <div className="bg-white rounded-2xl p-4 border border-stone-200 shadow-xs">
                <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider block">
                  Taxa Conversão
                </span>
                <span className="text-2xl font-black text-emerald-700 mt-1 block">
                  {avgConversion}%
                </span>
                <span className="text-[10px] text-stone-500 mt-1 block">
                  Cliques / Visitas
                </span>
              </div>

              <div className="bg-white rounded-2xl p-4 border border-stone-200 shadow-xs">
                <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider block">
                  Categorias
                </span>
                <span className="text-2xl font-black text-stone-900 mt-1 block">
                  {categories.length}
                </span>
                <span className="text-[10px] text-stone-500 mt-1 block">
                  Segmentos ativos
                </span>
              </div>
            </div>

            {/* Ações Rápidas do Administrador */}
            <div className="bg-white rounded-3xl p-6 border border-stone-200 shadow-xs space-y-4">
              <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
                <Sliders className="w-5 h-5 text-emerald-600" />
                <span>Atalhos de Operação do Administrador</span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  onClick={() => setActiveTab("businesses")}
                  className="p-4 rounded-2xl bg-stone-50 hover:bg-stone-100 border border-stone-200 text-left transition-colors cursor-pointer"
                >
                  <Store className="w-5 h-5 text-emerald-600 mb-2" />
                  <span className="font-bold text-sm text-stone-900 block">
                    Gerenciar Lojistas & Tetos
                  </span>
                  <span className="text-xs text-stone-500">
                    Ajustar limites de catálogo e moderar vitrines cadastradas.
                  </span>
                </button>

                <button
                  onClick={() => setActiveTab("invites")}
                  className="p-4 rounded-2xl bg-stone-50 hover:bg-stone-100 border border-stone-200 text-left transition-colors cursor-pointer"
                >
                  <Sparkles className="w-5 h-5 text-amber-500 mb-2" />
                  <span className="font-bold text-sm text-stone-900 block">
                    Criar Convites Mágicos
                  </span>
                  <span className="text-xs text-stone-500">
                    Gerar link de onboarding e convidar novo lojista via WhatsApp.
                  </span>
                </button>

                <button
                  onClick={() => setActiveTab("categories")}
                  className="p-4 rounded-2xl bg-stone-50 hover:bg-stone-100 border border-stone-200 text-left transition-colors cursor-pointer"
                >
                  <FolderTree className="w-5 h-5 text-blue-600 mb-2" />
                  <span className="font-bold text-sm text-stone-900 block">
                    Adicionar Novas Categorias
                  </span>
                  <span className="text-xs text-stone-500">
                    Expandir os ramos de negócio suportados na plataforma.
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ================= ABA 2: GESTÃO DE EMPREENDEDORES (MEIS) ================= */}
        {activeTab === "businesses" && (
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-stone-200 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-4">
              <div>
                <h2 className="text-lg font-bold text-stone-900">
                  Empreendedores Cadastrados ({filteredBusinesses.length})
                </h2>
                <p className="text-xs text-stone-500">
                  Controle status operacional, ajuste de limite de produtos e ações de moderação.
                </p>
              </div>

              {/* Barra de Filtro */}
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="Buscar por nome ou bairro..."
                    className="pl-9 pr-3 py-2 rounded-xl border border-stone-200 text-xs w-48 sm:w-64 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>

                <select
                  value={categoryFilter}
                  onChange={e => setCategoryFilter(e.target.value)}
                  className="py-2 px-3 rounded-xl border border-stone-200 text-xs bg-white focus:outline-none"
                >
                  <option value="">Todas as categorias</option>
                  {categories.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Tabela de Lojistas */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-stone-200 text-stone-500 font-semibold uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-3">Loja / Empreendedor</th>
                    <th className="py-3 px-3">Localização & Categoria</th>
                    <th className="py-3 px-3">WhatsApp</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3">Teto de Produtos</th>
                    <th className="py-3 px-3">Visualizações / Leads</th>
                    <th className="py-3 px-3 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {filteredBusinesses.map(biz => {
                    const isOpen = biz.is_open !== false;
                    const limit = biz.product_limit || 5;

                    return (
                      <tr key={biz.id} className="hover:bg-stone-50/60 transition-colors">
                        {/* Loja */}
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2.5">
                            <div className="relative w-9 h-9 rounded-xl bg-stone-100 border border-stone-200 overflow-hidden shrink-0">
                              {biz.avatar_url ? (
                                <Image
                                  src={biz.avatar_url}
                                  alt={biz.name}
                                  fill
                                  className="object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-stone-400">
                                  <Store className="w-4 h-4" />
                                </div>
                              )}
                            </div>
                            <div>
                              <div className="flex items-center gap-1 flex-wrap">
                                <span className="font-bold text-stone-900 truncate max-w-[140px]">
                                  {biz.name}
                                </span>
                                {biz.is_featured && (
                                  <span className="text-[9px] font-black uppercase text-amber-950 bg-amber-300 px-1.5 py-0.5 rounded shadow-2xs">
                                    ⭐ Topo
                                  </span>
                                )}
                                {biz.is_verified && (
                                  <span className="text-[9px] font-black uppercase text-blue-800 bg-blue-100 px-1 py-0.5 rounded">
                                    ✓
                                  </span>
                                )}
                              </div>
                              <span className="text-[10px] text-stone-400 font-mono block">
                                /{biz.slug}
                              </span>
                              {biz.email && (
                                <span className="text-[10px] text-stone-500 flex items-center gap-1 mt-0.5 max-w-[200px] truncate" title={biz.email}>
                                  <Mail className="w-2.5 h-2.5 text-stone-400 shrink-0" />
                                  <span className="truncate">{biz.email}</span>
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Localização & Categoria */}
                        <td className="py-3 px-3">
                          <span className="font-medium text-stone-700 block">
                            {biz.neighborhood}, {biz.city}
                          </span>
                          <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded font-semibold inline-block">
                            {biz.category?.name || "Sem categoria"}
                          </span>
                        </td>

                        {/* WhatsApp */}
                        <td className="py-3 px-3">
                          <a
                            href={`https://wa.me/${biz.whatsapp}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-stone-700 hover:text-emerald-600 font-mono inline-flex items-center gap-1"
                          >
                            <Phone className="w-3 h-3 text-emerald-600" />
                            <span>{formatDisplayPhone(biz.whatsapp)}</span>
                          </a>
                        </td>

                        {/* Status Operacional */}
                        <td className="py-3 px-3">
                          <button
                            onClick={() => handleToggleBusinessStatus(biz)}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border transition-colors cursor-pointer ${
                              isOpen
                                ? "bg-green-50 text-green-700 border-green-200 hover:bg-green-100"
                                : "bg-stone-100 text-stone-600 border-stone-200 hover:bg-stone-200"
                            }`}
                            title="Clique para alternar o status operacional desta loja"
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                isOpen ? "bg-green-500 animate-pulse" : "bg-stone-400"
                              }`}
                            />
                            <span>{isOpen ? "Aberto" : "Fechado"}</span>
                          </button>
                        </td>

                        {/* Teto de Produtos (Flexibilização) */}
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-1">
                            <span className="font-semibold text-stone-700">
                              {biz.products?.length || 0}/
                            </span>
                            <select
                              value={limit}
                              onChange={e =>
                                handleChangeProductLimit(biz, parseInt(e.target.value, 10))
                              }
                              className="py-0.5 px-1.5 rounded border border-stone-200 bg-white text-[11px] font-bold text-stone-800"
                            >
                              <option value="5">5 itens (Grátis)</option>
                              <option value="20">20 itens (Plano Pro)</option>
                              <option value="50">50 itens (Plano Diamante)</option>
                            </select>
                          </div>
                        </td>

                        {/* Métricas */}
                        <td className="py-3 px-3">
                          <div className="space-y-0.5 text-[11px]">
                            <span className="text-stone-600 block">
                              👁️ {biz.views_count || 0} views
                            </span>
                            <span className="text-emerald-700 font-semibold block">
                              💬 {biz.whatsapp_clicks_count || 0} cliques
                            </span>
                          </div>
                        </td>

                        {/* Ações */}
                        <td className="py-3 px-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              onClick={() => openEditBusiness(biz)}
                              className="p-1.5 rounded-lg text-stone-500 hover:text-emerald-700 hover:bg-emerald-50 cursor-pointer transition-colors"
                              title="Editar dados da loja"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <Link
                              href={`/${biz.slug}`}
                              target="_blank"
                              className="p-1.5 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-100"
                              title="Abrir vitrine da loja"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </Link>
                            <button
                              onClick={() => handleDeleteBusiness(biz.id, biz.name)}
                              className="p-1.5 rounded-lg text-red-500 hover:text-red-700 hover:bg-red-50 cursor-pointer"
                              title="Remover negócio"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================= ABA 3: CATÁLOGO GERAL DE PRODUTOS ================= */}
        {activeTab === "products" && (
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-stone-200 shadow-xs space-y-4">
            <div>
              <h2 className="text-lg font-bold text-stone-900">
                Catálogo Global ({allProducts.length} itens cadastrados)
              </h2>
              <p className="text-xs text-stone-500">
                Todos os produtos e serviços publicados pelos lojistas na Feira Digital.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {allProducts.map(prod => (
                <div
                  key={prod.id}
                  className="rounded-2xl border border-stone-200 bg-white overflow-hidden shadow-xs flex flex-col justify-between"
                >
                  <div className="relative aspect-square w-full bg-stone-100">
                    {prod.image_url ? (
                      <Image
                        src={prod.image_url}
                        alt={prod.title}
                        fill
                        className="object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-stone-300">
                        <Package className="w-6 h-6" />
                      </div>
                    )}
                  </div>
                  <div className="p-2.5 space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] text-stone-400 block truncate flex-1">
                        {prod.businessName}
                      </span>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          onClick={() => openEditProduct(prod)}
                          className="p-1 rounded-md text-stone-400 hover:text-emerald-700 hover:bg-emerald-50 cursor-pointer transition-colors"
                          title="Editar produto"
                        >
                          <Edit2 className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => handleDeleteProduct(prod.id, prod.title)}
                          className="p-1 rounded-md text-stone-400 hover:text-red-600 hover:bg-red-50 cursor-pointer transition-colors"
                          title="Excluir produto"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <h4 className="text-xs font-bold text-stone-900 line-clamp-1" title={prod.title}>
                      {prod.title}
                    </h4>
                    <span className="text-xs font-black text-emerald-600 block">
                      {new Intl.NumberFormat("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      }).format(prod.price)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================= ABA 4: GESTÃO DE CATEGORIAS ================= */}
        {activeTab === "categories" && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            {/* Formulário Nova Categoria */}
            <div className="md:col-span-5 bg-white rounded-3xl p-5 sm:p-6 border border-stone-200 shadow-xs space-y-4">
              <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
                <Plus className="w-4 h-4 text-emerald-600" />
                <span>Adicionar Nova Categoria</span>
              </h3>

              <form onSubmit={handleCreateCategory} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Nome da Categoria *
                  </label>
                  <input
                    type="text"
                    required
                    value={newCatName}
                    onChange={e => setNewCatName(e.target.value)}
                    placeholder="Ex: Papelaria & Livros"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Slug da URL (Opcional)
                  </label>
                  <input
                    type="text"
                    value={newCatSlug}
                    onChange={e => setNewCatSlug(e.target.value)}
                    placeholder="papelaria-livros (gerado automaticamente se vazio)"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-xs sm:text-sm focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs cursor-pointer transition-colors"
                >
                  Cadastrar Categoria
                </button>
              </form>
            </div>

            {/* Lista de Categorias */}
            <div className="md:col-span-7 bg-white rounded-3xl p-5 sm:p-6 border border-stone-200 shadow-xs space-y-4">
              <h3 className="text-base font-bold text-stone-900">
                Categorias no Sistema ({categories.length})
              </h3>

              <div className="divide-y divide-stone-100">
                {categories.map(cat => {
                  const businessesInCat = businesses.filter(
                    b => b.category_id === cat.id || b.category?.slug === cat.slug
                  ).length;

                  return (
                    <div
                      key={cat.id}
                      className="py-3 flex items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <span className="font-bold text-stone-900 block">{cat.name}</span>
                        <span className="text-[11px] text-stone-400 font-mono">
                          /{cat.slug} • {businessesInCat} lojistas
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => openEditCategory(cat)}
                          className="p-1.5 rounded-lg text-stone-400 hover:text-blue-600 hover:bg-blue-50 cursor-pointer transition-colors"
                          title="Editar categoria"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteCategory(cat.id, cat.name)}
                          className="p-1.5 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 cursor-pointer transition-colors"
                          title="Excluir categoria"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ================= ABA 5: CENTRAL DE CONVITES MÁGICOS ================= */}
        {activeTab === "invites" && (
          <div className="max-w-2xl mx-auto bg-white rounded-3xl p-6 sm:p-8 border border-stone-200 shadow-xs space-y-6">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-amber-500 text-stone-950 flex items-center justify-center mx-auto shadow-md">
                <Sparkles className="w-6 h-6 fill-stone-950" />
              </div>
              <h2 className="text-xl font-extrabold text-stone-900">
                Gerador de Convites Mágicos para Lojistas
              </h2>
              <p className="text-xs text-stone-500 max-w-md mx-auto">
                Crie um link exclusivo com o nome do microempreendedor pré-preenchido e envie diretamente para o WhatsApp dele para acelerar a entrada na plataforma.
              </p>
            </div>

            <form onSubmit={handleGenerateInvite} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Nome do Negócio a ser Convidado *
                </label>
                <input
                  type="text"
                  required
                  value={inviteBizName}
                  onChange={e => setInviteBizName(e.target.value)}
                  placeholder="Ex: Pastelaria do Beto"
                  className="w-full px-4 py-3 rounded-xl border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 px-4 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-bold text-xs sm:text-sm shadow-xs transition-colors cursor-pointer"
              >
                Gerar Link Mágico de Convite
              </button>
            </form>

            {generatedInviteLink && (
              <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-3">
                <span className="text-xs font-bold text-stone-800 block">
                  Link Mágico Gerado:
                </span>
                <div className="p-2.5 rounded-xl bg-white border border-stone-200 font-mono text-xs text-stone-700 break-all select-all">
                  {generatedInviteLink}
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    onClick={copyInviteToClipboard}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    {copiedInvite ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedInvite ? "Link Copiado!" : "Copiar Link de Convite"}</span>
                  </button>

                  <a
                    href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
                      `Olá! Criamos uma vitrine gratuita e exclusiva para você na Feira Digital. Clique aqui para ativar em menos de 1 minuto e receber pedidos pelo WhatsApp: ${generatedInviteLink}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 py-2.5 px-4 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 fill-current" />
                    <span>Enviar no WhatsApp</span>
                  </a>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================= ABA 6: DIAGNÓSTICO DO SISTEMA ================= */}
        {/* ================= ABA DE MÉTRICAS, GOOGLE ADS & DESEMPENHO ================= */}
        {activeTab === "metrics" && (
          <div className="space-y-6">
            {/* Header da Aba */}
            <div className="bg-white rounded-3xl p-6 border border-stone-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-stone-900 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-emerald-600" />
                  <span>Painel de Desempenho & Rastreamento de Tráfego</span>
                </h2>
                <p className="text-xs text-stone-500 mt-1">
                  Métricas de visitantes, leads gerados via WhatsApp e integração com Google Ads / Analytics
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>Eventos dataLayer Ativos</span>
                </span>
              </div>
            </div>

            {/* KPIs Globais */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl p-4 sm:p-5 border border-stone-200 shadow-xs space-y-1">
                <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider block">
                  Visualizações Totais
                </span>
                <span className="text-2xl sm:text-3xl font-extrabold text-stone-900 block">
                  {totalViews.toLocaleString("pt-BR")}
                </span>
                <span className="text-[11px] text-stone-500">Acessos a vitrines e lojas</span>
              </div>

              <div className="bg-white rounded-2xl p-4 sm:p-5 border border-stone-200 shadow-xs space-y-1">
                <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider block">
                  Leads WhatsApp Gerados
                </span>
                <span className="text-2xl sm:text-3xl font-extrabold text-emerald-600 block">
                  {totalClicks.toLocaleString("pt-BR")}
                </span>
                <span className="text-[11px] text-stone-500">Cliques diretos para pedidos</span>
              </div>

              <div className="bg-white rounded-2xl p-4 sm:p-5 border border-stone-200 shadow-xs space-y-1">
                <span className="text-[11px] font-bold text-blue-600 uppercase tracking-wider block">
                  Taxa Média de Conversão
                </span>
                <span className="text-2xl sm:text-3xl font-extrabold text-blue-600 block">
                  {avgConversion}%
                </span>
                <span className="text-[11px] text-stone-500">Cliques por visualização</span>
              </div>

              <div className="bg-white rounded-2xl p-4 sm:p-5 border border-stone-200 shadow-xs space-y-1">
                <span className="text-[11px] font-bold text-purple-600 uppercase tracking-wider block">
                  Média por Empreendedor
                </span>
                <span className="text-2xl sm:text-3xl font-extrabold text-purple-600 block">
                  {businesses.length > 0 ? (totalClicks / businesses.length).toFixed(1) : "0"}
                </span>
                <span className="text-[11px] text-stone-500">Contatos por vitrine ativa</span>
              </div>
            </div>

            {/* Tabela de Desempenho por Empreendedor */}
            <div className="bg-white rounded-3xl border border-stone-200 shadow-xs overflow-hidden">
              <div className="p-5 border-b border-stone-100 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-stone-900">
                    Ranking de Conversão dos Empreendedores
                  </h3>
                  <p className="text-xs text-stone-500">
                    Lojas ordenadas por volume de pedidos e cliques no WhatsApp
                  </p>
                </div>
                <span className="text-xs text-stone-400 font-semibold">
                  {businesses.length} cadastrados
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-stone-50 text-stone-500 font-semibold border-b border-stone-100">
                    <tr>
                      <th className="py-3 px-4">Loja / MEI</th>
                      <th className="py-3 px-4">Bairro / Cidade</th>
                      <th className="py-3 px-4 text-center">Visualizações</th>
                      <th className="py-3 px-4 text-center">Contatos WhatsApp</th>
                      <th className="py-3 px-4 text-center">Taxa de Conversão</th>
                      <th className="py-3 px-4 text-right">Ação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 text-stone-700">
                    {[...businesses]
                      .sort((a, b) => (b.whatsapp_clicks_count || 0) - (a.whatsapp_clicks_count || 0))
                      .map((biz) => {
                        const views = biz.views_count || 0;
                        const clicks = biz.whatsapp_clicks_count || 0;
                        const conv = views > 0 ? ((clicks / views) * 100).toFixed(1) : "0.0";

                        return (
                          <tr key={biz.id} className="hover:bg-stone-50/80 transition-colors">
                            <td className="py-3.5 px-4 font-bold text-stone-900">
                              <div className="flex items-center gap-2">
                                <div className="w-7 h-7 rounded-lg bg-stone-100 flex items-center justify-center text-stone-500 shrink-0">
                                  <Store className="w-3.5 h-3.5" />
                                </div>
                                <span className="truncate">{biz.name}</span>
                              </div>
                            </td>
                            <td className="py-3.5 px-4 text-stone-500">
                              {biz.neighborhood}, {biz.city}
                            </td>
                            <td className="py-3.5 px-4 text-center font-semibold">
                              {views}
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              <span className="inline-flex items-center gap-1 font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/60">
                                <MessageCircle className="w-3 h-3" />
                                {clicks}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              <div className="flex items-center justify-center gap-2">
                                <span className="font-extrabold text-stone-900">{conv}%</span>
                                <div className="w-16 bg-stone-100 rounded-full h-1.5 overflow-hidden">
                                  <div
                                    className="bg-emerald-500 h-1.5 rounded-full"
                                    style={{ width: `${Math.min(parseFloat(conv) * 3, 100)}%` }}
                                  />
                                </div>
                              </div>
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <button
                                onClick={() => openEditBusiness(biz)}
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:text-emerald-900 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                              >
                                <span>Ver / Editar</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Central de Integração: Google Ads, GA4 e Meta Pixel */}
            <div className="bg-white rounded-3xl p-6 border border-stone-200 shadow-xs space-y-4">
              <div>
                <h3 className="text-base font-bold text-stone-900">
                  Integrações de Anúncios e Rastreamento
                </h3>
                <p className="text-xs text-stone-500">
                  Conecte suas contas de publicidade para criar campanhas pagas de alta conversão
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-2xl border border-stone-200 bg-stone-50/60 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-stone-800">Google Analytics 4</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                      Pronto
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-500">
                    Mede visualizações de páginas, pesquisas de bairro e tempo de retenção.
                  </p>
                  <div className="text-[11px] font-mono text-stone-600 bg-white p-2 rounded-lg border border-stone-200">
                    NEXT_PUBLIC_GA_MEASUREMENT_ID
                  </div>
                </div>

                <div className="p-4 rounded-2xl border border-stone-200 bg-stone-50/60 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-stone-800">Google Ads (Conversões)</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">
                      Integrado
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-500">
                    Dispara o evento <code>conversion / generate_lead</code> a cada clique no WhatsApp.
                  </p>
                  <div className="text-[11px] font-mono text-stone-600 bg-white p-2 rounded-lg border border-stone-200">
                    NEXT_PUBLIC_GADS_CONVERSION_ID
                  </div>
                </div>

                <div className="p-4 rounded-2xl border border-stone-200 bg-stone-50/60 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-stone-800">Meta Pixel (Insta/Face)</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-800">
                      Integrado
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-500">
                    Dispara <code>{`fbq('track', 'Lead')`}</code> para campanhas de WhatsApp no Instagram.
                  </p>
                  <div className="text-[11px] font-mono text-stone-600 bg-white p-2 rounded-lg border border-stone-200">
                    NEXT_PUBLIC_META_PIXEL_ID
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "plans" && (
          <AdminPlansTab
            businesses={businesses}
            onEditBusiness={openEditBusiness}
          />
        )}

        {activeTab === "system" && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200 shadow-xs space-y-6">
            <div>
              <h2 className="text-lg font-bold text-stone-900 flex items-center gap-2">
                <Server className="w-5 h-5 text-emerald-600" />
                <span>Diagnóstico & Configurações da Infraestrutura</span>
              </h2>
              <p className="text-xs text-stone-500">
                Informações de execução, banco de dados e ambiente.
              </p>
            </div>

            {/* Card de Migração SQL */}
            <div className="p-6 rounded-3xl border border-amber-200 bg-amber-50/70 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-amber-950 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-600" />
                    <span>Migração de Banco de Dados: Destaque, Monetização & RLS</span>
                  </h3>
                  <p className="text-xs text-amber-800 mt-0.5">
                    Execute este comando no SQL Editor do Supabase para habilitar salvamento de destaques e edição administrativa.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      const sql = `-- 1. Colunas de monetização e geolocalização
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS is_featured boolean DEFAULT false;
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS featured_until timestamp with time zone;
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS plan_tier text DEFAULT 'free';
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS is_verified boolean DEFAULT false;
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS cnpj text;
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS cep text;
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS street_address text;
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS address_number text;
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS state text DEFAULT 'DF';
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS latitude double precision;
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS longitude double precision;

-- 2. Permissão de atualização pelo painel administrativo
DROP POLICY IF EXISTS "Permitir update em businesses" ON public.businesses;
CREATE POLICY "Permitir update em businesses" ON public.businesses FOR UPDATE USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Permitir delete em businesses" ON public.businesses;
CREATE POLICY "Permitir delete em businesses" ON public.businesses FOR DELETE USING (true);`;
                      navigator.clipboard.writeText(sql);
                      setNotification({
                        type: "success",
                        text: "Script SQL copiado com sucesso! Cole no SQL Editor do Supabase.",
                      });
                    }}
                    className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer flex items-center gap-1.5 shrink-0"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copiar Script SQL</span>
                  </button>
                  <a
                    href="https://supabase.com/dashboard/project/zmuorzgrpwaaebskqwxb/sql"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-2 rounded-xl bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold text-xs transition-colors flex items-center gap-1 shrink-0"
                  >
                    <span>Abrir Supabase SQL</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
              <pre className="text-[11px] font-mono bg-stone-900 text-amber-200 p-4 rounded-2xl overflow-x-auto border border-stone-800">
{`ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS is_featured boolean DEFAULT false;
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS featured_until timestamp with time zone;
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS plan_tier text DEFAULT 'free';
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS is_verified boolean DEFAULT false;
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS cep text;
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS latitude double precision;
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS longitude double precision;

DROP POLICY IF EXISTS "Permitir update em businesses" ON public.businesses;
CREATE POLICY "Permitir update em businesses" ON public.businesses FOR UPDATE USING (true) WITH CHECK (true);`}
              </pre>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl border border-stone-200 bg-stone-50 space-y-2">
                <span className="text-xs font-bold text-stone-700 block">
                  Conexão Supabase
                </span>
                <div className="flex items-center gap-2">
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${
                      isSupabaseConfigured() ? "bg-emerald-500" : "bg-amber-500"
                    }`}
                  />
                  <span className="text-xs font-semibold text-stone-900">
                    {isSupabaseConfigured()
                      ? "Conectado ao Supabase (PostgreSQL & Storage Ativos)"
                      : "Modo Demonstração Interativa (Dados Locais em Memória)"}
                  </span>
                </div>
                <p className="text-[11px] text-stone-500 leading-relaxed">
                  {isSupabaseConfigured()
                    ? "As variáveis NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY estão carregadas."
                    : "Para sincronizar com nuvem real, configure o arquivo .env.local e execute o script supabase/schema.sql."}
                </p>
              </div>

              <div className="p-4 rounded-2xl border border-stone-200 bg-stone-50 space-y-2">
                <span className="text-xs font-bold text-stone-700 block">
                  Segurança & Controle de Acesso
                </span>
                <div className="text-xs text-stone-600 space-y-1 font-mono text-[11px]">
                  <div className="text-emerald-700 font-semibold">✓ Acesso Master Ativo e Protegido</div>
                  <div className="text-stone-400">Autenticação: Session Storage Segura</div>
                </div>
              </div>

              {/* Card de Logout Administrativo */}
              <div className="p-4 rounded-2xl border border-red-200 bg-red-50/60 space-y-3 flex flex-col justify-between">
                <div>
                  <span className="text-xs font-bold text-red-900 block">
                    Sessão do Administrador
                  </span>
                  <p className="text-[11px] text-red-700 leading-relaxed mt-1">
                    Encerre a sessão de administrador para desautenticar com segurança neste navegador.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="py-2 px-3.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-xs w-fit active:scale-95"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sair do Painel Admin</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ================= ABA 8: GESTÃO DE ANUNCIANTES & BANNERS B2B ================= */}
        {activeTab === "sponsors" && <AdminSponsorsTab />}

        {/* ================= ABA 9: GESTÃO DE ASSINATURAS & PRAZO DE CONFIANÇA ================= */}
        {activeTab === "subscriptions" && (
          <AdminSubscriptionsTab businesses={businesses} onRefresh={loadAllData} />
        )}

        {/* ================= MODAL: EDITAR LOJA / EMPREENDEDOR ================= */}
        {editingBiz && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 md:p-6 overflow-hidden">
            <div className="bg-white rounded-3xl max-w-2xl w-full border border-stone-200 shadow-2xl flex flex-col max-h-[92vh] overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between border-b border-stone-100 p-5 sm:p-6 shrink-0 bg-white">
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-stone-900 flex items-center gap-2">
                    <Store className="w-5 h-5 text-emerald-600" />
                    <span>Editar Empreendimento</span>
                  </h3>
                  <p className="text-xs text-stone-500">
                    Atualize os dados e parâmetros operacionais de {editingBiz.name}.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingBiz(null)}
                  className="p-1.5 rounded-xl text-stone-400 hover:text-stone-700 hover:bg-stone-100 cursor-pointer transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveBusiness} className="flex flex-col flex-1 min-h-0 overflow-hidden">
                <div className="overflow-y-auto p-5 sm:p-6 space-y-4 flex-1 overscroll-contain">
                {/* Banner / Card de Visualização do E-mail Cadastrado */}
                <div className="p-3.5 rounded-2xl bg-emerald-50/80 border border-emerald-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                      <Mail className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-emerald-800 tracking-wider block">
                        E-mail Cadastrado (Conta de Acesso & Recuperação)
                      </span>
                      <strong className="text-xs sm:text-sm font-semibold text-stone-900 block select-all">
                        {editBizEmail || "Nenhum e-mail vinculado"}
                      </strong>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    {editBizEmail && (
                      <button
                        type="button"
                        onClick={handleSendResetEmail}
                        disabled={sendingReset}
                        className="inline-flex items-center gap-1.5 py-1.5 px-3 rounded-xl bg-white hover:bg-stone-50 text-emerald-700 font-semibold text-xs border border-emerald-200 shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
                        title="Dispara e-mail seguro para o lojista redefinir sua senha"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${sendingReset ? "animate-spin text-emerald-600" : "text-emerald-600"}`} />
                        <span>{sendingReset ? "Enviando..." : "Enviar Redefinição de Senha"}</span>
                      </button>
                    )}

                    {editBizEmail ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-white px-2.5 py-1 rounded-full border border-emerald-200 shadow-2xs w-fit">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        Conta Supabase
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-100/70 px-2.5 py-1 rounded-full border border-amber-200 w-fit">
                        <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                        Sem e-mail vinculado
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Nome da Loja *
                    </label>
                    <input
                      type="text"
                      required
                      value={editBizName}
                      onChange={e => setEditBizName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Slug da Vitrine *
                    </label>
                    <div className="flex rounded-xl border border-stone-200 bg-stone-50 overflow-hidden">
                      <span className="px-3 py-2.5 text-xs text-stone-400 select-none">/</span>
                      <input
                        type="text"
                        required
                        value={editBizSlug}
                        onChange={e => setEditBizSlug(e.target.value)}
                        className="w-full px-2 py-2.5 bg-white text-xs sm:text-sm focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1 flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-stone-400" />
                      <span>E-mail da Loja</span>
                    </label>
                    <input
                      type="email"
                      value={editBizEmail}
                      onChange={e => setEditBizEmail(e.target.value)}
                      placeholder="lojista@exemplo.com"
                      className="w-full px-3 py-2.5 rounded-xl border border-stone-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1 flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-stone-400" />
                      <span>WhatsApp *</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={editBizWhatsapp}
                      onChange={e => setEditBizWhatsapp(e.target.value)}
                      placeholder="61999999999"
                      className="w-full px-3 py-2.5 rounded-xl border border-stone-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Categoria *
                    </label>
                    <select
                      value={editBizCategoryId}
                      onChange={e => setEditBizCategoryId(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-stone-200 text-xs sm:text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    >
                      <option value="">Selecione...</option>
                      {categories.map(c => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Bairro *
                    </label>
                    <input
                      type="text"
                      required
                      value={editBizNeighborhood}
                      onChange={e => setEditBizNeighborhood(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Cidade *
                    </label>
                    <input
                      type="text"
                      required
                      value={editBizCity}
                      onChange={e => setEditBizCity(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-stone-50 p-3 rounded-xl border border-stone-200">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      CEP
                    </label>
                    <input
                      type="text"
                      value={editBizCep}
                      onChange={e => setEditBizCep(e.target.value)}
                      placeholder="70000-000"
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Latitude
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={editBizLatitude !== null ? editBizLatitude : ""}
                      onChange={e => setEditBizLatitude(e.target.value ? parseFloat(e.target.value) : null)}
                      placeholder="-15.7942"
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Longitude
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={editBizLongitude !== null ? editBizLongitude : ""}
                      onChange={e => setEditBizLongitude(e.target.value ? parseFloat(e.target.value) : null)}
                      placeholder="-47.8822"
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Bio / Apresentação
                  </label>
                  <textarea
                    rows={2}
                    value={editBizBio}
                    onChange={e => setEditBizBio(e.target.value)}
                    placeholder="Descrição curta do negócio..."
                    className="w-full px-3.5 py-2 rounded-xl border border-stone-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>

                {/* Destaque Patrocinado & Monetização (Admin Control) */}
                <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-50 to-yellow-50 border border-amber-300 space-y-3">
                  <span className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 fill-amber-500 text-amber-600" />
                    Monetização & Status de Destaque Patrocinado
                  </span>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <label className="flex items-center gap-2 text-xs font-bold text-stone-900 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editBizIsFeatured}
                        onChange={e => setEditBizIsFeatured(e.target.checked)}
                        className="rounded text-amber-600 focus:ring-amber-500 w-4 h-4"
                      />
                      <span>⭐ Destaque no Topo</span>
                    </label>

                    <label className="flex items-center gap-2 text-xs font-bold text-stone-900 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editBizIsVerified}
                        onChange={e => setEditBizIsVerified(e.target.checked)}
                        className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4"
                      />
                      <span>✓ MEI Verificado</span>
                    </label>

                    <div>
                      <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                        Plano do Empreendedor:
                      </label>
                      <select
                        value={editBizPlanTier}
                        onChange={e => handlePlanTierChange(e.target.value)}
                        className="w-full py-2 px-2.5 rounded-xl border border-stone-200 bg-white text-xs font-bold"
                      >
                        <option value="free">Plano Grátis (5 itens)</option>
                        <option value="pro">Plano Pro (15 itens + Destaque Cidade + Selo)</option>
                        <option value="diamond">Plano Diamante (30 itens + Destaque Global + Selo)</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Parâmetros Operacionais */}
                <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-3">
                  <span className="text-xs font-bold text-stone-800 block">
                    Parâmetros Operacionais & Teto
                  </span>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-stone-600 mb-1 font-medium">
                        Teto de Produtos no Catálogo:
                      </label>
                      <select
                        value={editBizLimit}
                        onChange={e => handleProductLimitChange(Number(e.target.value))}
                        className="w-full py-2 px-3 rounded-xl border border-stone-200 bg-white text-xs font-bold"
                      >
                        <option value="5">5 itens (Plano Grátis)</option>
                        <option value="15">15 itens (Plano Pro)</option>
                        <option value="30">30 itens (Plano Diamante)</option>
                      </select>
                    </div>

                    <div className="flex items-center gap-3 pt-4">
                      <label className="flex items-center gap-2 text-xs font-semibold text-stone-800 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editBizIsOpen}
                          onChange={e => setEditBizIsOpen(e.target.checked)}
                          className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                        />
                        <span>Vitrine Aberta para Atendimento</span>
                      </label>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-stone-200">
                    <label className="flex items-center gap-1.5 text-[11px] text-stone-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editBizFreeDelivery}
                        onChange={e => setEditBizFreeDelivery(e.target.checked)}
                        className="rounded text-emerald-600"
                      />
                      <span>Frete Grátis</span>
                    </label>

                    <label className="flex items-center gap-1.5 text-[11px] text-stone-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editBizStorePickup}
                        onChange={e => setEditBizStorePickup(e.target.checked)}
                        className="rounded text-emerald-600"
                      />
                      <span>Retirada</span>
                    </label>

                    <label className="flex items-center gap-1.5 text-[11px] text-stone-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editBizAcceptsPix}
                        onChange={e => setEditBizAcceptsPix(e.target.checked)}
                        className="rounded text-emerald-600"
                      />
                      <span>Aceita Pix</span>
                    </label>

                    <label className="flex items-center gap-1.5 text-[11px] text-stone-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editBizAcceptsCard}
                        onChange={e => setEditBizAcceptsCard(e.target.checked)}
                        className="rounded text-emerald-600"
                      />
                      <span>Aceita Cartão</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Rodapé Fixo */}
              <div className="flex items-center justify-end gap-2 p-4 sm:p-5 border-t border-stone-100 bg-stone-50 shrink-0">
                <button
                  type="button"
                  onClick={() => setEditingBiz(null)}
                  className="py-2.5 px-4 rounded-xl border border-stone-200 text-xs font-semibold text-stone-600 hover:bg-stone-100 cursor-pointer transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingBiz}
                  className="py-2.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs cursor-pointer disabled:opacity-50 transition-colors"
                >
                  {savingBiz ? "Salvando..." : "Salvar Alterações"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

        {/* ================= MODAL: EDITAR CATEGORIA ================= */}
        {editingCategory && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full border border-stone-200 shadow-2xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
                  <FolderTree className="w-5 h-5 text-blue-600" />
                  <span>Editar Categoria</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingCategory(null)}
                  className="p-1.5 rounded-xl text-stone-400 hover:text-stone-700 hover:bg-stone-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveCategory} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Nome da Categoria *
                  </label>
                  <input
                    type="text"
                    required
                    value={editCatName}
                    onChange={e => setEditCatName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Slug da URL *
                  </label>
                  <input
                    type="text"
                    required
                    value={editCatSlug}
                    onChange={e => setEditCatSlug(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-xs sm:text-sm focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingCategory(null)}
                    className="py-2.5 px-4 rounded-xl border border-stone-200 text-xs font-semibold text-stone-600 hover:bg-stone-50 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={savingCategory}
                    className="py-2.5 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs cursor-pointer disabled:opacity-50 transition-colors"
                  >
                    {savingCategory ? "Salvando..." : "Salvar Categoria"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ================= MODAL: EDITAR PRODUTO (MODERAÇÃO) ================= */}
        {editingProduct && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full border border-stone-200 shadow-2xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                <div>
                  <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
                    <Package className="w-5 h-5 text-emerald-600" />
                    <span>Editar Produto</span>
                  </h3>
                  {editingProduct.businessName && (
                    <span className="text-[11px] text-stone-400">
                      Loja: {editingProduct.businessName}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="p-1.5 rounded-xl text-stone-400 hover:text-stone-700 hover:bg-stone-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveProduct} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Título do Produto *
                  </label>
                  <input
                    type="text"
                    required
                    value={editProdTitle}
                    onChange={e => setEditProdTitle(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Preço (R$) *
                  </label>
                  <input
                    type="text"
                    required
                    value={editProdPrice}
                    onChange={e => setEditProdPrice(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Descrição do Produto
                  </label>
                  <textarea
                    rows={3}
                    value={editProdDesc}
                    onChange={e => setEditProdDesc(e.target.value)}
                    placeholder="Detalhes ou especificações..."
                    className="w-full px-3.5 py-2 rounded-xl border border-stone-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingProduct(null)}
                    className="py-2.5 px-4 rounded-xl border border-stone-200 text-xs font-semibold text-stone-600 hover:bg-stone-50 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={savingProduct}
                    className="py-2.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs cursor-pointer disabled:opacity-50 transition-colors"
                  >
                    {savingProduct ? "Salvando..." : "Salvar Alterações"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
