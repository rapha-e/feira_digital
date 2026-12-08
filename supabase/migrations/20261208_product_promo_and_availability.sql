-- =============================================================================
-- Migration: A2 — Controle de Disponibilidade (Esgotado) e Preço Promocional (De/Por)
-- Projeto: Feira Digital
-- Data: 2026-12-08
-- =============================================================================

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS original_price numeric(10,2),
  ADD COLUMN IF NOT EXISTS is_available boolean NOT NULL DEFAULT true;

CREATE INDEX IF NOT EXISTS idx_products_business_available
  ON public.products (business_id, is_available);
