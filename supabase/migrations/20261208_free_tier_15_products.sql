-- =============================================================================
-- Migration: Fase 1 (Single-Player Mode) — Plano Grátis com até 15 produtos
-- Projeto: Feira Digital
-- Data: 2026-12-08
-- =============================================================================

-- 1. Ajusta o trigger de proteção para continuar bloqueando `anon` e `authenticated`,
--    mas permitir alterações administrativas via `service_role` e SQL Editor (`postgres`/`supabase_admin`)
CREATE OR REPLACE FUNCTION public.protect_business_privileged_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.role() IN ('anon', 'authenticated') THEN
    IF NEW.plan_tier IS DISTINCT FROM OLD.plan_tier
      OR NEW.is_featured IS DISTINCT FROM OLD.is_featured
      OR NEW.is_verified IS DISTINCT FROM OLD.is_verified
      OR NEW.product_limit IS DISTINCT FROM OLD.product_limit
      OR NEW.featured_until IS DISTINCT FROM OLD.featured_until
      OR NEW.user_id IS DISTINCT FROM OLD.user_id
    THEN
      RAISE EXCEPTION 'Operação não permitida: colunas de plano, destaque, verificação e titularidade só podem ser alteradas pelo servidor.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- 2. Atualiza o valor padrão para novas lojas criadas no Plano Grátis
ALTER TABLE public.businesses
  ALTER COLUMN product_limit SET DEFAULT 15;

-- 3. Eleva lojas existentes no Plano Grátis que tinham limite inferior a 15
UPDATE public.businesses
SET product_limit = 15
WHERE COALESCE(product_limit, 5) < 15
  AND (plan_tier IS NULL OR plan_tier = 'free');
