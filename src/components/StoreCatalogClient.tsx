"use client";

import React, { useState, useMemo, useEffect } from "react";
import Image from "next/image";
import { Product } from "@/types";
import { ProductCard } from "./ProductCard";
import { WhatsAppButton } from "./WhatsAppButton";
import { buildCartWhatsAppLink } from "@/lib/whatsapp";
import { trackWhatsAppClick } from "@/app/actions";
import { trackWhatsAppLead } from "@/lib/analytics";
import {
  Package,
  PackageOpen,
  Search,
  ShoppingBag,
  X,
  Plus,
  Minus,
  Trash2,
  MessageCircle,
} from "lucide-react";

interface StoreCatalogClientProps {
  products: Product[];
  businessId: string;
  businessName: string;
  businessWhatsApp: string;
  storeSlug: string;
  mainWhatsAppUrl: string;
  freeDelivery?: boolean;
  storePickup?: boolean;
  acceptsPix?: boolean;
  acceptsCard?: boolean;
}

interface CartEntry {
  product: Product;
  quantity: number;
}

const formatBRL = (value: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);

export function StoreCatalogClient({
  products,
  businessId,
  businessName,
  businessWhatsApp,
  storeSlug,
  mainWhatsAppUrl,
  freeDelivery = false,
  storePickup = true,
  acceptsPix = true,
  acceptsCard = false,
}: StoreCatalogClientProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [activeSection, setActiveSection] = useState<string>("Todas");
  const [cart, setCart] = useState<Record<string, CartEntry>>({});
  const [isCartOpen, setIsCartOpen] = useState(false);

  const defaultDelivery = storePickup ? "Retirada no local" : "Entrega";
  const defaultPayment = acceptsPix ? "Pix" : acceptsCard ? "Cartão" : "Dinheiro";

  const [deliveryMethod, setDeliveryMethod] = useState(defaultDelivery);
  const [paymentMethod, setPaymentMethod] = useState(defaultPayment);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!isCartOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsCartOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isCartOpen]);

  // Extrai seções únicas cadastradas pelo lojista
  const sections = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of products) {
      const sec = p.section?.trim();
      if (sec) {
        counts.set(sec, (counts.get(sec) || 0) + 1);
      }
    }
    return Array.from(counts.entries()).map(([name, count]) => ({ name, count }));
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return products.filter(p => {
      if (activeSection !== "Todas") {
        if ((p.section?.trim() || "") !== activeSection) return false;
      }
      if (!q) return true;
      return (
        (p.title || "").toLowerCase().includes(q) ||
        (p.description || "").toLowerCase().includes(q) ||
        (p.section || "").toLowerCase().includes(q)
      );
    });
  }, [products, searchTerm, activeSection]);

  const cartItems = useMemo(() => Object.values(cart), [cart]);
  const totalItems = useMemo(
    () => cartItems.reduce((acc, entry) => acc + entry.quantity, 0),
    [cartItems]
  );
  const totalPrice = useMemo(
    () => cartItems.reduce((acc, entry) => acc + entry.product.price * entry.quantity, 0),
    [cartItems]
  );

  const handleAddToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev[product.id];
      return {
        ...prev,
        [product.id]: {
          product,
          quantity: existing ? existing.quantity + 1 : 1,
        },
      };
    });
  };

  const handleUpdateQuantity = (productId: string, newQty: number) => {
    setCart(prev => {
      if (newQty <= 0) {
        const next = { ...prev };
        delete next[productId];
        return next;
      }
      const existing = prev[productId];
      if (!existing) return prev;
      return {
        ...prev,
        [productId]: {
          ...existing,
          quantity: newQty,
        },
      };
    });
  };

  const handleClearCart = () => {
    setCart({});
    setIsCartOpen(false);
  };

  const handleCheckoutWhatsApp = () => {
    if (cartItems.length === 0) return;

    trackWhatsAppClick(businessId).catch(() => {});
    trackWhatsAppLead({
      businessId,
      businessName,
      productTitle:
        cartItems.length === 1
          ? cartItems[0].product.title
          : `Sacola (${totalItems} itens)`,
      price: totalPrice,
    });

    const url = buildCartWhatsAppLink({
      phone: businessWhatsApp,
      businessName,
      items: cartItems.map(entry => ({
        title: entry.product.title,
        price: entry.product.price,
        quantity: entry.quantity,
      })),
      deliveryMethod,
      paymentMethod,
      notes,
    });

    window.open(url, "_blank", "noopener,noreferrer");
  };

  const deliveryOptions = [
    ...(storePickup ? ["Retirada no local"] : []),
    freeDelivery ? "Entrega grátis" : "Entrega (combinar frete)",
  ];

  const paymentOptions = [
    ...(acceptsPix ? ["Pix"] : []),
    ...(acceptsCard ? ["Cartão"] : []),
    "Dinheiro",
  ];

  return (
    <>
      <section className="space-y-4 pt-1">
        {/* Cabeçalho do Catálogo + Busca Interna */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center justify-between sm:justify-start gap-2.5">
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4 text-emerald-600" aria-hidden="true" />
              <h2 className="text-sm sm:text-base font-bold text-stone-900 tracking-tight">
                Catálogo de Produtos &amp; Serviços
              </h2>
            </div>

            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-600 border border-stone-200">
              {filteredProducts.length}{" "}
              {filteredProducts.length === 1 ? "item" : "itens"}
            </span>
          </div>

          {products.length >= 4 && (
            <div className="relative w-full sm:w-72">
              <Search
                className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder={`Buscar em ${businessName}...`}
                aria-label={`Buscar produtos em ${businessName}`}
                className="w-full pl-9 pr-8 py-2 rounded-xl border border-stone-200 bg-white text-xs sm:text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all shadow-2xs"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm("")}
                  aria-label="Limpar busca"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Abas de Seções / Categorias Internas da Loja (aparece automaticamente quando há seções) */}
        {sections.length > 0 && (
          <div
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
            role="tablist"
            aria-label="Seções do catálogo"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeSection === "Todas"}
              onClick={() => setActiveSection("Todas")}
              className={`shrink-0 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeSection === "Todas"
                  ? "bg-stone-900 text-white shadow-2xs"
                  : "bg-white text-stone-600 border border-stone-200 hover:bg-stone-50"
              }`}
            >
              Todas ({products.length})
            </button>

            {sections.map(sec => {
              const isSelected = activeSection === sec.name;
              return (
                <button
                  key={sec.name}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveSection(sec.name)}
                  className={`shrink-0 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    isSelected
                      ? "bg-emerald-600 text-white shadow-2xs"
                      : "bg-white text-stone-700 border border-stone-200 hover:border-emerald-300 hover:bg-stone-50"
                  }`}
                >
                  {sec.name} ({sec.count})
                </button>
              );
            })}
          </div>
        )}

        {/* Grid de Produtos */}
        {filteredProducts.length === 0 ? (
          <div className="text-center py-10 px-4 rounded-2xl bg-white border border-stone-200/80">
            <PackageOpen className="w-10 h-10 text-stone-300 mx-auto mb-2" aria-hidden="true" />
            <h3 className="text-xs sm:text-sm font-semibold text-stone-700">
              {searchTerm
                ? `Nenhum item encontrado para "${searchTerm}"`
                : "Nenhum produto cadastrado ainda"}
            </h3>
            <p className="text-[11px] sm:text-xs text-stone-500 mt-1 max-w-xs mx-auto">
              {searchTerm
                ? "Tente buscar por outro termo ou limpe a busca."
                : "Fale diretamente pelo WhatsApp para conferir novidades!"}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 sm:gap-3.5">
            {filteredProducts.map(product => (
              <ProductCard
                key={product.id}
                product={product}
                businessName={businessName}
                businessWhatsApp={businessWhatsApp}
                businessId={businessId}
                storeSlug={storeSlug}
                cartQuantity={cart[product.id]?.quantity || 0}
                onAddToCart={() => handleAddToCart(product)}
                onUpdateCartQuantity={qty => handleUpdateQuantity(product.id, qty)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Barra Flutuante da Sacola (quando há itens) OU Botão Flutuante WhatsApp Mobile */}
      {totalItems > 0 ? (
        <div className="fixed bottom-4 left-4 right-4 sm:left-1/2 sm:-translate-x-1/2 sm:max-w-lg z-40 animate-in fade-in slide-in-from-bottom-4 duration-200">
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="w-full flex items-center justify-between gap-3 py-3.5 px-4 sm:px-5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-xl shadow-emerald-900/25 transition-all active:scale-[0.99] cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-xl bg-white/20 flex items-center justify-center font-extrabold text-xs tabular-nums">
                {totalItems}
              </span>
              <div className="text-left">
                <span className="text-xs sm:text-sm font-extrabold block leading-tight">
                  Ver sacola e pedir
                </span>
                <span className="text-[10px] text-emerald-100 block leading-tight">
                  Enviar pedido completo no WhatsApp
                </span>
              </div>
            </div>
            <span className="text-sm sm:text-base font-extrabold tabular-nums">
              {formatBRL(totalPrice)}
            </span>
          </button>
        </div>
      ) : (
        <WhatsAppButton
          href={mainWhatsAppUrl}
          businessId={businessId}
          businessName={businessName}
          label="Falar no WhatsApp"
          variant="floating"
        />
      )}

      {/* Drawer / Modal da Sacola de Pedidos */}
      {isCartOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4 animate-in fade-in"
          onClick={e => {
            if (e.target === e.currentTarget) setIsCartOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-dialog-title"
            className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border border-stone-200 shadow-2xl flex flex-col max-h-[88vh] overflow-hidden animate-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200"
          >
            {/* Header da Sacola */}
            <div className="flex items-center justify-between p-4 sm:p-5 border-b border-stone-100 shrink-0">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                </span>
                <div>
                  <h3 id="cart-dialog-title" className="text-sm sm:text-base font-extrabold text-stone-900">
                    Sua Sacola · {businessName}
                  </h3>
                  <p className="text-[11px] text-stone-500">
                    {totalItems} {totalItems === 1 ? "item selecionado" : "itens selecionados"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                aria-label="Fechar sacola"
                className="p-1.5 rounded-xl text-stone-400 hover:text-stone-700 hover:bg-stone-100 cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Conteúdo rolável */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
              {/* Lista de itens */}
              <div className="space-y-2.5">
                {cartItems.map(({ product, quantity }) => (
                  <div
                    key={product.id}
                    className="flex items-center gap-3 p-2.5 rounded-2xl border border-stone-100 bg-stone-50/60"
                  >
                    <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-stone-200 shrink-0">
                      {product.image_url ? (
                        <Image
                          src={product.image_url}
                          alt={product.title}
                          fill
                          className="object-cover"
                          sizes="48px"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-stone-400">
                          <Package className="w-4 h-4" aria-hidden="true" />
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-stone-900 truncate">
                        {product.title}
                      </p>
                      <p className="text-xs font-semibold text-emerald-700 tabular-nums">
                        {formatBRL(product.price * quantity)}
                        {quantity > 1 && (
                          <span className="text-[10px] text-stone-400 font-normal ml-1">
                            ({formatBRL(product.price)} cada)
                          </span>
                        )}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleUpdateQuantity(product.id, quantity - 1)}
                        aria-label={`Diminuir ${product.title}`}
                        className="w-7 h-7 rounded-lg bg-white border border-stone-200 hover:bg-stone-100 text-stone-700 flex items-center justify-center cursor-pointer"
                      >
                        {quantity === 1 ? (
                          <Trash2 className="w-3.5 h-3.5 text-red-500" aria-hidden="true" />
                        ) : (
                          <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                      </button>
                      <span className="w-6 text-center text-xs font-extrabold text-stone-900 tabular-nums">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleUpdateQuantity(product.id, quantity + 1)}
                        aria-label={`Aumentar ${product.title}`}
                        className="w-7 h-7 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Opções rápidas de Recebimento */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500 block">
                  Recebimento
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {deliveryOptions.map(opt => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setDeliveryMethod(opt)}
                      className={`py-1.5 px-3 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                        deliveryMethod === opt
                          ? "bg-stone-900 text-white border-stone-900"
                          : "bg-white text-stone-700 border-stone-200 hover:bg-stone-50"
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Opções rápidas de Pagamento */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500 block">
                  Forma de Pagamento
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {paymentOptions.map(opt => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setPaymentMethod(opt)}
                      className={`py-1.5 px-3 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                        paymentMethod === opt
                          ? "bg-emerald-600 text-white border-emerald-600"
                          : "bg-white text-stone-700 border-stone-200 hover:bg-stone-50"
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Observação opcional */}
              <div className="space-y-1.5">
                <label
                  htmlFor="cart-order-notes"
                  className="text-[11px] font-bold uppercase tracking-wider text-stone-500 block"
                >
                  Observação (opcional)
                </label>
                <textarea
                  id="cart-order-notes"
                  rows={2}
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="Ex.: tamanho, sabor, endereço ou horário preferido..."
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 resize-none"
                />
              </div>
            </div>

            {/* Footer fixo da Sacola */}
            <div className="p-4 sm:p-5 border-t border-stone-100 bg-stone-50/80 space-y-3 shrink-0">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-stone-600">Total estimado</span>
                <span className="text-lg font-extrabold text-stone-900 tabular-nums">
                  {formatBRL(totalPrice)}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleClearCart}
                  className="py-3 px-3.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-100 text-stone-600 text-xs font-semibold cursor-pointer"
                >
                  Limpar
                </button>
                <button
                  type="button"
                  onClick={handleCheckoutWhatsApp}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] active:scale-[0.99] text-white font-extrabold text-xs sm:text-sm shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
                  <span>Enviar Pedido no WhatsApp</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
