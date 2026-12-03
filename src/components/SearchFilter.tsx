"use client";

import React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Search,
  MapPin,
  X,
  Store,
  Utensils,
  Sparkles,
  Gift,
  Wrench,
  Shirt,
  Heart,
  Loader2,
} from "lucide-react";
import { Category } from "@/types";
import { resolveDfRegionCoordinates } from "@/lib/geo";

interface SearchFilterProps {
  categories: Category[];
  currentCategory?: string;
  currentNeighborhood?: string;
  currentQuery?: string;
  currentOnlyOpen?: boolean;
}

function getCategoryIcon(slug: string) {
  switch (slug) {
    case "alimentacao-bebidas":
    case "alimentacao-confeitaria":
      return <Utensils className="w-3.5 h-3.5 shrink-0" />;
    case "beleza-estetica":
      return <Sparkles className="w-3.5 h-3.5 shrink-0" />;
    case "artesanato-presentes":
    case "artesanato-moda":
      return <Gift className="w-3.5 h-3.5 shrink-0" />;
    case "servicos-gerais":
    case "servicos-manutencao":
      return <Wrench className="w-3.5 h-3.5 shrink-0" />;
    case "moda-acessorios":
      return <Shirt className="w-3.5 h-3.5 shrink-0" />;
    case "pet-cuidados":
    case "pet-shop-animais":
      return <Heart className="w-3.5 h-3.5 shrink-0" />;
    default:
      return <Store className="w-3.5 h-3.5 shrink-0" />;
  }
}

