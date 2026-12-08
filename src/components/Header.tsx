"use client";

import React, { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Store,
  UserCheck,
  ShieldCheck,
  LogOut,
  LayoutDashboard,
} from "lucide-react";
import { LocationSelector } from "./LocationSelector";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { adminCheckSession } from "@/app/actions";

export function Header() {
  const router = useRouter();
  const [user, setUser] = useState<{ id: string; email?: string } | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let active = true;

    const syncAdminState = async (hasUser: boolean) => {
      if (!hasUser) {
        if (active) setIsAdmin(false);
        return;
      }
      try {
        const res = await adminCheckSession();
        if (active) setIsAdmin(res.isAdmin);
      } catch {
        if (active) setIsAdmin(false);
      }
    };

    // Checa autenticação via Supabase (Empreendedor e Administrador)
    if (isSupabaseConfigured()) {
      const supabase = createClient();
      supabase.auth.getUser().then(({ data: { user } }) => {
        if (!active) return;
        if (user) {
          setUser({ id: user.id, email: user.email });
          syncAdminState(true);
        } else {
          setUser(null);
          setIsAdmin(false);
        }
      });

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        if (!active) return;
        if (session?.user) {
          setUser({ id: session.user.id, email: session.user.email });
          syncAdminState(true);
        } else {
          setUser(null);
          setIsAdmin(false);
        }
      });

      return () => {
        active = false;
        subscription.unsubscribe();
      };
    }
  }, []);

  const handleLogout = async () => {
    if (isSupabaseConfigured()) {
      const supabase = createClient();
      await supabase.auth.signOut();
    }
    setUser(null);
    setIsAdmin(false);
    router.push("/");
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-stone-200/80 overflow-x-clip">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4 min-w-0">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 group shrink-0 min-w-0">
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white shadow-sm shadow-emerald-600/30 group-hover:scale-105 transition-transform shrink-0">
            <Store className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <span className="font-extrabold text-sm sm:text-lg text-stone-900 tracking-tight block leading-tight truncate">
              Feira<span className="text-emerald-600">Digital</span>
            </span>
            <span className="text-[9px] sm:text-[10px] text-stone-500 font-medium hidden sm:block leading-none">
              Comércio Local & MEIs
            </span>
          </div>
        </Link>

        {/* RF04: Seletor de Localização no Topo (Desktop/Tablet) */}
        <div className="hidden sm:flex items-center justify-center min-w-0">
          <Suspense
            fallback={
              <div className="w-28 h-8 bg-stone-100 rounded-xl animate-pulse" />
            }
          >
            <LocationSelector />
          </Suspense>
        </div>

        {/* CTAs de Acesso e Opção de Sair */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Se logado como Administrador */}
          {isAdmin ? (
            <>
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 py-1.5 sm:py-2 px-2.5 sm:px-3 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs sm:text-sm font-semibold transition-all shadow-xs whitespace-nowrap"
                title="Painel de Controle Admin"
              >
                <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Painel Admin</span>
                <span className="sm:hidden">Admin</span>
              </Link>

              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1 py-1.5 sm:py-2 px-2 sm:px-3 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold transition-all cursor-pointer whitespace-nowrap"
                title="Sair do Administrador"
                aria-label="Sair do Administrador"
              >
                <LogOut className="w-3.5 h-3.5 text-red-600 shrink-0" aria-hidden="true" />
                <span>Sair</span>
              </button>
            </>
          ) : user ? (
            /* Se logado como Empreendedor */
            <>
              <Link
                href="/painel"
                className="inline-flex items-center gap-1.5 py-1.5 sm:py-2 px-2.5 sm:px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold transition-all shadow-xs whitespace-nowrap"
                title="Acessar meu painel"
              >
                <LayoutDashboard className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Meu Painel</span>
                <span className="sm:hidden">Painel</span>
              </Link>

              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1 py-1.5 sm:py-2 px-2 sm:px-3 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold transition-all cursor-pointer whitespace-nowrap"
                title="Sair da Conta de Empreendedor"
                aria-label="Sair da Conta de Empreendedor"
              >
                <LogOut className="w-3.5 h-3.5 text-red-600 shrink-0" aria-hidden="true" />
                <span>Sair</span>
              </button>
            </>
          ) : (
            /* Não autenticado: exibe opções normais */
            <>
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 py-1.5 sm:py-2 px-2 sm:px-3 rounded-xl border border-stone-200 text-stone-600 hover:text-stone-900 hover:bg-stone-50 text-xs font-semibold transition-all whitespace-nowrap"
                title="Acesso Administrativo"
                aria-label="Acesso Administrativo"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-stone-500 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Admin</span>
              </Link>

              <Link
                href="/criar-catalogo"
                className="inline-flex items-center gap-1.5 sm:gap-2 py-1.5 sm:py-2 px-2.5 sm:px-4 rounded-xl bg-stone-900 text-white hover:bg-stone-800 text-xs sm:text-sm font-semibold transition-all duration-200 active:scale-[0.98] shadow-xs whitespace-nowrap"
              >
                <UserCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Criar Catálogo Grátis</span>
                <span className="sm:hidden">Criar Loja</span>
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Barra compacta de Localização no Mobile (evita corte e overflow horizontal em telas 320px-639px) */}
      <div className="sm:hidden border-t border-stone-100 bg-stone-50/80 px-3 py-1.5 flex items-center justify-center">
        <Suspense
          fallback={
            <div className="w-32 h-6 bg-stone-200/70 rounded-xl animate-pulse" />
          }
        >
          <LocationSelector />
        </Suspense>
      </div>
    </header>
  );
}
