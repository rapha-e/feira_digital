import React from "react";
import Link from "next/link";
import { Header } from "@/components/Header";
import { Store, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-stone-50 flex flex-col">
      <Header />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="max-w-md w-full bg-white rounded-3xl border border-stone-200/80 shadow-xs p-6 sm:p-8 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
            <Store className="w-8 h-8" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              Erro 404
            </p>
            <h1 className="text-xl sm:text-2xl font-extrabold text-stone-900">
              Vitrine ou página não encontrada
            </h1>
            <p className="text-xs sm:text-sm text-stone-500 leading-relaxed">
              O link acessado pode ter mudado ou esta loja não está mais disponível na Feira Digital.
            </p>
          </div>

          <div className="pt-2">
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2 py-2.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-all shadow-xs"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Explorar todas as vitrines</span>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
