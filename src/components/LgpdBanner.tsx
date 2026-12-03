"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ShieldCheck, X } from "lucide-react";

export function LgpdBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const accepted = localStorage.getItem("feira_lgpd_accepted");
      if (!accepted) {
        setVisible(true);
      }
    } catch {
      // Ignora erro de storage
    }
  }, []);

  const handleConsent = (choice: "essential" | "all") => {
    try {
      localStorage.setItem("feira_lgpd_accepted", choice);
      window.dispatchEvent(new CustomEvent("feira_lgpd_consent_change", { detail: choice }));
    } catch {}
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <aside
      aria-label="Aviso de Privacidade e Cookies"
      className="fixed bottom-2.5 left-2.5 right-2.5 sm:left-auto sm:right-6 sm:bottom-6 sm:max-w-md z-50 bg-white/95 backdrop-blur-md border border-stone-200/90 shadow-xl rounded-2xl p-3 sm:p-4 space-y-2 sm:space-y-3 animate-in fade-in slide-in-from-bottom-4 duration-300"
    >
      <div className="flex items-start gap-2.5 sm:gap-3">
        <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shrink-0">
          <ShieldCheck className="w-4 h-4" aria-hidden="true" />
        </div>
        <div className="flex-1 text-[11px] sm:text-xs text-stone-600 leading-snug sm:leading-relaxed">
          <p>
            Usamos armazenamento local para mostrar comércios próximos e melhorar sua experiência.{" "}
            <Link
              href="/privacidade"
              className="text-emerald-700 underline font-semibold hover:text-emerald-800"
            >
              Privacidade
            </Link>
          </p>
        </div>
        <button
          type="button"
          onClick={() => handleConsent("essential")}
          aria-label="Fechar aviso de privacidade mantendo apenas os essenciais"
          className="text-stone-400 hover:text-stone-600 p-1 rounded-lg transition-colors cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <div className="flex items-center justify-end gap-2 pt-1.5 sm:pt-2 border-t border-stone-100">
        <button
          type="button"
          onClick={() => handleConsent("essential")}
          className="py-1 sm:py-1.5 px-2.5 sm:px-3 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700 font-semibold text-[11px] sm:text-xs transition-colors cursor-pointer active:scale-95"
        >
          Apenas Necessários
        </button>
        <button
          type="button"
          onClick={() => handleConsent("all")}
          className="py-1 sm:py-1.5 px-3 sm:px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] sm:text-xs transition-colors shadow-2xs cursor-pointer active:scale-95"
        >
          Aceitar Todos
        </button>
      </div>
    </aside>
  );
}
