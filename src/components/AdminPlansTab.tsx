"use client";

import React, { useState, useMemo } from "react";
import { BusinessWithProducts } from "@/types";
import {
  Crown,
  Sparkles,
  BadgeCheck,
  Store,
  Gem,
  Star,
  Search,
  Edit3,
  Filter,
} from "lucide-react";

interface AdminPlansTabProps {
  businesses: BusinessWithProducts[];
  onEditBusiness: (biz: BusinessWithProducts) => void;
}

type PlanFilterKey = "all" | "free" | "pro" | "diamond" | "featured" | "verified";

function normalizePlanTier(tier?: string | null): "free" | "pro" | "diamond" {
  const value = (tier || "free").toLowerCase().trim();
  if (value === "diamond") return "diamond";
  if (value === "pro") return "pro";
  return "free";
}

export function AdminPlansTab({ businesses, onEditBusiness }: AdminPlansTabProps) {
  const [selectedFilter, setSelectedFilter] = useState<PlanFilterKey>("all");
  const [searchTerm, setSearchTerm] = useState("");

  const stats = useMemo(() => {
    const total = businesses.length;
    let free = 0;
    let pro = 0;
    let diamond = 0;
    let featured = 0;
    let verified = 0;

    for (const biz of businesses) {
      const tier = normalizePlanTier(biz.plan_tier);
      if (tier === "diamond") diamond += 1;
      else if (tier === "pro") pro += 1;
      else free += 1;

      if (biz.is_featured) featured += 1;
      if (biz.is_verified) verified += 1;
    }

    const pct = (count: number) => (total > 0 ? Math.round((count / total) * 100) : 0);
    const estimatedMrr = pro * 29.9 + diamond * 49.9;

    return {
      total,
      free,
      pro,
      diamond,
      featured,
      verified,
      freePct: pct(free),
      proPct: pct(pro),
      diamondPct: pct(diamond),
      featuredPct: pct(featured),
      verifiedPct: pct(verified),
      estimatedMrr,
    };
  }, [businesses]);

  const filteredBusinesses = useMemo(() => {
    return businesses.filter(biz => {
      const tier = normalizePlanTier(biz.plan_tier);

      if (selectedFilter === "free" && tier !== "free") return false;
      if (selectedFilter === "pro" && tier !== "pro") return false;
      if (selectedFilter === "diamond" && tier !== "diamond") return false;
      if (selectedFilter === "featured" && !biz.is_featured) return false;
      if (selectedFilter === "verified" && !biz.is_verified) return false;

      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase().trim();
        const matchName = (biz.name || "").toLowerCase().includes(q);
        const matchNeighborhood = (biz.neighborhood || "").toLowerCase().includes(q);
        const matchCity = (biz.city || "").toLowerCase().includes(q);
        if (!matchName && !matchNeighborhood && !matchCity) return false;
      }

      return true;
    });
  }, [businesses, selectedFilter, searchTerm]);

  const filterLabels: Record<PlanFilterKey, string> = {
    all: "Todas as Lojas",
    free: "Plano Grátis",
    pro: "Plano Pro",
    diamond: "Plano Diamante",
    featured: "Com Destaque no Topo",
    verified: "Com Selo MEI Verificado",
  };

  return (
    <div className="space-y-6">
      {/* Cabeçalho do Painel */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-stone-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold text-stone-900 flex items-center gap-2">
            <Crown className="w-5 h-5 text-amber-500" aria-hidden="true" />
            <span>Painel de Planos, Destaques &amp; MEI Verificado</span>
          </h2>
          <p className="text-xs text-stone-500 mt-0.5">
            Distribuição em tempo real das vitrines por plano comercial, destaque no topo e selo de verificação.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="px-3.5 py-2 rounded-2xl bg-stone-50 border border-stone-200 text-right">
            <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 block">
              Total de Lojas
            </span>
            <span className="text-base font-extrabold text-stone-900">
              {stats.total}
            </span>
          </div>
          <div className="px-3.5 py-2 rounded-2xl bg-emerald-50 border border-emerald-200 text-right">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 block">
              MRR Estimado (Pro + Diamante)
            </span>
            <span className="text-base font-extrabold text-emerald-800">
              {stats.estimatedMrr.toLocaleString("pt-BR", {
                style: "currency",
                currency: "BRL",
              })}
            </span>
          </div>
        </div>
      </div>

      {/* 5 Cards Principais Clicáveis (Planos + Destaques + Verificados) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        {/* Card 1: Plano Grátis */}
        <button
          type="button"
          onClick={() => setSelectedFilter(selectedFilter === "free" ? "all" : "free")}
          className={`text-left bg-white rounded-2xl p-4 sm:p-5 border transition-all cursor-pointer shadow-2xs hover:shadow-sm ${
            selectedFilter === "free"
              ? "border-stone-900 ring-2 ring-stone-900/15"
              : "border-stone-200 hover:border-stone-300"
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
              Plano Grátis
            </span>
            <span className="w-8 h-8 rounded-xl bg-stone-100 text-stone-600 flex items-center justify-center">
              <Store className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-stone-900">{stats.free}</span>
            <span className="text-xs font-bold text-stone-500">{stats.freePct}%</span>
          </div>
          <p className="text-[11px] text-stone-500 mt-1">Até 5 produtos</p>
        </button>

        {/* Card 2: Plano Pro */}
        <button
          type="button"
          onClick={() => setSelectedFilter(selectedFilter === "pro" ? "all" : "pro")}
          className={`text-left bg-white rounded-2xl p-4 sm:p-5 border transition-all cursor-pointer shadow-2xs hover:shadow-sm ${
            selectedFilter === "pro"
              ? "border-purple-600 ring-2 ring-purple-600/20"
              : "border-stone-200 hover:border-purple-300"
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-purple-700">
              Plano Pro
            </span>
            <span className="w-8 h-8 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-purple-700">{stats.pro}</span>
            <span className="text-xs font-bold text-purple-600">{stats.proPct}%</span>
          </div>
          <p className="text-[11px] text-stone-500 mt-1">R$ 29,90/mês · 15 itens</p>
        </button>

        {/* Card 3: Plano Diamante */}
        <button
          type="button"
          onClick={() => setSelectedFilter(selectedFilter === "diamond" ? "all" : "diamond")}
          className={`text-left bg-white rounded-2xl p-4 sm:p-5 border transition-all cursor-pointer shadow-2xs hover:shadow-sm ${
            selectedFilter === "diamond"
              ? "border-blue-600 ring-2 ring-blue-600/20"
              : "border-stone-200 hover:border-blue-300"
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
              Plano Diamante
            </span>
            <span className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
              <Gem className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-blue-700">{stats.diamond}</span>
            <span className="text-xs font-bold text-blue-600">{stats.diamondPct}%</span>
          </div>
          <p className="text-[11px] text-stone-500 mt-1">R$ 49,90/mês · Todas RAs</p>
        </button>

        {/* Card 4: Destaque no Topo */}
        <button
          type="button"
          onClick={() => setSelectedFilter(selectedFilter === "featured" ? "all" : "featured")}
          className={`text-left bg-white rounded-2xl p-4 sm:p-5 border transition-all cursor-pointer shadow-2xs hover:shadow-sm ${
            selectedFilter === "featured"
              ? "border-amber-500 ring-2 ring-amber-500/25"
              : "border-stone-200 hover:border-amber-300"
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
              Destaque no Topo
            </span>
            <span className="w-8 h-8 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center">
              <Star className="w-4 h-4 fill-amber-500 text-amber-500" aria-hidden="true" />
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-amber-600">{stats.featured}</span>
            <span className="text-xs font-bold text-amber-600">{stats.featuredPct}%</span>
          </div>
          <p className="text-[11px] text-stone-500 mt-1">Com selo DESTAQUE ativo</p>
        </button>

        {/* Card 5: MEI Verificado */}
        <button
          type="button"
          onClick={() => setSelectedFilter(selectedFilter === "verified" ? "all" : "verified")}
          className={`col-span-2 sm:col-span-1 text-left bg-white rounded-2xl p-4 sm:p-5 border transition-all cursor-pointer shadow-2xs hover:shadow-sm ${
            selectedFilter === "verified"
              ? "border-emerald-600 ring-2 ring-emerald-600/20"
              : "border-stone-200 hover:border-emerald-300"
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
              MEI Verificado
            </span>
            <span className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <BadgeCheck className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-emerald-700">{stats.verified}</span>
            <span className="text-xs font-bold text-emerald-600">{stats.verifiedPct}%</span>
          </div>
          <p className="text-[11px] text-stone-500 mt-1">Com selo oficial ativo</p>
        </button>
      </div>

      {/* Barra Visual de Distribuição entre Planos */}
      <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-2xs space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-stone-600">
            Distribuição por Plano
          </h3>
          <span className="text-xs text-stone-500">
            Clique em qualquer card acima para filtrar a listagem
          </span>
        </div>

        <div className="h-3.5 w-full rounded-full bg-stone-100 overflow-hidden flex">
          {stats.free > 0 && (
            <div
              style={{ width: `${(stats.free / Math.max(stats.total, 1)) * 100}%` }}
              className="bg-stone-400 h-full transition-all duration-300"
              title={`Grátis: ${stats.free} (${stats.freePct}%)`}
            />
          )}
          {stats.pro > 0 && (
            <div
              style={{ width: `${(stats.pro / Math.max(stats.total, 1)) * 100}%` }}
              className="bg-purple-600 h-full transition-all duration-300"
              title={`Pro: ${stats.pro} (${stats.proPct}%)`}
            />
          )}
          {stats.diamond > 0 && (
            <div
              style={{ width: `${(stats.diamond / Math.max(stats.total, 1)) * 100}%` }}
              className="bg-blue-600 h-full transition-all duration-300"
              title={`Diamante: ${stats.diamond} (${stats.diamondPct}%)`}
            />
          )}
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-stone-600">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <span className="w-2.5 h-2.5 rounded-full bg-stone-400" />
            Grátis: {stats.free} ({stats.freePct}%)
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-purple-700">
            <span className="w-2.5 h-2.5 rounded-full bg-purple-600" />
            Pro: {stats.pro} ({stats.proPct}%)
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-blue-700">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
            Diamante: {stats.diamond} ({stats.diamondPct}%)
          </span>
        </div>
      </div>

      {/* Listagem Filtrada das Lojas */}
      <div className="bg-white rounded-3xl border border-stone-200 shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-stone-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <Filter className="w-4 h-4 text-emerald-600" aria-hidden="true" />
            <h3 className="text-sm font-bold text-stone-900">
              {filterLabels[selectedFilter]}
            </h3>
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-700">
              {filteredBusinesses.length}{" "}
              {filteredBusinesses.length === 1 ? "loja" : "lojas"}
            </span>
            {selectedFilter !== "all" && (
              <button
                type="button"
                onClick={() => setSelectedFilter("all")}
                className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
              >
                Mostrar todas
              </button>
            )}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Buscar loja ou bairro..."
              aria-label="Buscar loja ou bairro nesta lista"
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-stone-200 bg-stone-50 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-stone-100 bg-stone-50/70 text-[11px] uppercase tracking-wider text-stone-500">
                <th className="py-3 px-4 font-bold">Loja / MEI</th>
                <th className="py-3 px-4 font-bold">Bairro / Cidade</th>
                <th className="py-3 px-4 font-bold">Plano</th>
                <th className="py-3 px-4 font-bold">Destaque no Topo</th>
                <th className="py-3 px-4 font-bold">MEI Verificado</th>
                <th className="py-3 px-4 font-bold text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-xs">
              {filteredBusinesses.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-stone-400 font-medium">
                    Nenhuma loja encontrada para este filtro.
                  </td>
                </tr>
              ) : (
                filteredBusinesses.map(biz => {
                  const tier = normalizePlanTier(biz.plan_tier);
                  return (
                    <tr key={biz.id} className="hover:bg-stone-50/70 transition-colors">
                      <td className="py-3 px-4 font-bold text-stone-900">
                        {biz.name}
                      </td>
                      <td className="py-3 px-4 text-stone-600">
                        {biz.neighborhood}, {biz.city}
                      </td>
                      <td className="py-3 px-4">
                        {tier === "diamond" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 font-bold text-[11px]">
                            <Gem className="w-3 h-3" aria-hidden="true" />
                            Diamante
                          </span>
                        ) : tier === "pro" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800 font-bold text-[11px]">
                            <Sparkles className="w-3 h-3" aria-hidden="true" />
                            Pro
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-700 font-semibold text-[11px]">
                            Grátis
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {biz.is_featured ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold text-[11px]">
                            <Star className="w-3 h-3 fill-amber-500 text-amber-500" aria-hidden="true" />
                            Sim
                            {biz.featured_until
                              ? ` (até ${new Date(biz.featured_until).toLocaleDateString("pt-BR")})`
                              : ""}
                          </span>
                        ) : (
                          <span className="text-stone-400">Não</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {biz.is_verified ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[11px]">
                            <BadgeCheck className="w-3 h-3" aria-hidden="true" />
                            Verificado
                          </span>
                        ) : (
                          <span className="text-stone-400">Não</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => onEditBusiness(biz)}
                          className="inline-flex items-center gap-1 py-1.5 px-3 rounded-lg border border-stone-200 bg-white hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-700 text-stone-700 font-semibold transition-all cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Editar</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
