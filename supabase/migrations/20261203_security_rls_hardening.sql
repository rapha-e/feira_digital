-- =============================================================================
-- Migration: Blindagem de Segurança RLS, Proteção de Colunas Privilegiadas e RPCs
-- Projeto: Feira Digital
-- Data: 2026-12-03
-- Script 100% idempotente (cria tabelas/colunas ausentes antes de aplicar RLS)
-- =============================================================================

-- 0. GARANTIR COLUNAS E TABELAS NECESSÁRIAS (caso ainda não tenham sido criadas)
-- -----------------------------------------------------------------------------
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS is_featured boolean DEFAULT false;
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS featured_until timestamp with time zone;
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS plan_tier text DEFAULT 'free';
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS is_verified boolean DEFAULT false;

CREATE TABLE IF NOT EXISTS public.promotions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  type text NOT NULL,
  amount numeric(10,2) NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  starts_at timestamp with time zone DEFAULT now(),
  expires_at timestamp with time zone NOT NULL,
  payment_method text DEFAULT 'pix',
  created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.sponsors (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name text NOT NULL,
  title text NOT NULL,
  subtitle text,
  image_url text,
  target_url text NOT NULL,
  placement text NOT NULL DEFAULT 'home',
  cta_text text DEFAULT 'Saiba Mais',
  badge_text text DEFAULT 'Parceiro Oficial',
  is_active boolean NOT NULL DEFAULT true,
  views_count integer NOT NULL DEFAULT 0,
  clicks_count integer NOT NULL DEFAULT 0,
  starts_at timestamp with time zone DEFAULT now(),
  expires_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_businesses_featured ON public.businesses (is_featured, featured_until DESC);
CREATE INDEX IF NOT EXISTS idx_sponsors_active ON public.sponsors (placement, is_active, created_at DESC);

-- 1. REMOVER POLÍTICAS RLS PERMISSIVAS ANTIGAS (schema.sql e migration-monetizacao.sql)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Permitir update em businesses" ON public.businesses;
DROP POLICY IF EXISTS "Permitir delete em businesses" ON public.businesses;

DROP POLICY IF EXISTS "Permitir leitura pública de sponsors" ON public.sponsors;
DROP POLICY IF EXISTS "Permitir inserção de sponsors" ON public.sponsors;
DROP POLICY IF EXISTS "Permitir atualização de sponsors" ON public.sponsors;
DROP POLICY IF EXISTS "Permitir exclusão de sponsors" ON public.sponsors;
DROP POLICY IF EXISTS "Permitir inserção pública de sponsors" ON public.sponsors;
DROP POLICY IF EXISTS "Permitir atualização pública de sponsors" ON public.sponsors;
DROP POLICY IF EXISTS "Permitir exclusão pública de sponsors" ON public.sponsors;
DROP POLICY IF EXISTS "Sponsors insert policy" ON public.sponsors;
DROP POLICY IF EXISTS "Sponsors update policy" ON public.sponsors;
DROP POLICY IF EXISTS "Sponsors delete policy" ON public.sponsors;

DROP POLICY IF EXISTS "Visualização pública de promoções" ON public.promotions;
DROP POLICY IF EXISTS "Usuários podem criar pedidos de promoção" ON public.promotions;
DROP POLICY IF EXISTS "Permitir leitura pública de promoções" ON public.promotions;
DROP POLICY IF EXISTS "Permitir inserção de promoções" ON public.promotions;
DROP POLICY IF EXISTS "Promotions select policy" ON public.promotions;
DROP POLICY IF EXISTS "Promotions insert policy" ON public.promotions;

-- Garantir RLS habilitado em todas as tabelas críticas
ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sponsors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promotions ENABLE ROW LEVEL SECURITY;

-- 2. POLÍTICAS SEGURAS PARA BUSINESSES
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Donos podem atualizar seu próprio negócio" ON public.businesses;
CREATE POLICY "Donos podem atualizar seu próprio negócio"
  ON public.businesses
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Donos podem deletar seu próprio negócio" ON public.businesses;
CREATE POLICY "Donos podem deletar seu próprio negócio"
  ON public.businesses
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- 3. TRIGGER DE PROTEÇÃO DE COLUNAS PRIVILEGIADAS EM BUSINESSES
-- Apenas service_role (APIs autenticadas / webhook / Admin) pode alterar
-- plan_tier, is_featured, is_verified, product_limit, featured_until e user_id.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.protect_business_privileged_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.role() IS DISTINCT FROM 'service_role' THEN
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

DROP TRIGGER IF EXISTS trg_protect_business_privileged_columns ON public.businesses;
CREATE TRIGGER trg_protect_business_privileged_columns
  BEFORE UPDATE ON public.businesses
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_business_privileged_columns();

-- 4. POLÍTICAS SEGURAS PARA SPONSORS (leitura pública só dos ativos; escrita só service_role)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Leitura pública de sponsors ativos" ON public.sponsors;
CREATE POLICY "Leitura pública de sponsors ativos"
  ON public.sponsors
  FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

-- 5. POLÍTICAS SEGURAS PARA PROMOTIONS (dono lê só as suas; escrita só service_role)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Donos podem ver suas próprias promoções" ON public.promotions;
CREATE POLICY "Donos podem ver suas próprias promoções"
  ON public.promotions
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.businesses b
      WHERE b.id = promotions.business_id
        AND b.user_id = auth.uid()
    )
  );

-- Índice único parcial para garantir idempotência de pagamentos Mercado Pago Pix
CREATE UNIQUE INDEX IF NOT EXISTS idx_promotions_unique_mp_payment
  ON public.promotions (payment_method)
  WHERE payment_method LIKE 'mercadopago_pix:%';

-- 6. FIXAR search_path NAS FUNÇÕES SECURITY DEFINER (se existirem)
-- -----------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'increment_views'
  ) THEN
    ALTER FUNCTION public.increment_views(uuid) SET search_path = public;
  END IF;

  IF EXISTS (
    SELECT 1 FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'increment_clicks'
  ) THEN
    ALTER FUNCTION public.increment_clicks(uuid) SET search_path = public;
  END IF;
END;
$$;
