-- =============================================================================
-- Migration: Onda 3 — Seções / Categorias Internas no Catálogo da Loja
-- Projeto: Feira Digital
-- Data: 2026-12-08
-- =============================================================================

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS section text;

CREATE INDEX IF NOT EXISTS idx_products_business_section
  ON public.products (business_id, section);
