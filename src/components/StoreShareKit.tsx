"use client";

import React, { useState } from "react";
import {
  Copy,
  Check,
  MessageCircle,
  QrCode,
  ExternalLink,
  X,
  Download,
  Sparkles,
} from "lucide-react";
import { InstagramIcon } from "./InstagramIcon";

interface StoreShareKitProps {
  businessName: string;
  slug: string;
  productsCount: number;
}

export function StoreShareKit({
  businessName,
  slug,
  productsCount,
}: StoreShareKitProps) {
  const [copiedBio, setCopiedBio] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);

  const baseUrl =
    typeof window !== "undefined"
      ? window.location.origin
      : (process.env.NEXT_PUBLIC_SITE_URL || "https://feira-digital-xi.vercel.app").replace(/\/$/, "");

  const fullStoreUrl = `${baseUrl}/${slug}`;
  const displayUrl = fullStoreUrl.replace(/^https?:\/\//, "");

  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=420x420&margin=12&data=${encodeURIComponent(
    fullStoreUrl
  )}`;

  const whatsappBroadcastText = `Oi! ✨ Agora você pode ver todos os produtos e preços atualizados da *${businessName}* no nosso catálogo digital e montar seu pedido direto por lá:\n\n👉 ${fullStoreUrl}`;
  const whatsappBroadcastUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(
    whatsappBroadcastText
  )}`;

  const handleCopyForBio = async () => {
    try {
      await navigator.clipboard.writeText(fullStoreUrl);
      setCopiedBio(true);
      setTimeout(() => setCopiedBio(false), 3000);
    } catch {
      // Fallback silencioso
    }
  };

  return (
    <>
      <section className="bg-gradient-to-r from-emerald-950 via-stone-900 to-stone-950 text-white rounded-3xl p-5 sm:p-6 shadow-md border border-emerald-900/60 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-400">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Kit de Divulgação do Seu Catálogo</span>
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-white leading-snug">
              {productsCount > 0
                ? "Seu catálogo está pronto! Coloque na bio do Instagram e envie no WhatsApp."
                : "Seu link exclusivo já está reservado! Adicione seu 1º produto e comece a divulgar."}
            </h2>
          </div>

          <a
            href={`/${slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 py-2 px-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-white transition-all shrink-0"
          >
            <span>Abrir Catálogo</span>
            <ExternalLink className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
          </a>
        </div>

        {/* URL em destaque + 3 ações rápidas */}
        <div className="bg-white/10 border border-white/15 rounded-2xl p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0 px-1">
            <span className="text-[11px] font-semibold text-emerald-300 shrink-0">
              Seu link:
            </span>
            <code className="text-xs sm:text-sm font-mono font-bold text-white truncate select-all">
              {displayUrl}
            </code>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyForBio}
              className={`inline-flex items-center justify-center gap-1.5 py-2 px-3.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer active:scale-95 ${
                copiedBio
                  ? "bg-emerald-400 text-stone-950"
                  : "bg-emerald-500 hover:bg-emerald-400 text-stone-950"
              }`}
            >
              {copiedBio ? (
                <>
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copiado! Cole na Bio</span>
                </>
              ) : (
                <>
                  <InstagramIcon className="w-3.5 h-3.5" />
                  <span>Copiar para Bio</span>
                </>
              )}
            </button>

            <a
              href={whatsappBroadcastUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 py-2 px-3.5 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-white text-xs font-bold transition-all active:scale-95"
            >
              <MessageCircle className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              <span>Enviar no WhatsApp</span>
            </a>

            <button
              type="button"
              onClick={() => setShowQrModal(true)}
              className="inline-flex items-center justify-center gap-1.5 py-2 px-3.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition-all cursor-pointer active:scale-95"
            >
              <QrCode className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
              <span>QR Code</span>
            </button>
          </div>
        </div>

        <p className="text-[11px] text-stone-400">
          Dica para Instagram: abra seu perfil → <strong>Editar perfil</strong> →{" "}
          <strong>Links</strong> → cole o link acima.
        </p>
      </section>

      {/* Modal QR Code pronto para balcão / embalagem */}
      {showQrModal && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in"
          onClick={e => {
            if (e.target === e.currentTarget) setShowQrModal(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="qr-dialog-title"
            className="bg-white rounded-3xl max-w-sm w-full p-6 border border-stone-200 shadow-2xl text-center space-y-4 animate-in zoom-in-95 duration-200"
          >
            <div className="flex items-center justify-between">
              <h3 id="qr-dialog-title" className="text-base font-extrabold text-stone-900">
                QR Code da sua Vitrine
              </h3>
              <button
                type="button"
                onClick={() => setShowQrModal(false)}
                aria-label="Fechar QR Code"
                className="p-1.5 rounded-xl text-stone-400 hover:text-stone-700 hover:bg-stone-100 cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <p className="text-xs text-stone-500">
              Imprima e coloque no balcão, embalagem, sacola ou cartão de visita para seus clientes acessarem seu catálogo na hora.
            </p>

            <div className="bg-stone-50 border border-stone-200 rounded-2xl p-4 inline-flex flex-col items-center gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={qrCodeUrl}
                alt={`QR Code do catálogo de ${businessName}`}
                width={220}
                height={220}
                className="rounded-xl bg-white p-1"
              />
              <span className="text-xs font-extrabold text-stone-900">{businessName}</span>
              <span className="text-[10px] font-mono text-stone-500">{displayUrl}</span>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleCopyForBio}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 text-xs font-bold cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{copiedBio ? "Copiado!" : "Copiar Link"}</span>
              </button>

              <a
                href={qrCodeUrl}
                target="_blank"
                rel="noopener noreferrer"
                download={`qrcode-${slug}.png`}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Baixar PNG</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
