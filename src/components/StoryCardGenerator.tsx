"use client";

import React, { useEffect, useRef, useState } from "react";
import { Product } from "@/types";
import { getStoreTheme } from "@/lib/theme";
import { Download, X, Sparkles, Loader2 } from "lucide-react";

interface StoryCardGeneratorProps {
  product: Product;
  businessName: string;
  slug: string;
  themeColor?: string | null;
  onClose: () => void;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let currentLine = "";

  for (const word of words) {
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    if (ctx.measureText(testLine).width <= maxWidth) {
      currentLine = testLine;
    } else {
      if (currentLine) lines.push(currentLine);
      currentLine = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (currentLine) lines.push(currentLine);
  return lines.slice(0, maxLines);
}

export function StoryCardGenerator({
  product,
  businessName,
  slug,
  themeColor,
  onClose,
}: StoryCardGeneratorProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [rendering, setRendering] = useState(true);
  const [dataUrl, setDataUrl] = useState<string | null>(null);

  const theme = getStoreTheme(themeColor);
  const siteUrl = (
    typeof window !== "undefined"
      ? window.location.origin
      : process.env.NEXT_PUBLIC_SITE_URL || "https://feira-digital-xi.vercel.app"
  ).replace(/^https?:\/\//, "");
  const displayLink = `${siteUrl}/${slug}`;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  useEffect(() => {
    let active = true;

    async function renderCanvas() {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      setRendering(true);

      const W = 1080;
      const H = 1920;
      canvas.width = W;
      canvas.height = H;

      // 1. Fundo gradiente na cor da marca
      const bgGrad = ctx.createLinearGradient(0, 0, W, H);
      bgGrad.addColorStop(0, theme.gradientFrom);
      bgGrad.addColorStop(1, theme.gradientTo);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Brilho decorativo suave
      const glow = ctx.createRadialGradient(W * 0.8, H * 0.15, 40, W * 0.8, H * 0.15, 620);
      glow.addColorStop(0, `${theme.accentHex}38`);
      glow.addColorStop(1, "transparent");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);

      // 2. Cabeçalho da loja
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(255,255,255,0.14)";
      drawRoundedRect(ctx, W / 2 - 220, 120, 440, 66, 33);
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      ctx.font = "700 28px 'DM Sans', system-ui, sans-serif";
      ctx.fillText("CATÁLOGO DIGITAL", W / 2, 163);

      ctx.font = "800 56px 'DM Sans', system-ui, sans-serif";
      ctx.fillStyle = "#ffffff";
      const storeLines = wrapText(ctx, businessName, 920, 2);
      storeLines.forEach((line, idx) => {
        ctx.fillText(line, W / 2, 265 + idx * 66);
      });

      // 3. Card principal branco do produto
      const cardX = 90;
      const cardY = 390;
      const cardW = W - 180;
      const cardH = 1160;

      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.35)";
      ctx.shadowBlur = 45;
      ctx.shadowOffsetY = 20;
      ctx.fillStyle = "#ffffff";
      drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 48);
      ctx.fill();
      ctx.restore();

      // 4. Foto do produto (quadrada no topo do card)
      const imgPad = 42;
      const imgX = cardX + imgPad;
      const imgY = cardY + imgPad;
      const imgSize = cardW - imgPad * 2;

      ctx.save();
      drawRoundedRect(ctx, imgX, imgY, imgSize, imgSize, 36);
      ctx.clip();
      ctx.fillStyle = "#f5f5f4";
      ctx.fillRect(imgX, imgY, imgSize, imgSize);

      if (product.image_url) {
        try {
          const img = await new Promise<HTMLImageElement>((resolve, reject) => {
            const image = new Image();
            image.crossOrigin = "anonymous";
            image.onload = () => resolve(image);
            image.onerror = reject;
            image.src = product.image_url!;
          });

          // Object-fit: cover
          const scale = Math.max(imgSize / img.width, imgSize / img.height);
          const drawW = img.width * scale;
          const drawH = img.height * scale;
          const dx = imgX + (imgSize - drawW) / 2;
          const dy = imgY + (imgSize - drawH) / 2;
          ctx.drawImage(img, dx, dy, drawW, drawH);
        } catch {
          ctx.fillStyle = "#d6d3d1";
          ctx.font = "700 34px 'DM Sans', system-ui, sans-serif";
          ctx.fillText("Foto do Produto", W / 2, imgY + imgSize / 2);
        }
      }
      ctx.restore();

      // Badge de desconto (% OFF) se houver preço original
      const hasPromo =
        typeof product.original_price === "number" && product.original_price > product.price;
      if (hasPromo) {
        const pct = Math.round(
          ((product.original_price! - product.price) / product.original_price!) * 100
        );
        ctx.fillStyle = "#dc2626";
        drawRoundedRect(ctx, imgX + 26, imgY + 26, 210, 68, 34);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = "800 32px 'DM Sans', system-ui, sans-serif";
        ctx.fillText(`-${pct}% OFF`, imgX + 131, imgY + 71);
      }

      // 5. Título e Preço no Card
      const textStartY = imgY + imgSize + 75;
      ctx.fillStyle = "#1c1917";
      ctx.font = "800 46px 'DM Sans', system-ui, sans-serif";
      const titleLines = wrapText(ctx, product.title, cardW - 100, 2);
      titleLines.forEach((line, idx) => {
        ctx.fillText(line, W / 2, textStartY + idx * 56);
      });

      const priceY = textStartY + titleLines.length * 56 + 48;
      const fmtBRL = (v: number) =>
        new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);

      if (hasPromo) {
        const origStr = fmtBRL(product.original_price!);
        ctx.fillStyle = "#a8a29e";
        ctx.font = "600 34px 'DM Sans', system-ui, sans-serif";
        ctx.fillText(origStr, W / 2, priceY - 46);
        const origWidth = ctx.measureText(origStr).width;
        ctx.strokeStyle = "#a8a29e";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(W / 2 - origWidth / 2, priceY - 58);
        ctx.lineTo(W / 2 + origWidth / 2, priceY - 58);
        ctx.stroke();
      }

      ctx.fillStyle = theme.gradientFrom;
      ctx.font = "800 72px 'DM Sans', system-ui, sans-serif";
      ctx.fillText(fmtBRL(product.price), W / 2, priceY + 26);

      // 6. Rodapé com CTA e link da loja
      ctx.fillStyle = "rgba(255,255,255,0.14)";
      drawRoundedRect(ctx, 110, 1620, W - 220, 185, 36);
      ctx.fill();

      ctx.fillStyle = "#e7e5e4";
      ctx.font = "600 30px 'DM Sans', system-ui, sans-serif";
      ctx.fillText("Peça pelo link na bio ou clique no sticker 👇", W / 2, 1685);

      ctx.fillStyle = "#ffffff";
      ctx.font = "800 34px 'DM Sans', system-ui, sans-serif";
      const linkText = displayLink.length > 42 ? `${displayLink.slice(0, 40)}...` : displayLink;
      ctx.fillText(linkText, W / 2, 1755);

      if (active) {
        try {
          setDataUrl(canvas.toDataURL("image/png"));
        } catch {
          setDataUrl(null);
        }
        setRendering(false);
      }
    }

    renderCanvas();
    return () => {
      active = false;
    };
  }, [product, businessName, displayLink, theme]);

  const handleDownload = () => {
    if (!dataUrl) return;
    const link = document.createElement("a");
    const safeName = product.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    link.download = `story-${safeName || "produto"}.png`;
    link.href = dataUrl;
    link.click();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in"
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="story-generator-title"
        className="bg-white rounded-3xl max-w-md w-full p-5 sm:p-6 border border-stone-200 shadow-2xl space-y-4 max-h-[92vh] flex flex-col animate-in zoom-in-95 duration-200"
      >
        <div className="flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
            </span>
            <div>
              <h3 id="story-generator-title" className="text-sm sm:text-base font-extrabold text-stone-900">
                Arte Pronta para Stories (9:16)
              </h3>
              <p className="text-[11px] text-stone-500">
                Baixe e poste no Instagram ou Status do WhatsApp
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar gerador de Stories"
            className="p-1.5 rounded-xl text-stone-400 hover:text-stone-700 hover:bg-stone-100 cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Preview em proporção 9:16 */}
        <div className="flex-1 overflow-y-auto flex items-center justify-center bg-stone-100 rounded-2xl p-3">
          <canvas
            ref={canvasRef}
            className="max-h-[54vh] w-auto rounded-2xl shadow-lg border border-stone-200"
          />
          {rendering && (
            <div className="absolute flex items-center gap-2 text-xs font-bold text-stone-700 bg-white/90 px-3 py-2 rounded-xl shadow">
              <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
              <span>Gerando arte HD...</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="py-2.5 px-4 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 text-xs font-bold cursor-pointer"
          >
            Fechar
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={rendering || !dataUrl}
            className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs sm:text-sm font-extrabold shadow-md shadow-emerald-600/20 cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Baixar Arte PNG (HD)</span>
          </button>
        </div>
      </div>
    </div>
  );
}
