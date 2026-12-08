"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Share2, Check, Store } from "lucide-react";

interface StoreTopBarProps {
  businessName: string;
  avatarUrl?: string | null;
  isOpen: boolean;
  slug: string;
}

export function StoreTopBar({
  businessName,
  avatarUrl,
  isOpen,
  slug,
}: StoreTopBarProps) {
  const [copied, setCopied] = useState(false);

  const handleShareStore = async () => {
    const siteUrl = (
      process.env.NEXT_PUBLIC_SITE_URL || "https://feira-digital-xi.vercel.app"
    ).replace(/\/$/, "");
    const url =
      typeof window !== "undefined" ? `${window.location.origin}/${slug}` : `${siteUrl}/${slug}`;

    const isTouchDevice =
      typeof window !== "undefined" &&
      window.matchMedia?.("(pointer: coarse)").matches;

    if (isTouchDevice && typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: `${businessName} — Catálogo Digital`,
          text: `Confira o catálogo de produtos de ${businessName}:`,
          url,
        });
        return;
      } catch {
        // Segue para copiar link
      }
    }

    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {}
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-stone-200/80">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="relative w-8 h-8 rounded-xl overflow-hidden bg-stone-100 border border-stone-200 shrink-0 flex items-center justify-center">
            {avatarUrl ? (
              <Image
                src={avatarUrl}
                alt={businessName}
                fill
                className="object-cover"
                sizes="32px"
              />
            ) : (
              <Store className="w-4 h-4 text-stone-400" aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0">
            <span className="font-bold text-sm text-stone-900 truncate block leading-tight">
              {businessName}
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-stone-500 leading-none">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isOpen ? "bg-emerald-500" : "bg-stone-400"
                }`}
              />
              {isOpen ? "Aberto no WhatsApp" : "Fechado no momento"}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleShareStore}
          aria-label={`Compartilhar catálogo de ${businessName}`}
          className={`inline-flex items-center gap-1.5 py-1.5 px-3 rounded-xl text-xs font-semibold transition-all cursor-pointer shrink-0 active:scale-95 ${
            copied
              ? "bg-emerald-600 text-white shadow-xs"
              : "border border-stone-200 bg-white hover:bg-stone-50 text-stone-700"
          }`}
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Link copiado</span>
            </>
          ) : (
            <>
              <Share2 className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
              <span>Compartilhar</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
}
