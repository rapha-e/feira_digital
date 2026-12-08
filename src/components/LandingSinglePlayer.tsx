import React from "react";
import Link from "next/link";
import { Header } from "@/components/Header";
import { BusinessCard } from "@/components/BusinessCard";
import { BusinessWithProducts } from "@/types";
import {
  Sparkles,
  ArrowRight,
  CheckCircle2,
  XCircle,
  Smartphone,
  ShoppingBag,
  QrCode,
  MessageCircle,
  Link2,
  Zap,
  ShieldCheck,
  Store,
} from "lucide-react";

interface LandingSinglePlayerProps {
  sampleStores?: BusinessWithProducts[];
}

export function LandingSinglePlayer({ sampleStores = [] }: LandingSinglePlayerProps) {
  return (
    <div className="min-h-screen bg-stone-50 flex flex-col text-stone-900">
      <Header />

      <main className="flex-1">
        {/* HERO — Proposta Single-Player Mode */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-12 pb-10 sm:pb-14">
          <div className="bg-gradient-to-br from-emerald-950 via-stone-900 to-stone-950 text-white rounded-3xl p-6 sm:p-10 lg:p-14 shadow-xl relative overflow-hidden">
            <div className="relative z-10 max-w-3xl space-y-5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold border border-emerald-500/30">
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                <span>Ferramenta gratuita para MEIs, autônomos e lojas locais</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight text-white">
                Pare de mandar fotos soltas no{" "}
                <span className="text-emerald-400">WhatsApp</span>. Tenha seu catálogo
                profissional na bio do Instagram.
              </h1>

              <p className="text-stone-300 text-sm sm:text-base leading-relaxed max-w-2xl">
                Organize seus produtos com foto, preço e descrição em menos de 2 minutos. Seu
                cliente escolhe tudo na sacola e envia o pedido completo direto no seu WhatsApp —{" "}
                <strong className="text-white">
                  sem taxas, sem comissões e sem depender de ninguém.
                </strong>
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                <Link
                  href="/login?mode=signup"
                  className="inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-extrabold text-sm sm:text-base shadow-lg shadow-emerald-500/25 transition-all active:scale-[0.98]"
                >
                  <span>Criar Meu Catálogo Grátis Agora</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>

                <Link
                  href="/login"
                  className="inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-white/10 hover:bg-white/15 text-white border border-white/15 font-semibold text-sm transition-all"
                >
                  <span>Já tenho conta · Entrar</span>
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs text-stone-300">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                  Até 15 produtos grátis
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                  Sacola multi-itens no WhatsApp
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                  QR Code &amp; Arte para Stories
                </span>
              </div>
            </div>

            <div className="absolute -right-12 -bottom-12 w-80 h-80 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none" />
          </div>
        </section>

        {/* PROVA SOCIAL REAL (exibe automaticamente se houver de 1 a 9 lojas reais cadastradas) */}
        {sampleStores.length > 0 && (
          <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-10">
            <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
              <div>
                <h2 className="text-lg sm:text-xl font-extrabold text-stone-900">
                  Catálogos criados na Feira Digital
                </h2>
                <p className="text-xs text-stone-500">
                  Veja exemplos reais de vitrines prontas para a bio do Instagram
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {sampleStores.slice(0, 6).map(biz => (
                <BusinessCard key={biz.id} business={biz} />
              ))}
            </div>
          </section>
        )}

        {/* ANTES vs DEPOIS */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
          <div className="text-center max-w-2xl mx-auto space-y-2 mb-8">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900">
              Por que lojistas migram para o catálogo digital?
            </h2>
            <p className="text-sm text-stone-500">
              Você não precisa esperar tráfego de nenhum aplicativo — o ganho de tempo e
              profissionalismo acontece no primeiro atendimento.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            <div className="bg-white rounded-3xl p-6 border border-red-200/70 shadow-2xs space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-50 text-red-700 text-xs font-bold border border-red-200">
                <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Como é hoje sem catálogo</span>
              </div>
              <ul className="space-y-3 text-sm text-stone-600">
                <li className="flex items-start gap-2.5">
                  <XCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Envia 15 fotos soltas no chat e entope a galeria do cliente.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <XCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Responde &ldquo;qual o valor?&rdquo; dezenas de vezes por dia.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <XCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Bio do Instagram apenas com link de conversa vazia, sem vitrine.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <XCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Pedidos bagunçados em áudios e mensagens picadas.</span>
                </li>
              </ul>
            </div>

            <div className="bg-white rounded-3xl p-6 border border-emerald-200 shadow-sm ring-1 ring-emerald-500/10 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                <span>Com seu catálogo na Feira Digital</span>
              </div>
              <ul className="space-y-3 text-sm text-stone-700 font-medium">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>1 link limpo na bio do Instagram e nos Status do WhatsApp.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Vitrine 100% focada na sua marca, sem anúncios de terceiros.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Cliente adiciona vários itens na sacola e envia 1 pedido organizado com total.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>QR Code pronto para balcão e arte 9:16 pronta para Stories.</span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* 3 PASSOS */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
          <div className="text-center max-w-2xl mx-auto space-y-2 mb-8">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900">
              Pronto para vender em 3 passos simples
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
            <div className="bg-white rounded-3xl p-6 border border-stone-200/80 shadow-2xs space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <Store className="w-5 h-5" aria-hidden="true" />
              </div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 block">
                Passo 1
              </span>
              <h3 className="text-base font-extrabold text-stone-900">
                Cadastre sua loja e WhatsApp
              </h3>
              <p className="text-xs sm:text-sm text-stone-500 leading-relaxed">
                Escolha o nome, a cor da marca e o link exclusivo da sua vitrine, adicione sua foto
                e informe seu WhatsApp de atendimento.
              </p>
            </div>

            <div className="bg-white rounded-3xl p-6 border border-stone-200/80 shadow-2xs space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <Zap className="w-5 h-5" aria-hidden="true" />
              </div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 block">
                Passo 2
              </span>
              <h3 className="text-base font-extrabold text-stone-900">
                Suba seus produtos em segundos
              </h3>
              <p className="text-xs sm:text-sm text-stone-500 leading-relaxed">
                Organize por seções, marque promoções &ldquo;De / Por&rdquo; e pause itens
                esgotados com 1 toque.
              </p>
            </div>

            <div className="bg-white rounded-3xl p-6 border border-stone-200/80 shadow-2xs space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <Link2 className="w-5 h-5" aria-hidden="true" />
              </div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 block">
                Passo 3
              </span>
              <h3 className="text-base font-extrabold text-stone-900">
                Coloque na bio e compartilhe
              </h3>
              <p className="text-xs sm:text-sm text-stone-500 leading-relaxed">
                Copie o link pronto para a bio do Instagram, gere artes 9:16 para os Stories e
                baixe seu QR Code para o balcão.
              </p>
            </div>
          </div>
        </section>

        {/* RECURSOS INCLUSOS NO GRÁTIS */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
          <div className="bg-white rounded-3xl p-6 sm:p-10 border border-stone-200 shadow-xs">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
              <div className="space-y-4">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                  <span>Comece 100% Grátis — Sem cartão de crédito</span>
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900">
                  Tudo o que você precisa para profissionalizar suas vendas hoje
                </h2>
                <p className="text-sm text-stone-500 leading-relaxed">
                  No Plano Grátis você já começa com até <strong>15 produtos</strong>, vitrine
                  limpa para a bio do Instagram, sacola de pedidos, QR Code e gerador de Stories.
                  Quando quiser escalar, pode ativar os planos Pro (30 produtos) ou Diamante (60
                  produtos + destaque regional).
                </p>
                <div className="pt-2">
                  <Link
                    href="/login?mode=signup"
                    className="inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm shadow-md shadow-emerald-600/20 transition-all active:scale-[0.98]"
                  >
                    <span>Criar Meu Catálogo Grátis</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200/70 space-y-1.5">
                  <ShoppingBag className="w-5 h-5 text-emerald-600" aria-hidden="true" />
                  <h3 className="text-sm font-bold text-stone-900">Sacola WhatsApp</h3>
                  <p className="text-xs text-stone-500">
                    Pedido multi-itens organizado com subtotal, pagamento e entrega.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200/70 space-y-1.5">
                  <Smartphone className="w-5 h-5 text-emerald-600" aria-hidden="true" />
                  <h3 className="text-sm font-bold text-stone-900">Feito para Celular</h3>
                  <p className="text-xs text-stone-500">
                    Carregamento ultrarrápido pensado para quem clica na bio do Instagram.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200/70 space-y-1.5">
                  <QrCode className="w-5 h-5 text-emerald-600" aria-hidden="true" />
                  <h3 className="text-sm font-bold text-stone-900">QR Code &amp; Stories</h3>
                  <p className="text-xs text-stone-500">
                    Baixe QR Code para balcão e gere artes 9:16 dos seus produtos em 1 clique.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200/70 space-y-1.5">
                  <MessageCircle className="w-5 h-5 text-emerald-600" aria-hidden="true" />
                  <h3 className="text-sm font-bold text-stone-900">Zero Comissão</h3>
                  <p className="text-xs text-stone-500">
                    O pedido chega direto no seu WhatsApp e o pagamento é 100% seu.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-stone-200 bg-white mt-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-stone-500">
          <p>
            <strong className="text-stone-800">Feira Digital</strong> — Catálogo digital gratuito
            para empreendedores locais.
          </p>
          <div className="flex items-center gap-4">
            <Link href="/privacidade" className="hover:text-stone-900">
              Privacidade
            </Link>
            <Link href="/termos" className="hover:text-stone-900">
              Termos
            </Link>
            <Link href="/admin" className="hover:text-stone-900">
              Admin
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
