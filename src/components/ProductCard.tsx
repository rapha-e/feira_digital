"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import {
  MessageCircle,
  Package,
  Share2,
  Check,
  Plus,
  Minus,
  ShoppingBag,
  X,
  ZoomIn,
} from "lucide-react";
import { Product } from "@/types";
import { buildProductWhatsAppLink, buildProductShareLink } from "@/lib/whatsapp";
import { trackWhatsAppClick } from "@/app/actions";
import { trackWhatsAppLead } from "@/lib/analytics";

interface ProductCardProps {
  product: Product;
  businessName: string;
  businessWhatsApp: string;
  businessId?: string;
  storeSlug?: string;
  cartQuantity?: number;
  onAddToCart?: () => void;
  onUpdateCartQuantity?: (quantity: number) => void;
}

export function ProductCard({
  product,
  businessName,
  businessWhatsApp,
  businessId,
  storeSlug,
  cartQuantity = 0,
  onAddToCart,
  onUpdateCartQuantity,
}: ProductCardProps) {
  const [copied, setCopied] = useState(false);
  const [expandedDesc, setExpandedDesc] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const isAvailable = product.is_available !== false;
  const hasPromo =
    typeof product.original_price === "number" && product.original_price > product.price;
  const discountPct = hasPromo
    ? Math.round(((product.original_price! - product.price) / product.original_price!) * 100)
    : 0;

  useEffect(() => {
    if (!isDetailOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsDetailOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isDetailOpen]);

  const whatsappOrderUrl = buildProductWhatsAppLink(
    businessWhatsApp,
    businessName,
    product.title,
    product.price,
    product.custom_whatsapp_message
  );

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://feira-digital-xi.vercel.app").replace(/\/$/, "");
  const storeUrl = `${siteUrl}/${storeSlug || ""}`;

  const whatsappShareUrl = buildProductShareLink(
    businessName,
    product.title,
    product.price,
    storeUrl
  );

  const formattedPrice = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(product.price);

  const formattedOriginalPrice = hasPromo
    ? new Intl.NumberFormat("pt-BR", {
        style: "currency",
        currency: "BRL",
      }).format(product.original_price!)
    : null;

  const handleOrderClick = () => {
    if (businessId) {
      trackWhatsAppClick(businessId).catch(() => {});
    }
    trackWhatsAppLead({
      businessId,
      businessName,
      productTitle: product.title,
      price: product.price,
    });
  };

  const handleShareClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    const runtimeUrl =
      typeof window !== "undefined" && storeSlug
        ? `${window.location.origin}/${storeSlug}`
        : storeUrl;

    const isTouchDevice =
      typeof window !== "undefined" &&
      window.matchMedia?.("(pointer: coarse)").matches;

    // Em mobile (touch), prioriza o menu nativo de compartilhamento
    if (isTouchDevice && typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: `${product.title} - ${businessName}`,
          text: `Confira ${product.title} (${formattedPrice}) na loja de ${businessName}!`,
          url: runtimeUrl,
        });
        return;
      } catch {
        // Cancelado ou falhou: segue para cópia de link
      }
    }

    // Em Desktop (ou fallback mobile): copia o link com feedback visual "Copiado"
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(runtimeUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
        return;
      } catch {
        // Fallback final: compartilhar via WhatsApp
      }
    }

    window.open(whatsappShareUrl, "_blank", "noopener,noreferrer");
  };

  const isLongDescription = Boolean(product.description && product.description.length > 52);

  return (
    <>
      <div
        className={`flex flex-col bg-white rounded-2xl border shadow-2xs overflow-hidden transition-all duration-200 group ${
          isAvailable
            ? "border-stone-200/90 hover:shadow-md hover:border-emerald-300"
            : "border-stone-200/70 opacity-85"
        }`}
      >
        {/* Product Image (Proporção 1:1 rigorosa + clique para Zoom/Detalhes) */}
        <div className="relative aspect-square w-full bg-stone-100 overflow-hidden">
          <button
            type="button"
            onClick={() => setIsDetailOpen(true)}
            aria-label={`Ver detalhes de ${product.title}`}
            className="w-full h-full block relative text-left cursor-pointer focus:outline-none"
          >
            {product.image_url ? (
              <Image
                src={product.image_url}
                alt={product.title}
                fill
                className={`object-cover transition-transform duration-300 ${
                  isAvailable ? "group-hover:scale-105" : "grayscale-[45%] opacity-75"
                }`}
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 220px"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-stone-300 gap-1 bg-stone-50">
                <Package className="w-6 h-6" aria-hidden="true" />
                <span className="text-[10px] font-medium text-stone-400">Sem foto</span>
              </div>
            )}

            {/* Indicador discreto de zoom ao passar o mouse no desktop */}
            {product.image_url && isAvailable && (
              <span className="hidden sm:inline-flex items-center justify-center p-1.5 rounded-full bg-black/45 text-white opacity-0 group-hover:opacity-100 transition-opacity absolute bottom-2 right-2 backdrop-blur-xs">
                <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
            )}
          </button>

          {/* Selo Esgotado ou Desconto % OFF no canto superior esquerdo */}
          {!isAvailable ? (
            <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-stone-900/90 text-white text-[10px] font-extrabold uppercase tracking-wider shadow-xs">
              Esgotado
            </span>
          ) : hasPromo && discountPct > 0 ? (
            <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-extrabold shadow-xs">
              -{discountPct}%
            </span>
          ) : null}

          {/* Botão de Compartilhar Rápido sobre a Imagem com Glassmorphism */}
          <button
            type="button"
            onClick={handleShareClick}
            title={copied ? "Link copiado!" : "Compartilhar este produto"}
            aria-label={copied ? "Link copiado" : `Compartilhar ${product.title}`}
            className={`absolute top-2 right-2 p-1.5 rounded-full shadow-2xs backdrop-blur-md transition-all active:scale-90 cursor-pointer flex items-center gap-1 ${
              copied
                ? "bg-emerald-600 text-white px-2"
                : "bg-white/90 text-stone-700 hover:text-emerald-700 hover:bg-white"
            }`}
          >
            {copied ? (
              <>
                <Check className="w-3 h-3" aria-hidden="true" />
                <span className="text-[10px] font-bold">Copiado</span>
              </>
            ) : (
              <Share2 className="w-3 h-3" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Estrutura Interna de Informação */}
        <div className="p-3 sm:p-3.5 flex-1 flex flex-col justify-between gap-2.5">
          <div className="space-y-1">
            {/* Título clicável para abrir detalhes */}
            <button
              type="button"
              onClick={() => setIsDetailOpen(true)}
              className="text-left w-full cursor-pointer"
            >
              <h3
                className="text-xs font-semibold text-stone-800 line-clamp-2 leading-snug min-h-[1.9rem] group-hover:text-emerald-700 transition-colors"
                title={product.title}
              >
                {product.title}
              </h3>
            </button>

            {/* Descrição com opção de expandir detalhes completos */}
            {product.description && (
              <div>
                <p
                  className={`text-[11px] text-stone-500 leading-normal ${
                    expandedDesc ? "" : "line-clamp-2"
                  }`}
                >
                  {product.description}
                </p>
                {isLongDescription && (
                  <button
                    type="button"
                    onClick={() => setExpandedDesc(prev => !prev)}
                    className="text-[10px] font-semibold text-emerald-700 hover:underline mt-0.5 cursor-pointer"
                  >
                    {expandedDesc ? "Ver menos" : "Ver mais"}
                  </button>
                )}
              </div>
            )}

            {/* Preço De / Por em Evidência */}
            <div className="pt-0.5 flex items-baseline gap-1.5 flex-wrap">
              <span
                className={`text-sm sm:text-base font-extrabold tracking-tight tabular-nums ${
                  isAvailable ? "text-stone-900" : "text-stone-400"
                }`}
              >
                {formattedPrice}
              </span>
              {formattedOriginalPrice && (
                <span className="text-[11px] text-stone-400 line-through tabular-nums">
                  {formattedOriginalPrice}
                </span>
              )}
            </div>
          </div>

          {/* Ação Principal: Esgotado | Sacola multi-itens | Pedido Direto WhatsApp */}
          <div className="mt-auto pt-1">
            {!isAvailable ? (
              <button
                type="button"
                disabled
                className="w-full py-1.5 sm:py-2 px-2.5 rounded-xl bg-stone-100 text-stone-400 font-bold text-xs text-center cursor-not-allowed border border-stone-200"
              >
                Indisponível
              </button>
            ) : onAddToCart && onUpdateCartQuantity ? (
              cartQuantity > 0 ? (
                <div className="w-full flex items-center justify-between gap-1 p-1 rounded-xl bg-emerald-50 border border-emerald-200">
                  <button
                    type="button"
                    onClick={() => onUpdateCartQuantity(cartQuantity - 1)}
                    aria-label={`Diminuir quantidade de ${product.title}`}
                    className="w-7 h-7 rounded-lg bg-white hover:bg-emerald-100 text-emerald-700 flex items-center justify-center shadow-2xs transition-colors cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <span className="text-xs font-extrabold text-emerald-900 tabular-nums">
                    {cartQuantity} na sacola
                  </span>
                  <button
                    type="button"
                    onClick={() => onUpdateCartQuantity(cartQuantity + 1)}
                    aria-label={`Aumentar quantidade de ${product.title}`}
                    className="w-7 h-7 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center shadow-2xs transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onAddToCart}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 sm:py-2 px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold text-xs shadow-2xs transition-all duration-150 cursor-pointer"
                  >
                    <ShoppingBag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Adicionar</span>
                  </button>
                  <a
                    href={whatsappOrderUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={handleOrderClick}
                    title={`Pedir ${product.title} direto no WhatsApp`}
                    aria-label={`Pedir ${product.title} direto no WhatsApp`}
                    className="p-1.5 sm:p-2 rounded-xl bg-[#25D366]/15 hover:bg-[#25D366] text-[#179948] hover:text-white transition-all active:scale-95 shrink-0"
                  >
                    <MessageCircle className="w-4 h-4 fill-current" aria-hidden="true" />
                  </a>
                </div>
              )
            ) : (
              <a
                href={whatsappOrderUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleOrderClick}
                className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 sm:py-2 px-2.5 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] active:scale-95 text-white font-bold text-xs shadow-2xs hover:shadow-xs transition-all duration-150 cursor-pointer text-center"
              >
                <MessageCircle className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
                <span>Pedir no WhatsApp</span>
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Modal de Detalhe / Zoom do Produto (A3) */}
      {isDetailOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4 animate-in fade-in"
          onClick={e => {
            if (e.target === e.currentTarget) setIsDetailOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={`product-detail-title-${product.id}`}
            className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl overflow-hidden border border-stone-200 shadow-2xl flex flex-col max-h-[90vh] animate-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200"
          >
            {/* Imagem em destaque */}
            <div className="relative aspect-square w-full bg-stone-100 shrink-0 max-h-[48vh]">
              {product.image_url ? (
                <Image
                  src={product.image_url}
                  alt={product.title}
                  fill
                  className="object-cover"
                  sizes="(max-width: 640px) 100vw, 448px"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-stone-300 gap-2">
                  <Package className="w-10 h-10" aria-hidden="true" />
                  <span className="text-xs text-stone-400">Sem foto cadastrada</span>
                </div>
              )}

              <button
                type="button"
                onClick={() => setIsDetailOpen(false)}
                aria-label="Fechar detalhes do produto"
                className="absolute top-3 right-3 p-2 rounded-full bg-black/60 hover:bg-black/80 text-white backdrop-blur-xs transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>

              {!isAvailable ? (
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-stone-900/90 text-white text-xs font-extrabold uppercase tracking-wider">
                  Esgotado
                </span>
              ) : hasPromo && discountPct > 0 ? (
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-red-600 text-white text-xs font-extrabold">
                  -{discountPct}% OFF
                </span>
              ) : null}
            </div>

            {/* Informações completas */}
            <div className="p-5 overflow-y-auto space-y-3">
              <div className="space-y-1">
                {product.section && (
                  <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                    {product.section}
                  </span>
                )}
                <h3
                  id={`product-detail-title-${product.id}`}
                  className="text-base sm:text-lg font-extrabold text-stone-900 leading-snug"
                >
                  {product.title}
                </h3>
              </div>

              <div className="flex items-baseline gap-2">
                <span className="text-xl font-extrabold text-stone-900 tabular-nums">
                  {formattedPrice}
                </span>
                {formattedOriginalPrice && (
                  <span className="text-sm text-stone-400 line-through tabular-nums">
                    {formattedOriginalPrice}
                  </span>
                )}
              </div>

              {product.description && (
                <p className="text-xs sm:text-sm text-stone-600 leading-relaxed whitespace-pre-line">
                  {product.description}
                </p>
              )}

              {/* Ações no Modal */}
              <div className="pt-2 space-y-2">
                {!isAvailable ? (
                  <button
                    type="button"
                    disabled
                    className="w-full py-3 rounded-xl bg-stone-100 text-stone-400 font-bold text-sm cursor-not-allowed border border-stone-200"
                  >
                    Produto esgotado no momento
                  </button>
                ) : (
                  <>
                    {onAddToCart && onUpdateCartQuantity && (
                      cartQuantity > 0 ? (
                        <div className="flex items-center justify-between p-1.5 rounded-2xl bg-emerald-50 border border-emerald-200">
                          <button
                            type="button"
                            onClick={() => onUpdateCartQuantity(cartQuantity - 1)}
                            className="w-9 h-9 rounded-xl bg-white hover:bg-emerald-100 text-emerald-700 flex items-center justify-center shadow-2xs cursor-pointer"
                            aria-label="Diminuir quantidade"
                          >
                            <Minus className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <span className="text-sm font-extrabold text-emerald-900 tabular-nums">
                            {cartQuantity} na sacola
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateCartQuantity(cartQuantity + 1)}
                            className="w-9 h-9 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center shadow-2xs cursor-pointer"
                            aria-label="Aumentar quantidade"
                          >
                            <Plus className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            onAddToCart();
                            setIsDetailOpen(false);
                          }}
                          className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
                        >
                          <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                          <span>Adicionar à sacola · {formattedPrice}</span>
                        </button>
                      )
                    )}

                    <a
                      href={whatsappOrderUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={handleOrderClick}
                      className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#25D366]/15 hover:bg-[#25D366] text-[#179948] hover:text-white font-bold text-xs sm:text-sm transition-all"
                    >
                      <MessageCircle className="w-4 h-4 fill-current" aria-hidden="true" />
                      <span>Pedir este item direto no WhatsApp</span>
                    </a>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
