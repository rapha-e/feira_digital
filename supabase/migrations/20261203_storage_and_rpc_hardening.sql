-- =============================================================================
-- Migration: Isolamento do Storage Bucket `vitrine` por Dono + Hardening de RPC
-- Projeto: Feira Digital
-- Data: 2026-12-03
-- =============================================================================

-- 1. Configurar limite de tamanho (5 MB) e whitelist de MIME types no bucket `vitrine`
UPDATE storage.buckets
SET
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']
WHERE id = 'vitrine';

-- 2. Remover políticas antigas sem isolamento de pasta por auth.uid()
DROP POLICY IF EXISTS "Empreendedores podem fazer upload" ON storage.objects;
DROP POLICY IF EXISTS "Empreendedores podem atualizar imagens" ON storage.objects;
DROP POLICY IF EXISTS "Empreendedores podem deletar imagens" ON storage.objects;
DROP POLICY IF EXISTS "Permitir upload autenticado na vitrine" ON storage.objects;
DROP POLICY IF EXISTS "Permitir update autenticado na vitrine" ON storage.objects;
DROP POLICY IF EXISTS "Permitir delete autenticado na vitrine" ON storage.objects;

-- 3. Criar políticas com isolamento estrito na pasta `{auth.uid()}/...`
DROP POLICY IF EXISTS "Leitura pública de imagens da vitrine" ON storage.objects;
CREATE POLICY "Leitura pública de imagens da vitrine"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'vitrine');

DROP POLICY IF EXISTS "Upload restrito à própria pasta do usuário" ON storage.objects;
CREATE POLICY "Upload restrito à própria pasta do usuário"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'vitrine'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Atualização restrita à própria pasta do usuário" ON storage.objects;
CREATE POLICY "Atualização restrita à própria pasta do usuário"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'vitrine'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'vitrine'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Exclusão restrita à própria pasta do usuário" ON storage.objects;
CREATE POLICY "Exclusão restrita à própria pasta do usuário"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'vitrine'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- 4. Fixar search_path em fn_sync_business_email (caso exista)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'fn_sync_business_email'
  ) THEN
    ALTER FUNCTION public.fn_sync_business_email() SET search_path = public;
  END IF;
END;
$$;
