-- =============================================================================
-- Migration: A4 — Personalização Visual da Vitrine (Cor da Marca + Banner de Capa)
-- Projeto: Feira Digital
-- Data: 2026-12-08
-- =============================================================================

ALTER TABLE public.businesses
  ADD COLUMN IF NOT EXISTS theme_color text DEFAULT 'emerald',
  ADD COLUMN IF NOT EXISTS banner_url text;