export function SearchFilter({
  categories,
  currentCategory,
  currentNeighborhood,
  currentQuery,
  currentOnlyOpen,
}: SearchFilterProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [query, setQuery] = React.useState(currentQuery || "");
  const [neighborhood, setNeighborhood] = React.useState(currentNeighborhood || "");
  const [isPending, startTransition] = React.useTransition();

  // Sincroniza os estados locais caso as props mudem (via URL ou cookie)
  React.useEffect(() => {
    setNeighborhood(currentNeighborhood || "");
  }, [currentNeighborhood]);

  React.useEffect(() => {
    setQuery(currentQuery || "");
  }, [currentQuery]);

  // Escuta alteração em tempo real disparada pelo Seletor de Região no Header
  React.useEffect(() => {
    const handleLocationChange = (e: Event) => {
      const customEvent = e as CustomEvent;
      const loc = customEvent.detail;
      if (loc?.neighborhood) {
        setNeighborhood(loc.neighborhood);
      } else if (!loc) {
        setNeighborhood("");
      }
    };
    window.addEventListener("feira_location_changed", handleLocationChange);
    return () => window.removeEventListener("feira_location_changed", handleLocationChange);
  }, []);

  const handleFilter = (options?: { catSlug?: string; toggleOnlyOpen?: boolean }) => {
    const params = new URLSearchParams(searchParams.toString());

    if (options?.catSlug !== undefined) {
      if (options.catSlug) {
        params.set("categoria", options.catSlug);
      } else {
        params.delete("categoria");
      }
    }

    if (options?.toggleOnlyOpen !== undefined) {
      if (options.toggleOnlyOpen) {
        params.set("abertos", "1");
      } else {
        params.delete("abertos");
      }
    }

    if (query.trim()) {
      params.set("q", query.trim());
    } else {
      params.delete("q");
    }

    // Gerenciamento de Região / Bairro:
    if (options !== undefined) {
      // Ao mudar de categoria ou alternar 'abertos', NUNCA remove a região selecionada!
      if (!params.has("bairro")) {
        if (neighborhood.trim()) {
          params.set("bairro", neighborhood.trim());
        } else {
          try {
            const saved = localStorage.getItem("feira_user_location");
            if (saved) {
              const parsed = JSON.parse(saved);
              if (parsed.neighborhood) params.set("bairro", parsed.neighborhood);
              if (parsed.lat !== undefined && parsed.lng !== undefined) {
                params.set("lat", parsed.lat.toString());
                params.set("lng", parsed.lng.toString());
              }
            }
          } catch {}
        }
      }
      // Se tiver bairro mas não tiver lat/lng no params, tenta resolver coordenadas
      if (params.has("bairro") && (!params.has("lat") || !params.has("lng"))) {
        const resolved = resolveDfRegionCoordinates(params.get("bairro")!);
        if (resolved) {
          params.set("lat", resolved.lat.toString());
          params.set("lng", resolved.lng.toString());
        }
      }
    } else {
      // Submissão explícita do formulário (clique em "Filtrar"):
      if (neighborhood.trim()) {
        params.set("bairro", neighborhood.trim());
        const resolved = resolveDfRegionCoordinates(neighborhood.trim());
        if (resolved) {
          params.set("lat", resolved.lat.toString());
          params.set("lng", resolved.lng.toString());
        }
      } else {
        params.delete("bairro");
        params.delete("lat");
        params.delete("lng");
      }
    }

    startTransition(() => {
      router.push(`/?${params.toString()}`);
    });
  };

  const clearFilters = () => {
    setQuery("");
    const params = new URLSearchParams();
    let userLocNeighborhood = "";

    try {
      const saved = localStorage.getItem("feira_user_location");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.neighborhood) {
          userLocNeighborhood = parsed.neighborhood;
          params.set("bairro", parsed.neighborhood);
        }
        if (parsed.lat !== undefined && parsed.lng !== undefined) {
          params.set("lat", parsed.lat.toString());
          params.set("lng", parsed.lng.toString());
        }
      }
    } catch {}

    setNeighborhood(userLocNeighborhood);

    startTransition(() => {
      const qs = params.toString();
      router.push(qs ? `/?${qs}` : "/");
    });
  };

  const hasActiveFilters = Boolean(
    currentCategory || currentNeighborhood || currentQuery || currentOnlyOpen
  );

  return (
    <div className="w-full space-y-3.5">
      {/* Search Input Bar */}
      <form
        onSubmit={e => {
          e.preventDefault();
          handleFilter();
        }}
        className="flex flex-col sm:flex-row gap-2.5"
        role="search"
        aria-label="Formulário de busca de vitrines e produtos"
      >
        <div className="relative flex-1">
          <label htmlFor="search-input-query" className="sr-only">
            Buscar por produto, serviço ou loja
          </label>
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="search-input-query"
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Buscar por produto, serviço ou loja..."
            aria-label="Buscar por produto, serviço ou loja"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-200 bg-white text-stone-900 placeholder:text-stone-400 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all shadow-2xs"
          />
        </div>

        <div className="relative sm:w-64">
          <label htmlFor="search-input-neighborhood" className="sr-only">
            Bairro ou região administrativa do DF
          </label>
          <MapPin className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="search-input-neighborhood"
            type="text"
            value={neighborhood}
            onChange={e => setNeighborhood(e.target.value)}
            placeholder="Bairro ou RA (ex: Gama)..."
            aria-label="Bairro ou região administrativa do DF"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-200 bg-white text-stone-900 placeholder:text-stone-400 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all shadow-2xs"
          />
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="py-2.5 px-6 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-70 text-white rounded-xl text-sm font-semibold transition-all active:scale-[0.98] shadow-xs cursor-pointer shrink-0 inline-flex items-center justify-center gap-2"
        >
          {isPending ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>Filtrando...</span>
            </>
          ) : (
            <span>Filtrar</span>
          )}
        </button>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearFilters}
            aria-label="Limpar todos os filtros de busca"
            className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3.5 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl text-xs font-semibold transition-all cursor-pointer shrink-0"
            title="Limpar todos os filtros"
          >
            <X className="w-4 h-4 text-stone-500" />
            <span>Limpar</span>
          </button>
        )}
      </form>

      {/* Category Pills & Status Filter: Todas as modalidades visíveis */}
      <div
        className={`flex flex-wrap items-center gap-2 pt-1 border-t border-stone-100 transition-opacity ${
          isPending ? "opacity-60 pointer-events-none" : ""
        }`}
        role="toolbar"
        aria-label="Filtros de categorias e disponibilidade"
        aria-busy={isPending}
      >
        {/* Toggle Abertos Agora */}
        <button
          type="button"
          role="switch"
          aria-checked={Boolean(currentOnlyOpen)}
          aria-label="Filtrar comércios abertos no WhatsApp"
          onClick={() => handleFilter({ toggleOnlyOpen: !currentOnlyOpen })}
          className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer shadow-2xs ${
            currentOnlyOpen
              ? "bg-emerald-600 text-white shadow-xs font-bold"
              : "bg-stone-50 text-stone-700 hover:bg-stone-100 border border-stone-200"
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              currentOnlyOpen ? "bg-white animate-pulse" : "bg-emerald-500"
            }`}
          />
          <span>Abertos no WhatsApp</span>
        </button>

        <div className="h-4 w-px bg-stone-200 shrink-0 mx-0.5 hidden sm:block" />

        {/* Todas as Modalidades */}
        <button
          type="button"
          aria-pressed={!currentCategory}
          aria-label="Exibir todas as modalidades de comércio"
          onClick={() => handleFilter({ catSlug: "" })}
          className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer shadow-2xs ${
            !currentCategory
              ? "bg-stone-900 text-white shadow-xs font-bold"
              : "bg-white text-stone-700 border border-stone-200 hover:border-emerald-300 hover:bg-stone-50"
          }`}
        >
          <Store className="w-3.5 h-3.5 text-emerald-500" />
          <span>Todas</span>
        </button>

        {/* Modalidades Individuais */}
        {categories.map(cat => {
          const isActive = currentCategory === cat.slug;
          return (
            <button
              key={cat.id}
              type="button"
              aria-pressed={isActive}
              aria-label={`Filtrar pela modalidade ${cat.name}`}
              onClick={() => handleFilter({ catSlug: cat.slug })}
              className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer shadow-2xs ${
                isActive
                  ? "bg-emerald-600 text-white shadow-xs font-bold"
                  : "bg-white text-stone-700 border border-stone-200 hover:border-emerald-300 hover:bg-stone-50"
              }`}
            >
              {getCategoryIcon(cat.slug)}
              <span>{cat.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
